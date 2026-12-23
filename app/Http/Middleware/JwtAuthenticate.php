<?php

namespace App\Http\Middleware;

use App\Models\Mongo\MongoUser;
use App\Services\JwtService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Middleware autentikasi berbasis JSON Web Token (JWT).
 * Memvalidasi header Authorization: Bearer <token> dan memuat data pengguna MongoDB ke request.
 */
class JwtAuthenticate
{
    public function __construct(private readonly JwtService $jwt) {}

    /**
     * Memproses setiap request yang masuk ke route terproteksi JWT.
     */
    public function handle(Request $request, Closure $next): Response
    {
        // Ambil header Authorization dan pastikan menggunakan skema Bearer
        $header = (string) $request->header('Authorization', '');
        if (! str_starts_with($header, 'Bearer ')) {
            return response()->json([
                'success' => false,
                'message' => 'Akses ditolak. Token Bearer tidak ditemukan.',
            ], 401);
        }

        // Ekstrak token dan lakukan dekode/verifikasi tanda tangan JWT
        $token = trim(substr($header, 7));
        $payload = $this->jwt->decodeToken($token);

        if (! $payload || empty($payload->sub)) {
            return response()->json([
                'success' => false,
                'message' => 'Token JWT tidak valid atau telah kedaluwarsa.',
            ], 401);
        }

        // Cari dokumen pengguna di MongoDB berdasarkan klaim subject (sub)
        $user = MongoUser::find($payload->sub);
        if (! $user) {
            return response()->json([
                'success' => false,
                'message' => 'Pengguna tidak ditemukan.',
            ], 401);
        }

        // Simpan objek pengguna dan payload JWT ke atribut request untuk digunakan controller
        $request->attributes->set('auth_user', $user);
        $request->attributes->set('jwt_payload', $payload);

        return $next($request);
    }
}
