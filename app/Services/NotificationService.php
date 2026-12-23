<?php

namespace App\Services;

use App\Models\Mongo\SystemNotification;

/**
 * Layanan helper untuk membuat notifikasi sistem bagi penghuni maupun admin.
 */
class NotificationService
{
    /**
     * Mengirim notifikasi ke pengguna (penghuni) tertentu berdasarkan user_id.
     */
    public static function sendToUser(?string $userId, string $title, string $message, string $type = 'info', array $meta = []): SystemNotification
    {
        return SystemNotification::create([
            'user_id' => $userId,
            'target_role' => 'tenant',
            'type' => $type,
            'title' => $title,
            'message' => $message,
            'is_read' => false,
            'meta' => $meta,
        ]);
    }

    /**
     * Mengirim notifikasi siaran ke seluruh akun admin/pemilik kost.
     */
    public static function sendToAdmin(string $title, string $message, string $type = 'info', array $meta = []): SystemNotification
    {
        return SystemNotification::create([
            'user_id' => null,
            'target_role' => 'admin',
            'type' => $type,
            'title' => $title,
            'message' => $message,
            'is_read' => false,
            'meta' => $meta,
        ]);
    }
}
