<?php

namespace App\Http\Middleware;

use App\Models\Mongo\MongoUser;
use App\Services\JwtService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class JwtAuthenticate
{
    public function __construct(private readonly JwtService $jwt) {}

    public function handle(Request $request, Closure $next): Response
    {
        $header = (string) $request->header('Authorization', '');
        if (! str_starts_with($header, 'Bearer ')) {
            return response()->json([
                'success' => false,
                'message' => 'Akses ditolak. Token Bearer tidak ditemukan.',
            ], 401);
        }

        $token = trim(substr($header, 7));
        $payload = $this->jwt->decodeToken($token);

        if (! $payload || empty($payload->sub)) {
            return response()->json([
                'success' => false,
                'message' => 'Token JWT tidak valid atau telah kedaluwarsa.',
            ], 401);
        }

        $user = MongoUser::find($payload->sub);
        if (! $user) {
            return response()->json([
                'success' => false,
                'message' => 'Pengguna tidak ditemukan.',
            ], 401);
        }

        $request->attributes->set('auth_user', $user);
        $request->attributes->set('jwt_payload', $payload);

        return $next($request);
    }
}
