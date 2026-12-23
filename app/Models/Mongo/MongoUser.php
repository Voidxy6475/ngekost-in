<?php

namespace App\Models\Mongo;

use MongoDB\Laravel\Eloquent\Model;

/**
 * Model MongoDB untuk menyimpan data pengguna (penghuni dan admin kost).
 */
class MongoUser extends Model
{
    // Koneksi database dan nama koleksi MongoDB
    protected $connection = 'mongodb';
    protected $collection = 'users';

    // Penamaan field timestamp sesuai konvensi dokumen MongoDB
    public const CREATED_AT = 'createdAt';
    public const UPDATED_AT = 'updatedAt';

    // Daftar field yang boleh diisi secara mass-assignment
    protected $fillable = [
        'name',
        'email',
        'phone',
        'password',
        'role',
        'emergency_contact',
        'emergency_name',
        'emergency_relation',
        'emergency_phone',
        'address_ktp',
        'nik',
        'id_card_url',
        'id_card_status',
        'occupation',
        'member_code',
        'avatar_url',
        'room_id',
        'room_code',
        'contract_number',
        'lease_start_date',
        'lease_end_date',
        'status',
    ];

    // Sembunyikan field sensitif dari serialisasi JSON
    protected $hidden = [
        'password',
    ];

    /**
     * Konversi tipe data atribut dokumen secara otomatis.
     */
    protected function casts(): array
    {
        return [
            'lease_start_date' => 'datetime',
            'lease_end_date' => 'datetime',
            'createdAt' => 'datetime',
            'updatedAt' => 'datetime',
        ];
    }

    /**
     * Mengembalikan array data pengguna yang aman untuk respons API (tanpa password, NIK disamarkan).
     */
    public function toSafeArray(): array
    {
        $nik = (string) ($this->nik ?? '');
        $nikMasked = strlen($nik) >= 8
            ? substr($nik, 0, 4).str_repeat('*', max(0, strlen($nik) - 8)).substr($nik, -4)
            : $nik;

        $phone = (string) ($this->phone ?? '');
        $waDigits = preg_replace('/\D+/', '', $phone) ?? '';
        if (str_starts_with($waDigits, '0')) {
            $waDigits = '62'.substr($waDigits, 1);
        } elseif ($waDigits !== '' && ! str_starts_with($waDigits, '62')) {
            $waDigits = '62'.$waDigits;
        }

        $whatsappLocal = preg_replace('/^(\+62|62|0)/', '', $phone) ?? $phone;
        $whatsappLocal = ltrim($whatsappLocal, ' -');

        return [
            'id' => (string) $this->_id,
            '_id' => (string) $this->_id,
            'name' => $this->name ?? '',
            'email' => $this->email ?? '',
            'phone' => $phone,
            'phone_display' => $phone,
            'whatsapp_local' => $whatsappLocal,
            'wa_number' => $waDigits,
            'role' => $this->role ?? 'tenant',
            'emergency_contact' => $this->emergency_contact ?? $this->emergency_phone ?? '',
            'emergency_name' => $this->emergency_name ?? '',
            'emergency_relation' => $this->emergency_relation ?? 'Ibu Kandung',
            'emergency_phone' => $this->emergency_phone ?? $this->emergency_contact ?? '',
            'address_ktp' => $this->address_ktp ?? '',
            'nik' => $nik,
            'nik_masked' => $nikMasked,
            'id_card_url' => $this->id_card_url ?? null,
            'id_card_status' => $this->id_card_status ?? 'Pending Review',
            'occupation' => $this->occupation ?? 'Penghuni Kost',
            'member_code' => $this->member_code ?? '',
            'avatar_url' => $this->avatar_url ?? null,
            'room_id' => $this->room_id ? (string) $this->room_id : null,
            'room_code' => $this->room_code ?? null,
            'contract_number' => $this->contract_number ?? null,
            'lease_start_date' => $this->lease_start_date?->toISOString(),
            'lease_end_date' => $this->lease_end_date?->toISOString(),
            'status' => $this->status ?? 'Aktif',
            'createdAt' => $this->createdAt?->toISOString(),
            'updatedAt' => $this->updatedAt?->toISOString(),
        ];
    }
}
