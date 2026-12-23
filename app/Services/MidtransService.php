<?php

namespace App\Services;

use App\Models\Mongo\MongoUser;
use App\Models\Mongo\Transaction;
use Illuminate\Support\Facades\Http;
use RuntimeException;
use Throwable;

/**
 * Layanan integrasi payment gateway Midtrans (Snap API, Core API, dan verifikasi webhook).
 */
class MidtransService
{
    /**
     * Mengambil Server Key Midtrans dari konfigurasi.
     */
    public function serverKey(): string
    {
        return (string) config('services.midtrans.server_key', '');
    }

    /**
     * Mengambil Client Key Midtrans dari konfigurasi.
     */
    public function clientKey(): string
    {
        return (string) config('services.midtrans.client_key', '');
    }

    /**
     * Menentukan apakah aplikasi berjalan di mode produksi Midtrans.
     */
    public function isProduction(): bool
    {
        return (bool) config('services.midtrans.is_production', false);
    }

    /**
     * Mengembalikan base URL endpoint Snap API (production atau sandbox).
     */
    public function snapBaseUrl(): string
    {
        return $this->isProduction()
            ? 'https://app.midtrans.com/snap/v1/transactions'
            : 'https://app.sandbox.midtrans.com/snap/v1/transactions';
    }

    /**
     * Mengembalikan base URL endpoint Core API (production atau sandbox).
     */
    public function coreBaseUrl(): string
    {
        return $this->isProduction()
            ? 'https://api.midtrans.com/v2'
            : 'https://api.sandbox.midtrans.com/v2';
    }

    /**
     * Membuat transaksi Snap Midtrans dan mengembalikan token, redirect URL, serta order_id.
     *
     * @return array{token: string, redirect_url: string, order_id: string}
     */
    public function createSnapTransaction(Transaction $transaction, MongoUser $user): array
    {
        $serverKey = $this->serverKey();
        if ($serverKey === '') {
            throw new RuntimeException('MIDTRANS_SERVER_KEY belum dikonfigurasi.');
        }

        $orderId = $transaction->order_id ?: ('NGK-'.now()->format('YmdHis').'-'.strtoupper(substr(md5((string) $transaction->_id), 0, 6)));
        $amount = max(1, (int) $transaction->amount);

        $itemName = substr((string) ($transaction->description ?: 'Sewa Kamar '.$transaction->room_code), 0, 50);

        $rawEmail = strtolower(trim((string) ($user->email ?? '')));
        $isValidEmail = filter_var($rawEmail, FILTER_VALIDATE_EMAIL)
            && preg_match('/^[^@\s]+@[^@\s]+\.[a-zA-Z]{2,}$/', $rawEmail);
        $customerEmail = $isValidEmail ? $rawEmail : 'tenant@ngekostin.id';

        $payload = [
            'transaction_details' => [
                'order_id' => $orderId,
                'gross_amount' => $amount,
            ],
            'item_details' => [
                [
                    'id' => (string) ($transaction->room_code ?: 'ROOM'),
                    'price' => $amount,
                    'quantity' => 1,
                    'name' => $itemName,
                ],
            ],
            'customer_details' => [
                'first_name' => (string) ($user->name ?: 'Penghuni NgeKost-In'),
                'email' => $customerEmail,
                'phone' => (string) ($user->phone ?: ''),
            ],
            'callbacks' => [
                'finish' => rtrim((string) env('FRONTEND_URL', 'http://localhost:5173'), '/').'/?payment=finish&order_id='.urlencode($orderId),
            ],
        ];

        $response = Http::withBasicAuth($serverKey, '')
            ->acceptJson()
            ->timeout(20)
            ->post($this->snapBaseUrl(), $payload);

        if (! $response->successful()) {
            $body = $response->json();
            $errMsg = is_array($body) && isset($body['error_messages'])
                ? implode('; ', (array) $body['error_messages'])
                : ($response->body() ?: 'Gagal menghubungi server Midtrans.');

            throw new RuntimeException('Midtrans Snap error: '.$errMsg);
        }

        $data = $response->json();
        $token = (string) ($data['token'] ?? '');
        $redirectUrl = (string) ($data['redirect_url'] ?? '');

        if ($token === '') {
            throw new RuntimeException('Midtrans tidak mengembalikan Snap token.');
        }

        return [
            'token' => $token,
            'redirect_url' => $redirectUrl,
            'order_id' => $orderId,
        ];
    }

    /**
     * Memvalidasi signature_key SHA-512 dari webhook Midtrans.
     */
    public function verifySignature(string $orderId, string $statusCode, string $grossAmount, string $signatureKey): bool
    {
        $serverKey = $this->serverKey();
        if ($serverKey === '' || $signatureKey === '') {
            return false;
        }

        $expected = hash('sha512', $orderId.$statusCode.$grossAmount.$serverKey);

        return hash_equals($expected, $signatureKey);
    }

    /**
     * Mengambil status transaksi terbaru langsung dari Midtrans Core API.
     *
     * @return array<string, mixed>|null
     */
    public function fetchTransactionStatus(string $orderId): ?array
    {
        $serverKey = $this->serverKey();
        if ($serverKey === '') {
            return null;
        }

        try {
            $response = Http::withBasicAuth($serverKey, '')
                ->acceptJson()
                ->timeout(15)
                ->get($this->coreBaseUrl().'/'.urlencode($orderId).'/status');

            if (! $response->successful()) {
                return null;
            }

            return $response->json();
        } catch (Throwable) {
            return null;
        }
    }

    /**
     * Memetakan transaction_status dan fraud_status dari Midtrans ke status transaksi NgeKost-In.
     */
    public function mapStatus(string $transactionStatus, string $fraudStatus = ''): string
    {
        $ts = strtolower($transactionStatus);
        $fs = strtolower($fraudStatus);

        if ($ts === 'capture') {
            return $fs === 'challenge' ? 'Menunggu Verifikasi' : 'Lunas';
        }

        if ($ts === 'settlement') {
            return 'Lunas';
        }

        if ($ts === 'pending') {
            return 'Menunggu Verifikasi';
        }

        if (in_array($ts, ['deny', 'cancel', 'expire', 'failure'], true)) {
            return 'Ditolak';
        }

        return 'Menunggu Verifikasi';
    }
}
