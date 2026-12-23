<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Mongo\MongoUser;
use App\Models\Mongo\Room;
use App\Models\Mongo\Transaction;
use App\Services\NotificationService;
use App\Services\UploadService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use InvalidArgumentException;

/**
 * Controller untuk mengelola profil penghuni, unggah KTP, serta manajemen penghuni oleh admin.
 */
class UserController extends Controller
{
    public function __construct(private readonly UploadService $uploader) {}

    /**
     * Mengambil data profil pengguna beserta informasi kamar aktif dan masa sewa.
     */
    public function profile(Request $request): JsonResponse
    {
        /** @var MongoUser $user */
        $user = $request->attributes->get('auth_user');
        $room = null;

        if ($user->room_id) {
            $room = Room::find($user->room_id);
        } elseif ($user->room_code) {
            $room = Room::where('room_number', $user->room_code)->first();
        }

        $latestPaid = Transaction::where('user_id', (string) $user->_id)
            ->where('status', 'Lunas')
            ->orderBy('createdAt', 'desc')
            ->first();

        return response()->json([
            'success' => true,
            'data' => [
                'user' => $user->toSafeArray(),
                'room' => $room?->toApiArray(),
                'active_lease' => [
                    'contract_number' => $user->contract_number ?: ($latestPaid?->invoice_number ? 'KTR/'.$latestPaid->invoice_number : null),
                    'room_code' => $room?->room_number ?? $user->room_code,
                    'room_type' => $room?->type,
                    'floor' => $room?->floor,
                    'start_date' => $user->lease_start_date?->toISOString() ?? $latestPaid?->start_date?->toISOString(),
                    'end_date' => $user->lease_end_date?->toISOString() ?? $latestPaid?->end_date?->toISOString(),
                ],
            ],
        ]);
    }

    /**
     * Memperbarui data profil penghuni dan menangani unggah ulang foto KTP.
     */
    public function updateProfile(Request $request): JsonResponse
    {
        /** @var MongoUser $user */
        $user = $request->attributes->get('auth_user');

        $validator = Validator::make($request->all(), [
            'name' => ['nullable', 'string', 'max:150'],
            'email' => ['nullable', 'email', 'max:150'],
            'phone' => ['nullable', 'string', 'max:30'],
            'whatsapp_local' => ['nullable', 'string', 'max:30'],
            'address_ktp' => ['nullable', 'string', 'max:500'],
            'nik' => ['nullable', 'string', 'max:30'],
            'occupation' => ['nullable', 'string', 'max:150'],
            'emergency_contact' => ['nullable', 'string', 'max:100'],
            'emergency_name' => ['nullable', 'string', 'max:150'],
            'emergency_relation' => ['nullable', 'string', 'max:80'],
            'emergency_phone' => ['nullable', 'string', 'max:40'],
            'id_card_url' => ['nullable', 'string', 'max:500'],
            'id_card' => ['nullable', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:5120'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        if ($request->filled('email')) {
            $nextEmail = strtolower(trim((string) $request->input('email')));
            if ($nextEmail !== strtolower((string) $user->email) && MongoUser::where('email', $nextEmail)->exists()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Email tersebut sudah dipakai akun lain.',
                ], 422);
            }
            $user->email = $nextEmail;
        }

        foreach (['name', 'address_ktp', 'nik', 'occupation', 'emergency_name', 'emergency_relation', 'emergency_phone', 'emergency_contact'] as $field) {
            if ($request->has($field)) {
                $user->{$field} = trim((string) $request->input($field));
            }
        }

        if ($request->filled('whatsapp_local')) {
            $local = ltrim(trim((string) $request->input('whatsapp_local')), '0+ ');
            $user->phone = '+62 '.$local;
        } elseif ($request->has('phone')) {
            $user->phone = trim((string) $request->input('phone'));
        }

        if ($request->filled('emergency_phone') && ! $request->filled('emergency_contact')) {
            $user->emergency_contact = trim((string) $request->input('emergency_phone'));
        }

        if ($request->hasFile('id_card')) {
            try {
                $url = $this->uploader->store($request->file('id_card'), 'ktp');
                $user->id_card_url = $url;
                $user->id_card_status = 'Pending Review';

                NotificationService::sendToAdmin(
                    'Dokumen KTP Baru Diunggah',
                    $user->name.' mengunggah dokumen KTP untuk diverifikasi.',
                    'ktp',
                    ['user_id' => (string) $user->_id]
                );
            } catch (InvalidArgumentException $e) {
                return response()->json(['success' => false, 'message' => $e->getMessage()], 422);
            }
        } elseif ($request->filled('id_card_url')) {
            $user->id_card_url = trim((string) $request->input('id_card_url'));
            $user->id_card_status = 'Pending Review';
        }

        $user->save();

        return response()->json([
            'success' => true,
            'message' => 'Profil berhasil diperbarui.',
            'data' => $user->fresh()->toSafeArray(),
        ]);
    }

