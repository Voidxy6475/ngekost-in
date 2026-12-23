<?php

namespace App\Models\Mongo;

use MongoDB\Laravel\Eloquent\Model;

/**
 * Model MongoDB untuk menyimpan notifikasi sistem bagi penghuni dan admin.
 */
class SystemNotification extends Model
{
    // Koneksi database dan nama koleksi MongoDB
    protected $connection = 'mongodb';
    protected $collection = 'notifications';

    // Penamaan field timestamp sesuai konvensi dokumen MongoDB
    public const CREATED_AT = 'createdAt';
    public const UPDATED_AT = 'updatedAt';

    // Daftar field yang boleh diisi secara mass-assignment
    protected $fillable = [
        'user_id',
        'target_role',
        'type',
        'title',
        'message',
        'is_read',
        'meta',
    ];

    /**
     * Konversi tipe data atribut dokumen secara otomatis.
     */
    protected function casts(): array
    {
        return [
            'is_read' => 'boolean',
            'createdAt' => 'datetime',
            'updatedAt' => 'datetime',
        ];
    }

    /**
     * Mengubah dokumen notifikasi menjadi array terstruktur untuk respons API.
     */
    public function toApiArray(): array
    {
        return [
            'id' => (string) $this->_id,
            '_id' => (string) $this->_id,
            'user_id' => $this->user_id ? (string) $this->user_id : null,
            'target_role' => $this->target_role ?? 'tenant',
            'type' => $this->type ?? 'info',
            'title' => $this->title ?? '',
            'message' => $this->message ?? '',
            'is_read' => (bool) ($this->is_read ?? false),
            'meta' => $this->meta ?? [],
            'createdAt' => $this->createdAt?->toISOString(),
        ];
    }
}
