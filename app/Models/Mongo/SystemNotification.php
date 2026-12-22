<?php

namespace App\Models\Mongo;

use MongoDB\Laravel\Eloquent\Model;

class SystemNotification extends Model
{
    protected $connection = 'mongodb';
    protected $collection = 'notifications';

    public const CREATED_AT = 'createdAt';
    public const UPDATED_AT = 'updatedAt';

    protected $fillable = [
        'user_id',
        'target_role',
        'type',
        'title',
        'message',
        'is_read',
        'meta',
    ];

    protected function casts(): array
    {
        return [
            'is_read' => 'boolean',
            'createdAt' => 'datetime',
            'updatedAt' => 'datetime',
        ];
    }

    public function toApiArray(): array
    {
        return [
            'id' => (string) $this->_id,
            '_id' => (string) $this->_id,
            'user_id' => $this->user_id ? (string) $this->user_id : null,
            'target_role' => $this->target_role ?? 'tenant',
            'type' => $this->type ?? 'info',
            'title' => $this->title ?? '',
            'message' => $this->message ?? '',
            'is_read' => (bool) ($this->is_read ?? false),
            'meta' => $this->meta ?? [],
            'createdAt' => $this->createdAt?->toISOString(),
        ];
    }
}
