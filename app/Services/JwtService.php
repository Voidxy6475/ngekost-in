<?php

namespace App\Services;

use App\Models\Mongo\MongoUser;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use RuntimeException;
use Throwable;

class JwtService
{
    public function secret(): string
    {
        $secret = (string) config('services.jwt.secret');
        if ($secret === '') {
            throw new RuntimeException('JWT_SECRET belum dikonfigurasi.');
        }

        return $secret;
    }

    public function generateToken(MongoUser $user): string
    {
        $now = time();
        $ttlSeconds = max(300, (int) config('services.jwt.ttl', 10080) * 60);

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
