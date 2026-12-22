<?php

namespace App\Models\Mongo;

use MongoDB\Laravel\Eloquent\Model;

class SurveyRequest extends Model
{
    protected $connection = 'mongodb';
    protected $collection = 'surveys';

    public const CREATED_AT = 'createdAt';
    public const UPDATED_AT = 'updatedAt';

    protected $fillable = [
        'type', // 'survey' | 'waiting_list'
        'room_id',
        'room_title',
        'user_id',
        'mode',
        'date',
        'time_slot',
        'whatsapp',
        'notes',
        'status',
    ];

    public function toApiArray(): array
    {
        return [
            'id' => (string) $this->_id,
            'type' => $this->type ?? 'survey',
            'room_id' => $this->room_id ? (string) $this->room_id : null,
            'room_title' => $this->room_title ?? '',
            'mode' => $this->mode ?? 'fisik',
            'date' => $this->date ?? '',
            'time_slot' => $this->time_slot ?? '',
            'whatsapp' => $this->whatsapp ?? '',
            'notes' => $this->notes ?? '',
            'status' => $this->status ?? 'Menunggu Konfirmasi',
            'createdAt' => $this->createdAt?->toISOString(),
        ];
    }
}
