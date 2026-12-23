<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Mongo\SurveyRequest;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

/**
 * Controller untuk menangani pengajuan jadwal survei kamar dan daftar tunggu (waiting list).
 */
class SurveyController extends Controller
{
    /**
     * Menyimpan permintaan survei lokasi atau pendaftaran waiting list dari calon penghuni.
     */
    public function store(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'type' => ['nullable', 'in:survey,waiting_list'],
            'room_id' => ['nullable', 'string'],
            'room_title' => ['required', 'string', 'max:150'],
            'mode' => ['nullable', 'string', 'max:50'],
            'date' => ['nullable', 'string', 'max:30'],
            'time_slot' => ['nullable', 'string', 'max:80'],
            'whatsapp' => ['required', 'string', 'max:30'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        $type = (string) $request->input('type', 'survey');
        $survey = SurveyRequest::create([
            'type' => $type,
            'room_id' => $request->input('room_id'),
            'room_title' => trim((string) $request->input('room_title')),
            'mode' => (string) $request->input('mode', 'fisik'),
            'date' => (string) $request->input('date', ''),
            'time_slot' => (string) $request->input('time_slot', ''),
            'whatsapp' => trim((string) $request->input('whatsapp')),
            'notes' => (string) $request->input('notes', ''),
            'status' => 'Menunggu Konfirmasi',
        ]);

        NotificationService::sendToAdmin(
            $type === 'waiting_list' ? 'Pendaftaran Waiting List Baru' : 'Jadwal Survey Unit Baru',
            ($type === 'waiting_list' ? 'Antrean prioritas untuk ' : 'Permintaan survey untuk ').$survey->room_title.' (WA: '.$survey->whatsapp.').',
            'survey',
            ['survey_id' => (string) $survey->_id]
        );

        return response()->json([
            'success' => true,
            'message' => $type === 'waiting_list'
                ? 'Anda telah masuk daftar waiting list untuk '.$survey->room_title.'.'
                : 'Jadwal survey berhasil diajukan! Tim kami akan menghubungi '.$survey->whatsapp.'.',
            'data' => $survey->toApiArray(),
        ], 201);
    }

    /**
     * Menampilkan seluruh daftar pengajuan survei dan waiting list untuk admin.
     */
    public function adminIndex(): JsonResponse
    {
        $items = SurveyRequest::orderBy('createdAt', 'desc')->get()->map(fn (SurveyRequest $s) => $s->toApiArray());

        return response()->json([
            'success' => true,
            'data' => $items,
        ]);
    }
}
