<?php

namespace App\Models\Mongo;

use MongoDB\Laravel\Eloquent\Model;

/**
 * Model MongoDB untuk menyimpan data unit kamar kost.
 */
class Room extends Model
{
    // Koneksi database dan nama koleksi MongoDB
    protected $connection = 'mongodb';
    protected $collection = 'rooms';

    // Penamaan field timestamp sesuai konvensi dokumen MongoDB
    public const CREATED_AT = 'createdAt';
    public const UPDATED_AT = 'updatedAt';

    // Daftar field yang boleh diisi secara mass-assignment
    protected $fillable = [
        'room_number',
        'title',
        'category',
        'type',
        'gender_type',
        'floor',
        'floor_detail',
        'dimension',
        'size_sqm',
        'facilities',
        'detail_facilities',
        'pricing',
        'status',
        'images',
        'location_desc',
        'note',
        'current_tenant_id',
        'current_tenant_name',
        'is_catalog_featured',
    ];

    /**
     * Konversi tipe data atribut dokumen secara otomatis.
     */
    protected function casts(): array
    {
        return [
            'size_sqm' => 'float',
            'is_catalog_featured' => 'boolean',
            'createdAt' => 'datetime',
            'updatedAt' => 'datetime',
        ];
    }

    /**
     * Mengambil harga sewa bulanan kamar dalam satuan Rupiah (integer).
     */
    public function monthlyPrice(): int
    {
        $pricing = $this->pricing ?? [];

        return (int) ($pricing['monthly'] ?? 0);
    }

    /**
     * Mengubah dokumen kamar menjadi array terstruktur untuk respons API frontend.
     */
    public function toApiArray(): array
    {
        $pricing = $this->pricing ?? [
            'daily' => 0,
            'weekly' => 0,
            'monthly' => 0,
        ];

        $monthly = (int) ($pricing['monthly'] ?? 0);
        $status = $this->status ?? 'Tersedia';
        $uiStatus = match ($status) {
            'Tersedia' => 'available',
            'Penuh' => 'occupied',
            'Maintenance' => 'maintenance',
            default => 'available',
        };

        $images = is_array($this->images) ? array_values($this->images) : [];
        $facilities = is_array($this->facilities) ? array_values($this->facilities) : [];
        $detailFacilities = is_array($this->detail_facilities) ? array_values($this->detail_facilities) : [];

        return [
            'id' => (string) $this->_id,
            '_id' => (string) $this->_id,
            'room_number' => $this->room_number ?? '',
            'code' => $this->room_number ?? '',
            'title' => $this->title ?? ('Unit '.($this->room_number ?? '').' - '.($this->type ?? '')),
            'category' => $this->category ?? ('Tipe '.($this->type ?? 'Standard')),
            'type' => $this->type ?? 'Standard',
            'gender_type' => $this->gender_type ?? 'Campur',
            'floor' => $this->floor ?? 'Lantai 1',
            'floor_detail' => $this->floor_detail ?? ('Kamar '.($this->room_number ?? '').' • '.($this->floor ?? 'Lantai 1')),
            'dimension' => $this->dimension ?? '3 x 4 m',
            'size' => $this->dimension ? str_replace('Dimensi: ', '', (string) $this->dimension) : '3 x 4 m',
            'size_sqm' => (float) ($this->size_sqm ?? 12),
            'facilities' => $facilities,
            'tags' => $facilities,
            'detail_facilities' => $detailFacilities,
            'pricing' => [
                'daily' => (int) ($pricing['daily'] ?? round($monthly / 25)),
                'weekly' => (int) ($pricing['weekly'] ?? round($monthly / 3.5)),
                'monthly' => $monthly,
            ],
            'price' => $monthly,
            'status' => $status,
            'ui_status' => $uiStatus,
            'available' => $status === 'Tersedia',
            'images' => $images,
            'image' => $images[0] ?? null,
            'location_desc' => $this->location_desc ?? 'Gedung Utama NgeKost-In Sentral, Cilandak Barat, Jakarta Selatan.',
            'note' => $this->note ?? '',
            'tenant' => $this->current_tenant_name ?? null,
            'current_tenant_id' => $this->current_tenant_id ? (string) $this->current_tenant_id : null,
            'current_tenant_name' => $this->current_tenant_name ?? null,
            'is_catalog_featured' => (bool) ($this->is_catalog_featured ?? false),
            'createdAt' => $this->createdAt?->toISOString(),
            'updatedAt' => $this->updatedAt?->toISOString(),
        ];
    }
}
