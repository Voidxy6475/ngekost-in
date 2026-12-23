<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Mongo\MongoUser;
use App\Models\Mongo\Room;
use App\Models\Mongo\Transaction;
use App\Services\MidtransService;
use App\Services\NotificationService;
use App\Services\UploadService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use InvalidArgumentException;
use MongoDB\BSON\ObjectId;
use Throwable;

/**
 * Controller untuk mengelola transaksi pemesanan, pembayaran sewa, bukti transfer, dan verifikasi admin.
 */
class TransactionController extends Controller
{
    public function __construct(
        private readonly MidtransService $midtrans,
        private readonly UploadService $uploader,
    ) {}

    /**
     * Menampilkan daftar transaksi (penghuni hanya melihat miliknya, admin melihat semua).
     */
    public function index(Request $request): JsonResponse
    {
        /** @var MongoUser $user */
        $user = $request->attributes->get('auth_user');
        $query = Transaction::query();

        if ($user->role !== 'admin') {
            $query->where('user_id', (string) $user->_id);
        }

        $items = $query->orderBy('createdAt', 'desc')->get()->map(fn (Transaction $t) => $t->toApiArray());

        if ($request->filled('year') && strtoupper((string) $request->input('year')) !== 'ALL') {
            $year = (string) $request->input('year');
            $items = $items->where('year', $year)->values();
        }

        if ($request->filled('status') && strtoupper((string) $request->input('status')) !== 'ALL') {
            $filter = strtoupper((string) $request->input('status'));
            $items = $items->filter(function (array $t) use ($filter) {
                return $t['ui_status'] === $filter || strtoupper($t['status']) === $filter;
            })->values();
        }

        if ($request->filled('search')) {
            $kw = strtolower(trim((string) $request->input('search')));
            $items = $items->filter(function (array $t) use ($kw) {
                return str_contains(strtolower($t['invoice_number']), $kw)
                    || str_contains(strtolower($t['order_id']), $kw)
                    || str_contains(strtolower($t['user_name']), $kw)
                    || str_contains(strtolower($t['room_code']), $kw)
                    || str_contains(strtolower($t['description']), $kw);
            })->values();
        }

        return response()->json([
            'success' => true,
            'data' => $items,
            'meta' => [
                'total' => $items->count(),
                'paid_total' => (int) $items->where('status', 'Lunas')->sum('amount'),
                'pending_count' => $items->where('status', 'Menunggu Verifikasi')->count(),
                'unpaid_count' => $items->whereIn('status', ['Belum Bayar', 'Ditolak'])->count(),
            ],
        ]);
    }

    /**
     * Menampilkan detail satu transaksi berdasarkan ID, order_id, atau nomor invoice.
     */
    public function show(Request $request, string $id): JsonResponse
    {
        /** @var MongoUser $user */
        $user = $request->attributes->get('auth_user');
        $transaction = Transaction::find($id)
            ?: Transaction::where('order_id', $id)->first()
            ?: Transaction::where('invoice_number', $id)->first();

        if (! $transaction) {
            return response()->json(['success' => false, 'message' => 'Transaksi tidak ditemukan.'], 404);
        }

        if ($user->role !== 'admin' && (string) $transaction->user_id !== (string) $user->_id) {
            return response()->json(['success' => false, 'message' => 'Akses ditolak.'], 403);
        }

        return response()->json([
            'success' => true,
            'data' => $transaction->toApiArray(),
        ]);
    }

