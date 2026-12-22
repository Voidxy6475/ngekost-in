<?php

namespace App\Services;

use App\Models\Mongo\SystemNotification;

class NotificationService
{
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
