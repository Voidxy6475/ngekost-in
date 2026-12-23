<?php

namespace App\Models\Mongo;

use MongoDB\Laravel\Eloquent\Model;

/**
 * Model MongoDB untuk menyimpan data mitra teknisi perbaikan fasilitas kost.
 */
class Technician extends Model
{
    // Koneksi database dan nama koleksi MongoDB
    protected $connection = 'mongodb';
    protected $collection = 'technicians';

    // Penamaan field timestamp sesuai konvensi dokumen MongoDB
    public const CREATED_AT = 'createdAt';
    public const UPDATED_AT = 'updatedAt';

    // Daftar field yang boleh diisi secara mass-assignment
    protected $fillable = [
        'name',
        'short_name',
        'initials',
        'specialty',
        'short_specialty',
        'partnership',
        'phone_display',
        'wa_number',
        'location',
        'avatar_class',
    ];

    /**
     * Mengubah dokumen teknisi menjadi array terstruktur untuk respons API.
     */
    public function toApiArray(): array
    {
        return [
            'id' => (string) $this->_id,
            '_id' => (string) $this->_id,
            'name' => $this->name ?? '',
            'shortName' => $this->short_name ?? $this->name ?? '',
            'initials' => $this->initials ?? 'TK',
            'specialty' => $this->specialty ?? '',
            'shortSpecialty' => $this->short_specialty ?? $this->specialty ?? '',
            'partnership' => $this->partnership ?? 'Teknisi Perorangan / Mitra Langganan',
            'phoneDisplay' => $this->phone_display ?? '',
            'waNumber' => $this->wa_number ?? '',
            'location' => $this->location ?? 'Jakarta Selatan',
            'avatarClass' => $this->avatar_class ?? 'bg-primary-fixed text-on-primary-fixed',
        ];
    }
}
