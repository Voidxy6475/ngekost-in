<?php

namespace App\Services;

use App\Models\Mongo\MongoUser;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use RuntimeException;
use Throwable;

/**
 * Layanan untuk pembuatan dan validasi JSON Web Token (JWT) menggunakan algoritma HS256.
 */
class JwtService
{
    /**
     * Mengambil secret key JWT dari konfigurasi aplikasi.
     */
    public function secret(): string
    {
        $secret = (string) config('services.jwt.secret');
        if ($secret === '') {
            throw new RuntimeException('JWT_SECRET belum dikonfigurasi.');
        }

        return $secret;
    }

    /**
     * Menghasilkan token JWT baru berdasarkan data pengguna MongoDB.
     */
    public function generateToken(MongoUser $user): string
    {
        $now = time();
        // Masa berlaku token dalam detik (minimal 300 detik / 5 menit)
        $ttlSeconds = max(300, (int) config('services.jwt.ttl', 10080) * 60);

        // Susun klaim payload JWT
        $payload = [
            'iss' => (string) config('services.jwt.issuer', 'http://localhost:8000'),
            'sub' => (string) $user->_id,
            'role' => (string) ($user->role ?? 'tenant'),
            'email' => (string) ($user->email ?? ''),
            'name' => (string) ($user->name ?? ''),
            'iat' => $now,
            'nbf' => $now,
            'exp' => $now + $ttlSeconds,
        ];

        return JWT::encode($payload, $this->secret(), 'HS256');
    }

    /**
     * Mendekode dan memverifikasi token JWT. Mengembalikan null jika tidak valid atau kedaluwarsa.
     *
     * @return object|null
     */
    public function decodeToken(string $token): ?object
    {
        try {
            return JWT::decode($token, new Key($this->secret(), 'HS256'));
        } catch (Throwable) {
            return null;
        }
    }
}
