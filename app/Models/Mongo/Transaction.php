<?php

namespace App\Models\Mongo;

use MongoDB\Laravel\Eloquent\Model;

/**
 * Model MongoDB untuk menyimpan data transaksi pemesanan dan pembayaran sewa kamar.
 */
class Transaction extends Model
{
    // Koneksi database dan nama koleksi MongoDB
    protected $connection = 'mongodb';
    protected $collection = 'transactions';

    // Penamaan field timestamp sesuai konvensi dokumen MongoDB
    public const CREATED_AT = 'createdAt';
    public const UPDATED_AT = 'updatedAt';

    // Daftar field yang boleh diisi secara mass-assignment
    protected $fillable = [
        'invoice_number',
        'order_id',
        'user_id',
        'user_name',
        'room_id',
        'room_code',
        'room_title',
        'description',
        'period_months',
        'gross_amount',
        'discount_rate',
        'discount_amount',
        'amount',
        'start_date',
        'end_date',
        'payment_method',
        'payment_channel',
        'bank_name',
        'account_name',
        'payment_proof_url',
        'snap_token',
        'snap_redirect_url',
        'midtrans_transaction_id',
        'midtrans_status',
        'midtrans_payload',
        'admin_note',
        'status',
        'is_renewal',
        'lease_applied',
        'paid_at',
    ];

    /**
     * Konversi tipe data atribut dokumen secara otomatis.
     */
    protected function casts(): array
    {
        return [
            'period_months' => 'integer',
            'gross_amount' => 'integer',
            'discount_rate' => 'float',
            'discount_amount' => 'integer',
            'amount' => 'integer',
            'is_renewal' => 'boolean',
            'lease_applied' => 'boolean',
            'start_date' => 'datetime',
            'end_date' => 'datetime',
            'paid_at' => 'datetime',
            'createdAt' => 'datetime',
            'updatedAt' => 'datetime',
        ];
    }

    /**
     * Mengubah dokumen transaksi menjadi array terstruktur (lengkap dengan format UI dan tanggal).
     */
    public function toApiArray(): array
    {
        $status = $this->status ?? 'Belum Bayar';
        $uiStatus = match ($status) {
            'Lunas' => 'LUNAS',
            'Menunggu Verifikasi' => 'MENUNGGU',
            'Belum Bayar' => 'BELUM_BAYAR',
            'Ditolak' => 'DITOLAK',
            default => strtoupper($status),
        };

        $created = $this->createdAt ?? now();
        $paidOrCreated = $this->paid_at ?? $created;

        return [
            'id' => (string) $this->_id,
            '_id' => (string) $this->_id,
            'invoice' => $this->invoice_number ?? $this->order_id ?? (string) $this->_id,
            'invoice_number' => $this->invoice_number ?? '',
            'order_id' => $this->order_id ?? '',
            'user_id' => (string) ($this->user_id ?? ''),
            'user_name' => $this->user_name ?? '',
            'room_id' => (string) ($this->room_id ?? ''),
            'room_code' => $this->room_code ?? '',
            'room_title' => $this->room_title ?? '',
            'description' => $this->description ?? 'Sewa Kamar',
            'period_months' => (int) ($this->period_months ?? 1),
            'period' => ((int) ($this->period_months ?? 1)).' Bulan',
            'gross_amount' => (int) ($this->gross_amount ?? $this->amount ?? 0),
            'discount_rate' => (float) ($this->discount_rate ?? 0),
            'discount_amount' => (int) ($this->discount_amount ?? 0),
            'amount' => (int) ($this->amount ?? 0),
            'amount_formatted' => 'Rp '.number_format((int) ($this->amount ?? 0), 0, ',', '.'),
            'start_date' => $this->start_date?->toISOString(),
            'end_date' => $this->end_date?->toISOString(),
            'payment_method' => $this->payment_method ?? 'midtrans',
            'payment_channel' => $this->payment_channel ?? ($this->payment_method === 'manual' ? 'Transfer Manual' : 'Midtrans Snap'),
            'bank_name' => $this->bank_name ?? '',
            'account_name' => $this->account_name ?? '',
            'payment_proof_url' => $this->payment_proof_url ?? null,
            'snap_token' => $this->snap_token ?? null,
            'snap_redirect_url' => $this->snap_redirect_url ?? null,
            'midtrans_transaction_id' => $this->midtrans_transaction_id ?? null,
            'midtrans_status' => $this->midtrans_status ?? null,
            'admin_note' => $this->admin_note ?? '',
            'status' => $status,
            'ui_status' => $uiStatus,
            'year' => $paidOrCreated->format('Y'),
            'month' => $paidOrCreated->format('m'),
            'date' => $paidOrCreated->translatedFormat('d M Y'),
            'full_date' => $paidOrCreated->translatedFormat('d F Y'),
            'time' => $paidOrCreated->setTimezone('Asia/Jakarta')->format('H:i').' WIB',
            'paid_at' => $this->paid_at?->toISOString(),
            'createdAt' => $created->toISOString(),
            'updatedAt' => $this->updatedAt?->toISOString(),
        ];
    }
}
