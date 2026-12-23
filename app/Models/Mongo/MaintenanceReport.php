<?php

namespace App\Models\Mongo;

use MongoDB\Laravel\Eloquent\Model;

/**
 * Model MongoDB untuk menyimpan laporan kerusakan / pemeliharaan fasilitas kamar.
 */
class MaintenanceReport extends Model
{
    // Koneksi database dan nama koleksi MongoDB
    protected $connection = 'mongodb';
    protected $collection = 'maintenance_reports';

    // Penamaan field timestamp sesuai konvensi dokumen MongoDB
    public const CREATED_AT = 'createdAt';
    public const UPDATED_AT = 'updatedAt';

    // Daftar field yang boleh diisi secara mass-assignment
    protected $fillable = [
        'ticket_code',
        'user_id',
        'reporter_name',
        'reporter_phone',
        'room_id',
        'room_code',
        'location_label',
        'is_inventory',
        'category',
        'urgency',
        'visit_schedule',
        'title',
        'description',
        'photo_url',
        'photo_urls',
        'status',
        'admin_status',
        'technician_id',
        'technician_snapshot',
        'technician_notes',
        'cost',
        'rating',
        'resolved_at',
    ];

    /**
     * Konversi tipe data atribut dokumen secara otomatis.
     */
    protected function casts(): array
    {
        return [
            'is_inventory' => 'boolean',
            'cost' => 'integer',
            'rating' => 'integer',
            'resolved_at' => 'datetime',
            'createdAt' => 'datetime',
            'updatedAt' => 'datetime',
        ];
    }

    /**
     * Mengubah dokumen laporan kerusakan menjadi array terstruktur untuk respons API.
     */
    public function toApiArray(): array
    {
        $photoUrls = is_array($this->photo_urls) ? array_values($this->photo_urls) : [];
        if ($this->photo_url && ! in_array($this->photo_url, $photoUrls, true)) {
            array_unshift($photoUrls, $this->photo_url);
        }

        return [
            'id' => (string) $this->_id,
            '_id' => (string) $this->_id,
            'ticket_code' => $this->ticket_code ?? ('#TK-'.strtoupper(substr((string) $this->_id, -4))),
            'user_id' => (string) ($this->user_id ?? ''),
            'reporter_name' => $this->reporter_name ?? 'Penghuni',
            'reporter_phone' => $this->reporter_phone ?? '',
            'room_id' => $this->room_id ? (string) $this->room_id : null,
            'room_code' => $this->room_code ?? '',
            'location_label' => $this->location_label ?? ($this->room_code ? 'Unit '.$this->room_code : 'Area Umum'),
            'is_inventory' => (bool) ($this->is_inventory ?? false),
            'category' => $this->category ?? 'lainnya',
            'urgency' => $this->urgency ?? 'sedang',
            'visit_schedule' => $this->visit_schedule ?? 'pagi',
            'title' => $this->title ?? 'Laporan Kerusakan Fasilitas',
            'description' => $this->description ?? '',
            'photo_url' => $photoUrls[0] ?? null,
            'photo_urls' => $photoUrls,
            'status' => $this->status ?? 'Terkirim',
            'admin_status' => $this->admin_status ?? match ($this->status) {
                'Selesai' => 'Selesai',
                'Sedang Dikerjakan' => 'Dalam Pengerjaan',
                default => $this->technician_id ? 'Ditugaskan' : 'Belum Ditugaskan',
            },
            'technician_id' => $this->technician_id ? (string) $this->technician_id : null,
            'technician' => $this->technician_snapshot ?? null,
            'technician_notes' => $this->technician_notes ?? '',
            'cost' => (int) ($this->cost ?? 0),
            'rating' => $this->rating !== null ? (int) $this->rating : null,
            'resolved_at' => $this->resolved_at?->toISOString(),
            'time_display' => ($this->createdAt ?? now())->setTimezone('Asia/Jakarta')->translatedFormat('d M Y, H:i').' WIB',
            'createdAt' => $this->createdAt?->toISOString(),
            'updatedAt' => $this->updatedAt?->toISOString(),
        ];
    }
}
