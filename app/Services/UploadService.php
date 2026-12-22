<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Str;
use InvalidArgumentException;

class UploadService
{
    private const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'pdf'];
    private const MAX_BYTES = 5 * 1024 * 1024; // 5MB

    /**
     * Validates extension (.jpg, .jpeg, .png, .pdf) and size (max 5MB), then stores in public disk.
     */
    public function store(UploadedFile $file, string $folder = 'general'): string
    {
        $extension = strtolower($file->getClientOriginalExtension());
        if (! in_array($extension, self::ALLOWED_EXTENSIONS, true)) {
            throw new InvalidArgumentException('Format file tidak diizinkan. Hanya .jpg, .jpeg, .png, atau .pdf.');
        }

        $size = (int) $file->getSize();
        if ($size > self::MAX_BYTES) {
            throw new InvalidArgumentException('Ukuran file maksimal 5MB.');
        }

        $mime = strtolower((string) $file->getMimeType());
        $allowedMimes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
        if ($mime !== '' && ! in_array($mime, $allowedMimes, true)) {
            throw new InvalidArgumentException('Tipe konten file tidak valid.');
        }

        $safeFolder = trim(preg_replace('/[^a-zA-Z0-9_\-\/]/', '', $folder) ?? 'general', '/');
        $filename = now()->format('YmdHis').'_'.Str::random(10).'.'.$extension;
        $path = $file->storeAs('uploads/'.$safeFolder, $filename, 'public');

        return url('storage/'.$path);
    }
}