    /**
     * Menampilkan daftar seluruh penghuni untuk panel admin lengkap dengan status KTP dan sisa masa sewa.
     */
    public function adminIndex(Request $request): JsonResponse
    {
        $query = MongoUser::where('role', 'tenant');
        $users = $query->orderBy('createdAt', 'desc')->get();
        $roomsByCode = Room::all()->keyBy('room_number');

        $list = $users->map(function (MongoUser $u) use ($roomsByCode) {
            $data = $u->toSafeArray();
            $room = $u->room_code ? ($roomsByCode[$u->room_code] ?? null) : null;
            $remainingDays = null;
            if ($u->lease_end_date) {
                $remainingDays = (int) now()->diffInDays($u->lease_end_date, false);
            }
            $data['unit'] = $u->room_code ? 'Unit '.$u->room_code : 'Belum ada unit';
            $data['unit_type'] = $room ? 'Tipe '.$room->type.' ('.$room->floor.')' : '-';
            $data['start_date'] = $u->lease_start_date ? $u->lease_start_date->translatedFormat('d M Y') : '-';
            $data['end_date'] = $u->lease_end_date ? 's/d '.$u->lease_end_date->translatedFormat('d M Y') : '-';
            $data['remaining_days_num'] = $remainingDays;
            $data['remaining_days'] = $remainingDays !== null ? max(0, $remainingDays).' Hari' : '-';
            $data['ktp_status'] = $u->id_card_status ?? 'Pending Review';

            $parts = preg_split('/\s+/', trim((string) $u->name)) ?: ['P'];
            $data['initials'] = strtoupper(substr($parts[0] ?? 'P', 0, 1).substr($parts[1] ?? '', 0, 1));

            return $data;
        });

        if ($request->filled('ktp_status') && $request->input('ktp_status') !== 'all') {
            $list = $list->where('ktp_status', (string) $request->input('ktp_status'))->values();
        }

        if ($request->filled('search')) {
            $kw = strtolower(trim((string) $request->input('search')));
            $list = $list->filter(function (array $t) use ($kw) {
                return str_contains(strtolower($t['name']), $kw)
                    || str_contains(strtolower($t['email']), $kw)
                    || str_contains(strtolower($t['unit']), $kw)
                    || str_contains(strtolower($t['phone']), $kw);
            })->values();
        }

        $total = $users->count();
        $verified = $users->where('id_card_status', 'Verified')->count();

        return response()->json([
            'success' => true,
            'data' => $list,
            'meta' => [
                'total' => $total,
                'active' => $users->where('status', 'Aktif')->count(),
                'verified_ktp' => $verified,
                'pending_ktp' => $total - $verified,
                'verification_percent' => $total > 0 ? round(($verified / $total) * 100) : 100,
            ],
        ]);
    }

    /**
     * Memverifikasi atau mengubah status dokumen KTP penghuni (khusus admin).
     */
    public function verifyKtp(Request $request, string $id): JsonResponse
    {
        $user = MongoUser::find($id);
        if (! $user) {
            return response()->json(['success' => false, 'message' => 'Penghuni tidak ditemukan.'], 404);
        }

        $status = (string) $request->input('status', 'Verified');
        if (! in_array($status, ['Verified', 'Pending Review', 'Rejected'], true)) {
            $status = 'Verified';
        }

        $user->id_card_status = $status;
        $user->save();

        NotificationService::sendToUser(
            (string) $user->_id,
            $status === 'Verified' ? 'Identitas KTP Terverifikasi' : 'Status KTP Diperbarui',
            $status === 'Verified'
                ? 'Dokumen KTP Anda telah diverifikasi oleh admin NgeKost-In.'
                : 'Status verifikasi KTP Anda saat ini: '.$status,
            'ktp'
        );

        return response()->json([
            'success' => true,
            'message' => 'Status KTP '.$user->name.' diperbarui menjadi '.$status.'.',
            'data' => $user->fresh()->toSafeArray(),
        ]);
    }
}
