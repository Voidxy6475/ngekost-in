<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Mongo\MongoUser;
use App\Models\Mongo\SystemNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Controller untuk mengelola notifikasi sistem pengguna dan admin.
 */
class NotificationController extends Controller
{
    /**
     * Mengambil daftar 30 notifikasi terbaru beserta jumlah notifikasi yang belum dibaca.
     */
    public function index(Request $request): JsonResponse
    {
        /** @var MongoUser $user */
        $user = $request->attributes->get('auth_user');

        if ($user->role === 'admin') {
            $items = SystemNotification::where('target_role', 'admin')
                ->orderBy('createdAt', 'desc')
                ->limit(30)
                ->get();
        } else {
            $items = SystemNotification::where('user_id', (string) $user->_id)
                ->orderBy('createdAt', 'desc')
                ->limit(30)
                ->get();
        }

        $data = $items->map(fn (SystemNotification $n) => $n->toApiArray());

        return response()->json([
            'success' => true,
            'data' => $data,
            'meta' => [
                'unread_count' => $data->where('is_read', false)->count(),
            ],
        ]);
    }

    /**
     * Menandai satu notifikasi tertentu sebagai sudah dibaca.
     */
    public function markRead(Request $request, string $id): JsonResponse
    {
        /** @var MongoUser $user */
        $user = $request->attributes->get('auth_user');
        $notification = SystemNotification::find($id);

        if (! $notification) {
            return response()->json(['success' => false, 'message' => 'Notifikasi tidak ditemukan.'], 404);
        }

        if ($user->role !== 'admin' && (string) $notification->user_id !== (string) $user->_id) {
            return response()->json(['success' => false, 'message' => 'Akses ditolak.'], 403);
        }

        $notification->is_read = true;
        $notification->save();

        return response()->json([
            'success' => true,
            'data' => $notification->toApiArray(),
        ]);
    }

    /**
     * Menandai seluruh notifikasi pengguna atau admin sebagai sudah dibaca.
     */
    public function markAllRead(Request $request): JsonResponse
    {
        /** @var MongoUser $user */
        $user = $request->attributes->get('auth_user');

        if ($user->role === 'admin') {
            SystemNotification::where('target_role', 'admin')->where('is_read', false)->update(['is_read' => true]);
        } else {
            SystemNotification::where('user_id', (string) $user->_id)->where('is_read', false)->update(['is_read' => true]);
        }

        return response()->json([
            'success' => true,
            'message' => 'Semua notifikasi ditandai telah dibaca.',
        ]);
    }
}
