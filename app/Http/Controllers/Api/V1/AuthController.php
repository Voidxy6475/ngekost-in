<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Mongo\MongoUser;
use App\Services\JwtService;
use App\Services\NotificationService;
use App\Services\UploadService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use InvalidArgumentException;

/**
 * Controller untuk menangani autentikasi API (registrasi, login, profil sesi, dan logout).
 */
class AuthController extends Controller
{
    public function __construct(
        private readonly JwtService $jwt,
        private readonly UploadService $uploader,
    ) {}

    /**
     * Mendaftarkan akun penghuni baru (beserta unggah foto KTP opsional) dan mengembalikan token JWT.
     */
    public function register(Request $request): JsonResponse
    {
        $rawIdCard = $request->files->get('id_card');
        if ($rawIdCard && ! $rawIdCard->isValid()) {
            $errCode = $rawIdCard->getError();
            $errMessage = match ($errCode) {
                UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE => 'Ukuran file KTP terlalu besar. Maksimal 5MB.',
                UPLOAD_ERR_PARTIAL => 'Unggahan file KTP terputus. Silakan coba lagi.',
                UPLOAD_ERR_NO_TMP_DIR => 'Folder sementara server tidak ditemukan.',
                UPLOAD_ERR_CANT_WRITE => 'Server gagal menyimpan file KTP sementara.',
                default => 'Gagal mengunggah file KTP. Pastikan format JPG/PNG/PDF dan ukuran maks. 5MB.',
            };

            return response()->json([
                'success' => false,
                'message' => $errMessage,
                'error_code' => $errCode,
            ], 422);
        }

        $validator = Validator::make($request->all(), [
            'name' => ['required', 'string', 'max:150'],
            'email' => ['required', 'email', 'max:150'],
            'phone' => ['required', 'string', 'max:30'],
            'password' => ['required', 'string', 'min:8'],
            'role' => ['nullable', 'in:tenant,admin,owner,customer'],
            'id_card' => ['nullable', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:5120'],
            'id_card_url' => ['nullable', 'string', 'max:500'],
        ], [
            'id_card.uploaded' => 'File KTP gagal diunggah. Pastikan ukuran file maksimal 5MB dan coba lagi.',
            'id_card.file' => 'File KTP tidak valid.',
            'id_card.mimes' => 'Format file KTP harus JPG, JPEG, PNG, atau PDF.',
            'id_card.max' => 'Ukuran file KTP maksimal 5MB.',
            'name.required' => 'Nama lengkap wajib diisi.',
            'email.required' => 'Email wajib diisi.',
            'email.email' => 'Format email tidak valid.',
            'phone.required' => 'Nomor WhatsApp wajib diisi.',
            'password.min' => 'Kata sandi minimal 8 karakter.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        $email = strtolower(trim((string) $request->input('email')));
        if (MongoUser::where('email', $email)->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'Email sudah terdaftar. Silakan gunakan email lain atau masuk.',
            ], 422);
        }

        $rawRole = strtolower((string) $request->input('role', 'tenant'));
        $role = match ($rawRole) {
            'admin', 'owner' => 'tenant', // Public registration always creates tenant for security
            default => 'tenant',
        };

        $idCardUrl = $request->input('id_card_url');
        if ($request->hasFile('id_card')) {
            try {
                $idCardUrl = $this->uploader->store($request->file('id_card'), 'ktp');
            } catch (InvalidArgumentException $e) {
                return response()->json(['success' => false, 'message' => $e->getMessage()], 422);
            }
        }

        $memberCode = 'KST-'.now()->format('Y').'-'.str_pad((string) (MongoUser::count() + 1), 3, '0', STR_PAD_LEFT);

        $user = MongoUser::create([
            'name' => trim((string) $request->input('name')),
            'email' => $email,
            'phone' => trim((string) $request->input('phone')),
            'password' => Hash::make((string) $request->input('password')),
            'role' => $role,
            'emergency_contact' => '',
            'emergency_name' => '',
            'emergency_relation' => 'Ibu Kandung',
            'emergency_phone' => '',
            'address_ktp' => '',
            'nik' => '',
            'id_card_url' => $idCardUrl,
            'id_card_status' => $idCardUrl ? 'Pending Review' : 'Pending Review',
            'occupation' => 'Penghuni Kost',
            'member_code' => $memberCode,
            'status' => 'Aktif',
        ]);

        NotificationService::sendToAdmin(
            'Penghuni Baru Mendaftar',
            $user->name.' ('.$user->email.') baru saja membuat akun NgeKost-In.',
            'user',
            ['user_id' => (string) $user->_id]
        );

        $token = $this->jwt->generateToken($user);

        return response()->json([
            'success' => true,
            'message' => 'Registrasi berhasil! Akun Anda telah aktif.',
            'data' => [
                'token' => $token,
                'token_type' => 'Bearer',
                'user_id' => (string) $user->_id,
                'user' => $user->toSafeArray(),
            ],
        ], 201);
    }

    /**
     * Memverifikasi kredensial email/nomor HP dan kata sandi, lalu mengembalikan token JWT.
     */
    public function login(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'email' => ['required', 'string'],
            'password' => ['required', 'string'],
            'role' => ['nullable', 'in:tenant,admin,owner,customer'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Email/nomor HP dan kata sandi wajib diisi.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $identifier = trim((string) $request->input('email'));
        $emailLower = strtolower($identifier);
        $user = MongoUser::where('email', $emailLower)->first();

        if (! $user) {
            $digits = preg_replace('/\D+/', '', $identifier) ?? '';
            if ($digits !== '') {
                $user = MongoUser::where('phone', $identifier)
                    ->orWhere('phone', 'like', '%'.substr($digits, -8).'%')
                    ->first();
            }
        }

        if (! $user || ! Hash::check((string) $request->input('password'), (string) $user->password)) {
            return response()->json([
                'success' => false,
                'message' => 'Email/nomor HP atau kata sandi tidak sesuai.',
            ], 401);
        }

        $requestedRole = strtolower((string) $request->input('role', ''));
        if ($requestedRole === 'owner' || $requestedRole === 'admin') {
            if (strtolower((string) $user->role) !== 'admin') {
                return response()->json([
                    'success' => false,
                    'message' => 'Akun ini bukan akun Pemilik / Admin Kost.',
                ], 403);
            }
        }

        $token = $this->jwt->generateToken($user);

        return response()->json([
            'success' => true,
            'message' => 'Login berhasil.',
            'data' => [
                'token' => $token,
                'token_type' => 'Bearer',
                'user' => $user->toSafeArray(),
            ],
        ]);
    }

    /**
     * Mengembalikan data pengguna yang sedang terautentikasi berdasarkan token JWT.
     */
    public function me(Request $request): JsonResponse
    {
        /** @var MongoUser $user */
        $user = $request->attributes->get('auth_user');

        return response()->json([
            'success' => true,
            'data' => $user->toSafeArray(),
        ]);
    }

    /**
     * Logout pengguna (token JWT dihapus di sisi klien).
     */
    public function logout(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => 'Logout berhasil.',
        ]);
    }
}