    /**
     * Membuat transaksi pemesanan/perpanjangan sewa baru dengan atomic lock untuk mencegah double-booking.
     */
    public function store(Request $request): JsonResponse
    {
        /** @var MongoUser $user */
        $user = $request->attributes->get('auth_user');

        $validator = Validator::make($request->all(), [
            'room_id' => ['required', 'string'],
            'start_date' => ['required', 'date'],
            'period_months' => ['nullable', 'integer', 'in:1,3,6,12'],
            'payment_method' => ['nullable', 'in:midtrans,manual'],
            'description' => ['nullable', 'string', 'max:200'],
            'is_renewal' => ['nullable', 'boolean'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        $roomId = (string) $request->input('room_id');
        $room = Room::find($roomId) ?: Room::where('room_number', strtoupper($roomId))->first();
        if (! $room) {
            return response()->json(['success' => false, 'message' => 'Kamar tidak ditemukan.'], 404);
        }

        $isRenewal = $request->boolean('is_renewal')
            || ((string) $room->current_tenant_id === (string) $user->_id)
            || ($user->room_code && strtoupper($user->room_code) === strtoupper((string) $room->room_number));

        // Atomic concurrency lock to prevent double-booking on new reservations
        $orderId = 'NGK-'.now()->format('YmdHis').'-'.strtoupper(substr(bin2hex(random_bytes(3)), 0, 6));
        if (! $isRenewal) {
            if ($room->status !== 'Tersedia') {
                return response()->json([
                    'success' => false,
                    'message' => 'Maaf, kamar '.$room->room_number.' sedang tidak tersedia ('.$room->status.').',
                ], 409);
            }

            try {
                $collection = DB::connection('mongodb')->getMongoDB()->selectCollection('rooms');
                $nowMs = now()->getTimestampMs();
                $lockUntilMs = now()->addMinutes(30)->getTimestampMs();
                $locked = $collection->findOneAndUpdate(
                    [
                        '_id' => new ObjectId((string) $room->_id),
                        'status' => 'Tersedia',
                        '$or' => [
                            ['locked_until_ms' => ['$exists' => false]],
                            ['locked_until_ms' => null],
                            ['locked_until_ms' => ['$lt' => $nowMs]],
                            ['locked_by_user_id' => (string) $user->_id],
                        ],
                    ],
                    [
                        '$set' => [
                            'locked_by_user_id' => (string) $user->_id,
                            'locked_order_id' => $orderId,
                            'locked_until_ms' => $lockUntilMs,
                        ],
                    ]
                );

                if (! $locked) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Kamar '.$room->room_number.' sedang dipesan oleh penyewa lain. Silakan coba beberapa saat lagi atau pilih unit lain.',
                    ], 409);
                }
            } catch (Throwable) {
                // Fallback check if ObjectId conversion fails
            }
        }

        $months = (int) $request->input('period_months', 1);
        $discountRate = match ($months) {
            6 => 0.03,
            12 => 0.05,
            default => 0.0,
        };

        $monthlyPrice = max(1, $room->monthlyPrice());
        $grossAmount = $monthlyPrice * $months;
        $discountAmount = (int) round($grossAmount * $discountRate);
        $amount = max(1, $grossAmount - $discountAmount);

        $startDate = Carbon::parse((string) $request->input('start_date'));
        if ($isRenewal && $user->lease_end_date && $user->lease_end_date->isFuture()) {
            $startDate = $user->lease_end_date->copy();
        }
        $endDate = (clone $startDate)->addMonths($months);
        $paymentMethod = (string) $request->input('payment_method', 'midtrans');
        $invoiceNumber = 'INV-'.now()->format('Ym').'-'.strtoupper(substr(bin2hex(random_bytes(2)), 0, 4));
        $description = (string) ($request->input('description') ?: ('Sewa '.$room->room_number.' ('.$months.' Bulan - '.$startDate->translatedFormat('M Y').')'));

        $transaction = Transaction::create([
            'invoice_number' => $invoiceNumber,
            'order_id' => $orderId,
            'user_id' => (string) $user->_id,
            'user_name' => (string) $user->name,
            'room_id' => (string) $room->_id,
            'room_code' => (string) $room->room_number,
            'room_title' => (string) ($room->title ?? ('Unit '.$room->room_number)),
            'description' => $description,
            'period_months' => $months,
            'gross_amount' => $grossAmount,
            'discount_rate' => $discountRate,
            'discount_amount' => $discountAmount,
            'amount' => $amount,
            'start_date' => $startDate,
            'end_date' => $endDate,
            'payment_method' => $paymentMethod,
            'payment_channel' => $paymentMethod === 'manual' ? 'Transfer Manual' : 'Midtrans Snap',
            'status' => 'Belum Bayar',
            'is_renewal' => $isRenewal,
            'lease_applied' => false,
        ]);

        // Optionally generate Midtrans Snap token right away
        $snapData = null;
        $snapError = null;
        if ($paymentMethod === 'midtrans') {
            try {
                $snapData = $this->midtrans->createSnapTransaction($transaction, $user);
                $transaction->snap_token = $snapData['token'];
                $transaction->snap_redirect_url = $snapData['redirect_url'];
                $transaction->save();
            } catch (Throwable $e) {
                $snapError = $e->getMessage();
            }
        }

        if ($paymentMethod !== 'midtrans') {
            NotificationService::sendToAdmin(
                'Pemesanan / Tagihan Baru',
                $user->name.' membuat transaksi '.$invoiceNumber.' untuk '.$room->room_number.' (Rp '.number_format($amount, 0, ',', '.').').',
                'payment',
                ['transaction_id' => (string) $transaction->_id, 'order_id' => $orderId]
            );

            NotificationService::sendToUser(
                (string) $user->_id,
                'Transaksi Dibuat',
                'Tagihan '.$invoiceNumber.' sebesar Rp '.number_format($amount, 0, ',', '.').' siap dibayar.',
                'payment',
                ['transaction_id' => (string) $transaction->_id, 'order_id' => $orderId]
            );
        }

        return response()->json([
            'success' => true,
            'message' => 'Transaksi berhasil dibuat.',
            'data' => [
                'transaction' => $transaction->fresh()->toApiArray(),
                'snap_token' => $snapData['token'] ?? null,
                'redirect_url' => $snapData['redirect_url'] ?? null,
                'snap_error' => $snapError,
            ],
        ], 201);
    }

