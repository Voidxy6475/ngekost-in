<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Mongo\MongoUser;
use App\Models\Mongo\Transaction;
use App\Services\MidtransService;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Controller untuk menangani alur pembayaran Midtrans (Snap Token, Webhook, dan Cek Status).
 */
class MidtransController extends Controller
{
    public function __construct(
        private readonly MidtransService $midtrans,
        private readonly TransactionController $transactionController,
    ) {}

    /**
     * Membuat atau memperbarui Midtrans Snap token untuk sebuah transaksi.
     */
    public function createSnap(Request $request): JsonResponse
    {
        /** @var MongoUser $user */
        $user = $request->attributes->get('auth_user');
        $id = (string) ($request->input('transaction_id') ?: $request->input('order_id') ?: $request->input('invoice'));

        if ($id === '') {
            return response()->json([
                'success' => false,
                'message' => 'transaction_id atau order_id wajib disertakan.',
            ], 422);
        }

        $transaction = Transaction::find($id)
            ?: Transaction::where('order_id', $id)->first()
            ?: Transaction::where('invoice_number', $id)->first();

        if (! $transaction) {
            return response()->json(['success' => false, 'message' => 'Transaksi tidak ditemukan.'], 404);
        }

        if ($user->role !== 'admin' && (string) $transaction->user_id !== (string) $user->_id) {
            return response()->json(['success' => false, 'message' => 'Akses ditolak.'], 403);
        }

        if ($transaction->status === 'Lunas') {
            return response()->json([
                'success' => false,
                'message' => 'Transaksi ini sudah berstatus LUNAS.',
            ], 400);
        }

        // If previously rejected/expired, generate fresh order_id so Midtrans accepts retry
        if ($transaction->status === 'Ditolak' || ! $transaction->order_id) {
            $transaction->order_id = 'NGK-'.now()->format('YmdHis').'-'.strtoupper(substr(bin2hex(random_bytes(3)), 0, 6));
            $transaction->snap_token = null;
        }

        try {
            $snap = $this->midtrans->createSnapTransaction($transaction, $user);
            $transaction->order_id = $snap['order_id'];
            $transaction->snap_token = $snap['token'];
            $transaction->snap_redirect_url = $snap['redirect_url'];
            $transaction->payment_method = 'midtrans';
            $transaction->save();

            return response()->json([
                'success' => true,
                'data' => [
                    'snap_token' => $snap['token'],
                    'redirect_url' => $snap['redirect_url'],
                    'order_id' => $snap['order_id'],
                    'client_key' => $this->midtrans->clientKey(),
                    'is_production' => $this->midtrans->isProduction(),
                    'transaction' => $transaction->fresh()->toApiArray(),
                ],
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 502);
        }
    }

    /**
     * Endpoint Webhook publik yang dipanggil server Midtrans.
     * Memvalidasi signature_key SHA-512 dan memperbarui status transaksi secara idempoten.
     */
    public function webhook(Request $request): JsonResponse
    {
        $payload = $request->all();
        $orderId = (string) ($payload['order_id'] ?? '');
        $statusCode = (string) ($payload['status_code'] ?? '');
        $grossAmount = (string) ($payload['gross_amount'] ?? '');
        $signatureKey = (string) ($payload['signature_key'] ?? '');
        $transactionStatus = (string) ($payload['transaction_status'] ?? '');
        $fraudStatus = (string) ($payload['fraud_status'] ?? '');
        $paymentType = (string) ($payload['payment_type'] ?? 'Midtrans');

        Log::info('Midtrans webhook received', [
            'order_id' => $orderId,
            'transaction_status' => $transactionStatus,
            'payment_type' => $paymentType,
        ]);

        if ($orderId === '' || $signatureKey === '') {
            return response()->json(['success' => false, 'message' => 'Payload webhook tidak lengkap.'], 400);
        }

        if (! $this->midtrans->verifySignature($orderId, $statusCode, $grossAmount, $signatureKey)) {
            Log::warning('Midtrans invalid signature', ['order_id' => $orderId]);

            return response()->json(['success' => false, 'message' => 'Invalid signature key.'], 403);
        }

        $transaction = Transaction::where('order_id', $orderId)->first();
        if (! $transaction) {
            return response()->json(['success' => false, 'message' => 'Order tidak ditemukan.'], 404);
        }

        $nextStatus = $this->midtrans->mapStatus($transactionStatus, $fraudStatus);
        if ($nextStatus === 'Ditolak' && $transaction->payment_method === 'midtrans' && ! $transaction->paid_at) {
            $this->transactionController->syncRoomAndTenantAfterPayment($transaction, 'Ditolak');
            $transaction->delete();

            return response()->json([
                'success' => true,
                'message' => 'Webhook diterima. Transaksi Midtrans gagal/batal dihapus agar tidak mencemari data pembayaran.',
                'order_id' => $orderId,
                'status' => 'Dihapus',
            ]);
        }

        $this->applyMidtransUpdate($transaction, $nextStatus, $payload);

        return response()->json([
            'success' => true,
            'message' => 'Webhook diproses.',
            'order_id' => $orderId,
            'status' => $nextStatus,
        ]);
    }

    /**
     * Mengecek status transaksi secara langsung ke Midtrans Core API dan menyinkronkannya ke MongoDB.
     */
    public function checkStatus(Request $request, string $orderId): JsonResponse
    {
        /** @var MongoUser $user */
        $user = $request->attributes->get('auth_user');
        $transaction = Transaction::where('order_id', $orderId)->first()
            ?: Transaction::find($orderId);

        if (! $transaction) {
            return response()->json(['success' => false, 'message' => 'Transaksi tidak ditemukan.'], 404);
        }

        if ($user->role !== 'admin' && (string) $transaction->user_id !== (string) $user->_id) {
            return response()->json(['success' => false, 'message' => 'Akses ditolak.'], 403);
        }

        $remote = $this->midtrans->fetchTransactionStatus((string) $transaction->order_id);
        if (! $remote) {
            return response()->json([
                'success' => true,
                'synced' => false,
                'message' => 'Status belum tersedia di server Midtrans.',
                'data' => $transaction->toApiArray(),
            ]);
        }

        $nextStatus = $this->midtrans->mapStatus(
            (string) ($remote['transaction_status'] ?? 'pending'),
            (string) ($remote['fraud_status'] ?? '')
        );

        if ($nextStatus === 'Ditolak' && $transaction->payment_method === 'midtrans' && ! $transaction->paid_at) {
            $this->transactionController->syncRoomAndTenantAfterPayment($transaction, 'Ditolak');
            $transaction->delete();

            return response()->json([
                'success' => true,
                'synced' => true,
                'deleted' => true,
                'message' => 'Transaksi Midtrans gagal/dibatalkan telah dihapus.',
                'data' => null,
            ]);
        }

        $this->applyMidtransUpdate($transaction, $nextStatus, $remote);

        return response()->json([
            'success' => true,
            'synced' => true,
            'data' => $transaction->fresh()->toApiArray(),
            'midtrans' => [
                'transaction_status' => $remote['transaction_status'] ?? null,
                'payment_type' => $remote['payment_type'] ?? null,
            ],
        ]);
    }

    /**
     * Menerapkan perubahan status dari payload Midtrans ke dokumen transaksi, kamar, dan notifikasi.
     *
     * @param  array<string, mixed>  $payload
     */
    private function applyMidtransUpdate(Transaction $transaction, string $nextStatus, array $payload): void
    {
        $previousStatus = $transaction->status;

        $paymentTypeLabel = strtoupper(str_replace('_', ' ', (string) ($payload['payment_type'] ?? 'Midtrans')));
        if (! empty($payload['va_numbers'][0]['bank'])) {
            $paymentTypeLabel = strtoupper((string) $payload['va_numbers'][0]['bank']).' Virtual Account';
        } elseif (($payload['payment_type'] ?? '') === 'qris') {
            $paymentTypeLabel = 'QRIS Instan';
        }

        $transaction->midtrans_transaction_id = (string) ($payload['transaction_id'] ?? $transaction->midtrans_transaction_id);
        $transaction->midtrans_status = (string) ($payload['transaction_status'] ?? $transaction->midtrans_status);
        $transaction->midtrans_payload = $payload;
        $transaction->payment_channel = $paymentTypeLabel;
        $transaction->status = $nextStatus;

        if ($nextStatus === 'Lunas' && ! $transaction->paid_at) {
            $transaction->paid_at = now();
        }
        $transaction->save();

        // Sync room/tenant idempotently
        if ($previousStatus !== $nextStatus) {
            $this->transactionController->syncRoomAndTenantAfterPayment($transaction, $nextStatus);

            if ($nextStatus === 'Lunas') {
                NotificationService::sendToUser(
                    (string) $transaction->user_id,
                    'Pembayaran Berhasil (LUNAS)',
                    'Pembayaran '.$transaction->invoice_number.' via '.$paymentTypeLabel.' telah dikonfirmasi otomatis oleh Midtrans.',
                    'payment',
                    ['transaction_id' => (string) $transaction->_id]
                );
                NotificationService::sendToAdmin(
                    'Pembayaran Midtrans Masuk',
                    $transaction->user_name.' melunasi '.$transaction->invoice_number.' ('.$transaction->room_code.') via '.$paymentTypeLabel.'.',
                    'payment',
                    ['transaction_id' => (string) $transaction->_id]
                );
            } elseif ($nextStatus === 'Ditolak') {
                NotificationService::sendToUser(
                    (string) $transaction->user_id,
                    'Pembayaran Gagal / Kedaluwarsa',
                    'Transaksi '.$transaction->invoice_number.' berstatus '.($payload['transaction_status'] ?? 'gagal').'. Silakan ulangi pembayaran.',
                    'payment',
                    ['transaction_id' => (string) $transaction->_id]
                );
            }
        }
    }
}
