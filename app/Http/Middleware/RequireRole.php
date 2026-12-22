<?php

namespace App\Http\Middleware;

use App\Models\Mongo\MongoUser;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RequireRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        /** @var MongoUser|null $user */
        $user = $request->attributes->get('auth_user');
        if (! $user) {
            return response()->json([
                'success' => false,
                'message' => 'Autentikasi diperlukan.',
            ], 401);
        }

        $allowed = [];
        foreach ($roles as $role) {
            foreach (explode(',', $role) as $item) {
                $allowed[] = strtolower(trim($item));
            }
        }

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
