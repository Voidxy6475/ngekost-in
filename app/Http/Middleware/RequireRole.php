<?php

namespace App\Http\Middleware;

use App\Models\Mongo\MongoUser;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Middleware otorisasi berbasis peran (Role-Based Access Control / RBAC).
 * Memastikan pengguna yang terautentikasi memiliki salah satu role yang diizinkan.
 */
class RequireRole
{
    /**
     * Memeriksa hak akses role pengguna terhadap daftar role yang diizinkan pada route.
     */
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        // Ambil pengguna yang sebelumnya disematkan oleh middleware JwtAuthenticate
        /** @var MongoUser|null $user */
        $user = $request->attributes->get('auth_user');
        if (! $user) {
            return response()->json([
                'success' => false,
                'message' => 'Autentikasi diperlukan.',
            ], 401);
        }

        // Normalisasi daftar role yang diizinkan (mendukung format dipisah koma)
        $allowed = [];
        foreach ($roles as $role) {
            foreach (explode(',', $role) as $item) {
                $allowed[] = strtolower(trim($item));
            }
        }

        // Bandingkan role pengguna dengan daftar role yang diizinkan
        $userRole = strtolower((string) ($user->role ?? 'tenant'));
        if (! empty($allowed) && ! in_array($userRole, $allowed, true)) {
            return response()->json([
                'success' => false,
                'message' => 'Anda tidak memiliki hak akses untuk fitur ini.',
            ], 403);
        }

        return $next($request);
    }
}
