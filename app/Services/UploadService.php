<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Str;
use InvalidArgumentException;

/**
 * Layanan untuk memvalidasi dan menyimpan file unggahan (bukti bayar, KTP, foto kerusakan).
 */
class UploadService
{
    // Daftar ekstensi file yang diizinkan
    private const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'pdf'];
    // Batas ukuran file maksimal (5MB)
    private const MAX_BYTES = 5 * 1024 * 1024; // 5MB

    /**
     * Memvalidasi ekstensi (.jpg, .jpeg, .png, .pdf), ukuran (maks 5MB), dan MIME type,
     * lalu menyimpan file ke disk public dan mengembalikan URL publiknya.
     */
    public function store(UploadedFile $file, string $folder = 'general'): string
    {
        // Validasi ekstensi file
        $extension = strtolower($file->getClientOriginalExtension());
        if (! in_array($extension, self::ALLOWED_EXTENSIONS, true)) {
            throw new InvalidArgumentException('Format file tidak diizinkan. Hanya .jpg, .jpeg, .png, atau .pdf.');
        }

        // Validasi ukuran file
        $size = (int) $file->getSize();
        if ($size > self::MAX_BYTES) {
            throw new InvalidArgumentException('Ukuran file maksimal 5MB.');
        }

        // Validasi tipe konten (MIME type)
        $mime = strtolower((string) $file->getMimeType());
        $allowedMimes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
        if ($mime !== '' && ! in_array($mime, $allowedMimes, true)) {
            throw new InvalidArgumentException('Tipe konten file tidak valid.');
        }

        // Sanitasi nama folder dan buat nama file unik berbasis timestamp
        $safeFolder = trim(preg_replace('/[^a-zA-Z0-9_\-\/]/', '', $folder) ?? 'general', '/');
        $filename = now()->format('YmdHis').'_'.Str::random(10).'.'.$extension;
        $path = $file->storeAs('uploads/'.$safeFolder, $filename, 'public');

        return url('storage/'.$path);
    }
}