    /**
     * Mengunggah bukti transfer manual dan mengubah status transaksi menjadi Menunggu Verifikasi.
     */
    public function uploadProof(Request $request, string $id): JsonResponse
    {
        /** @var MongoUser $user */
        $user = $request->attributes->get('auth_user');
        $transaction = Transaction::find($id)
            ?: Transaction::where('invoice_number', $id)->first()
            ?: Transaction::where('order_id', $id)->first();

        if (! $transaction) {
            return response()->json(['success' => false, 'message' => 'Transaksi tidak ditemukan.'], 404);
        }

        if ($user->role !== 'admin' && (string) $transaction->user_id !== (string) $user->_id) {
            return response()->json(['success' => false, 'message' => 'Akses ditolak.'], 403);
        }

        $validator = Validator::make($request->all(), [
            'bank_name' => ['nullable', 'string', 'max:100'],
            'account_name' => ['nullable', 'string', 'max:150'],
            'payment_proof' => ['nullable', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:5120'],
            'payment_proof_url' => ['nullable', 'string', 'max:500'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        $proofUrl = $request->input('payment_proof_url');
        if ($request->hasFile('payment_proof')) {
            try {
                $proofUrl = $this->uploader->store($request->file('payment_proof'), 'payments');
            } catch (InvalidArgumentException $e) {
                return response()->json(['success' => false, 'message' => $e->getMessage()], 422);
            }
        }

        if ($proofUrl) {
            $transaction->payment_proof_url = $proofUrl;
        }
        $transaction->payment_method = 'manual';
        $transaction->bank_name = (string) ($request->input('bank_name') ?: $transaction->bank_name ?: 'Transfer Manual');
        $transaction->payment_channel = $transaction->bank_name;
        $transaction->account_name = (string) ($request->input('account_name') ?: $transaction->account_name ?: $user->name);
        $transaction->status = 'Menunggu Verifikasi';
        $transaction->save();

        NotificationService::sendToAdmin(
            'Bukti Transfer Baru Menunggu Verifikasi',
            $user->name.' mengirim bukti transfer untuk '.$transaction->invoice_number.' ('.$transaction->bank_name.').',
            'payment',
            ['transaction_id' => (string) $transaction->_id]
        );

        return response()->json([
            'success' => true,
            'message' => 'Bukti pembayaran terkirim! Status berubah menjadi Menunggu Verifikasi.',
            'data' => $transaction->fresh()->toApiArray(),
        ]);
    }

    /**
     * Memverifikasi pembayaran manual oleh admin (Lunas atau Ditolak) dan menyinkronkan status kamar.
     */
    public function adminVerify(Request $request, string $id): JsonResponse
    {
        $transaction = Transaction::find($id)
            ?: Transaction::where('invoice_number', $id)->first()
            ?: Transaction::where('order_id', $id)->first();

        if (! $transaction) {
            return response()->json(['success' => false, 'message' => 'Transaksi tidak ditemukan.'], 404);
        }

        $validator = Validator::make($request->all(), [
            'status' => ['required', 'in:Lunas,Ditolak,Menunggu Verifikasi,LUNAS,DITOLAK'],
            'admin_note' => ['nullable', 'string', 'max:500'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first(),
            ], 422);
        }

        $rawStatus = strtoupper((string) $request->input('status'));
        $nextStatus = match ($rawStatus) {
            'LUNAS' => 'Lunas',
            'DITOLAK' => 'Ditolak',
            default => (string) $request->input('status'),
        };

        $transaction->status = $nextStatus;
        $transaction->admin_note = (string) $request->input('admin_note', '');
        if ($nextStatus === 'Lunas' && ! $transaction->paid_at) {
            $transaction->paid_at = now();
        }
        $transaction->save();

        $this->syncRoomAndTenantAfterPayment($transaction, $nextStatus);

        NotificationService::sendToUser(
            (string) $transaction->user_id,
            $nextStatus === 'Lunas' ? 'Pembayaran Diverifikasi (LUNAS)' : 'Pembayaran Ditolak',
            $nextStatus === 'Lunas'
                ? 'Pembayaran '.$transaction->invoice_number.' telah diverifikasi. Kuitansi digital tersedia.'
                : 'Pembayaran '.$transaction->invoice_number.' ditolak. '.($transaction->admin_note ? 'Alasan: '.$transaction->admin_note : ''),
            'payment',
            ['transaction_id' => (string) $transaction->_id]
        );

        return response()->json([
            'success' => true,
            'message' => $nextStatus === 'Lunas'
                ? 'Pembayaran diverifikasi! Status kamar otomatis diperbarui menjadi Penuh.'
                : 'Status pembayaran diperbarui menjadi '.$nextStatus.'.',
            'data' => $transaction->fresh()->toApiArray(),
        ]);
    }

    /**
     * Membatalkan dan menghapus transaksi yang belum dibayar/gagal serta melepaskan kunci kamar.
     */
    public function cancel(Request $request, string $id): JsonResponse
    {
        /** @var MongoUser $user */
        $user = $request->attributes->get('auth_user');
        $transaction = Transaction::find($id)
            ?: Transaction::where('order_id', $id)->first()
            ?: Transaction::where('invoice_number', $id)->first();

        if (! $transaction) {
            return response()->json([
                'success' => true,
                'deleted' => false,
                'message' => 'Transaksi sudah tidak ada.',
            ]);
        }

        if ($user->role !== 'admin' && (string) $transaction->user_id !== (string) $user->_id) {
            return response()->json(['success' => false, 'message' => 'Akses ditolak.'], 403);
        }

        if ($transaction->status === 'Lunas' || $transaction->status === 'Menunggu Verifikasi') {
            return response()->json([
                'success' => false,
                'deleted' => false,
                'message' => 'Transaksi yang sudah dibayar atau menunggu verifikasi tidak dapat dibatalkan.',
            ], 409);
        }

        $this->syncRoomAndTenantAfterPayment($transaction, 'Ditolak');
        $transaction->delete();

        return response()->json([
            'success' => true,
            'deleted' => true,
            'message' => 'Transaksi gagal/dibatalkan tidak disimpan.',
        ]);
    }

    /**
     * Menyinkronkan status kamar, kontrak penghuni, dan kunci pemesanan setelah status pembayaran berubah.
     */
    public function syncRoomAndTenantAfterPayment(Transaction $transaction, string $status): void
    {
        $room = $transaction->room_id
            ? Room::find($transaction->room_id)
            : Room::where('room_number', $transaction->room_code)->first();

        $tenant = $transaction->user_id ? MongoUser::find($transaction->user_id) : null;

        if ($status === 'Lunas') {
            if ($room) {
                $room->status = 'Penuh';
                $room->current_tenant_id = $transaction->user_id;
                $room->current_tenant_name = $tenant?->name ?? $transaction->user_name;
                $room->save();

                // Clear lock
                try {
                    DB::connection('mongodb')->getMongoDB()->selectCollection('rooms')->updateOne(
                        ['_id' => new ObjectId((string) $room->_id)],
                        ['$unset' => ['locked_by_user_id' => '', 'locked_order_id' => '', 'locked_until_ms' => '']]
                    );
                } catch (Throwable) {
                }
            }

            if ($tenant && $room && ! $transaction->lease_applied) {
                $months = max(1, (int) ($transaction->period_months ?: 1));
                $isSameRoom = ($tenant->room_code && strtoupper((string) $tenant->room_code) === strtoupper((string) $room->room_number))
                    || ($tenant->room_id && (string) $tenant->room_id === (string) $room->_id);
                $hasActiveFutureLease = $isSameRoom && $tenant->lease_end_date && $tenant->lease_end_date->isFuture();

                $tenant->room_id = (string) $room->_id;
                $tenant->room_code = $room->room_number;

                if ($hasActiveFutureLease || ($transaction->is_renewal && $isSameRoom)) {
                    if ($tenant->lease_end_date && $tenant->lease_end_date->isFuture()) {
                        // Perpanjangan saat sewa masih aktif: pertahankan tanggal mulai & tambahkan durasi ke tanggal akhir
                        if (! $tenant->lease_start_date) {
                            $tenant->lease_start_date = $transaction->start_date ?? now();
                        }
                        $tenant->lease_end_date = $tenant->lease_end_date->copy()->addMonths($months);
                    } else {
                        // Sewa sebelumnya sudah kedaluwarsa: mulai ulang dari hari ini
                        $tenant->lease_start_date = now();
                        $tenant->lease_end_date = now()->addMonths($months);
                    }
                    if (! $tenant->contract_number) {
                        $tenant->contract_number = 'KTR/'.($transaction->invoice_number ?: now()->format('Ym'));
                    }
                } else {
                    // Pemesanan kamar baru
                    $tenant->contract_number = 'KTR/'.($transaction->invoice_number ?: now()->format('Ym'));
                    $tenant->lease_start_date = $transaction->start_date ?? now();
                    $tenant->lease_end_date = $transaction->end_date ?? now()->addMonths($months);
                }

                $tenant->status = 'Aktif';
                $tenant->save();

                $transaction->lease_applied = true;
                $transaction->save();
            }
        } elseif ($status === 'Ditolak' && $room) {
            // Release lock if this order was holding the room
            try {
                DB::connection('mongodb')->getMongoDB()->selectCollection('rooms')->updateOne(
                    [
                        '_id' => new ObjectId((string) $room->_id),
                        'locked_order_id' => $transaction->order_id,
                    ],
                    ['$unset' => ['locked_by_user_id' => '', 'locked_order_id' => '', 'locked_until_ms' => '']]
                );
            } catch (Throwable) {
            }
        }
    }
}
