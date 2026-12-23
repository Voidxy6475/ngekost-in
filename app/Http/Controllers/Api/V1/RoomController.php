<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Mongo\Room;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

/**
 * Controller untuk mengelola data katalog kamar kost (baca publik & CRUD khusus admin).
 */
class RoomController extends Controller
{
    /**
     * Menampilkan daftar kamar dengan dukungan filter status, tipe, lantai, pencarian, dan pengurutan.
     */
    public function index(Request $request): JsonResponse
    {
        $query = Room::query();

        if ($request->filled('status') && $request->input('status') !== 'all') {
            $status = match (strtolower((string) $request->input('status'))) {
                'available', 'tersedia' => 'Tersedia',
                'occupied', 'penuh' => 'Penuh',
                'maintenance' => 'Maintenance',
                default => (string) $request->input('status'),
            };
            $query->where('status', $status);
        }

        if ($request->filled('type') && $request->input('type') !== 'all') {
            $query->where('type', 'like', '%'.$request->input('type').'%');
        }

        if ($request->filled('floor') && $request->input('floor') !== 'all') {
            $query->where('floor', (string) $request->input('floor'));
        }

        if ($request->boolean('featured')) {
            $query->where('is_catalog_featured', true);
        }

        $rooms = $query->get()->map(fn (Room $room) => $room->toApiArray());

        if ($request->filled('search')) {
            $keyword = strtolower(trim((string) $request->input('search')));
            $rooms = $rooms->filter(function (array $r) use ($keyword) {
                return str_contains(strtolower($r['room_number']), $keyword)
                    || str_contains(strtolower($r['title']), $keyword)
                    || str_contains(strtolower($r['type']), $keyword)
                    || str_contains(strtolower((string) ($r['tenant'] ?? '')), $keyword)
                    || str_contains(strtolower((string) ($r['note'] ?? '')), $keyword);
            })->values();
        }

        $sort = (string) $request->input('sort', 'code');
        $rooms = match ($sort) {
            'price-asc' => $rooms->sortBy('price')->values(),
            'price-desc' => $rooms->sortByDesc('price')->values(),
            'size-desc' => $rooms->sortByDesc('size_sqm')->values(),
            default => $rooms->sortBy('room_number')->values(),
        };

        return response()->json([
            'success' => true,
            'data' => $rooms,
            'meta' => [
                'total' => $rooms->count(),
                'available' => $rooms->where('status', 'Tersedia')->count(),
                'occupied' => $rooms->where('status', 'Penuh')->count(),
                'maintenance' => $rooms->where('status', 'Maintenance')->count(),
            ],
        ]);
    }

    /**
     * Menampilkan detail satu unit kamar berdasarkan ID MongoDB atau kode nomor kamar.
     */
    public function show(string $id): JsonResponse
    {
        $room = Room::find($id) ?: Room::where('room_number', strtoupper($id))->first();
        if (! $room) {
            return response()->json([
                'success' => false,
                'message' => 'Kamar tidak ditemukan.',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => $room->toApiArray(),
        ]);
    }

    /**
     * Menambahkan unit kamar baru (khusus admin).
     */
    public function store(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'room_number' => ['nullable', 'string', 'max:20'],
            'code' => ['nullable', 'string', 'max:20'],
            'type' => ['required', 'string', 'max:100'],
            'floor' => ['nullable', 'string', 'max:50'],
            'gender_type' => ['nullable', 'in:Putra,Putri,Campur'],
            'dimension' => ['nullable', 'string', 'max:100'],
            'size' => ['nullable', 'string', 'max:100'],
            'size_sqm' => ['nullable', 'numeric'],
            'facilities' => ['nullable', 'array'],
            'price' => ['nullable', 'numeric', 'min:0'],
            'pricing' => ['nullable', 'array'],
            'status' => ['nullable', 'string'],
            'images' => ['nullable', 'array'],
            'note' => ['nullable', 'string', 'max:500'],
            'title' => ['nullable', 'string', 'max:150'],
            'category' => ['nullable', 'string', 'max:100'],
            'tenant' => ['nullable', 'string', 'max:150'],
            'is_catalog_featured' => ['nullable', 'boolean'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        $roomNumber = strtoupper(trim((string) ($request->input('room_number') ?: $request->input('code'))));
        if ($roomNumber === '') {
            return response()->json(['success' => false, 'message' => 'Nomor/kode kamar wajib diisi.'], 422);
        }

        if (Room::where('room_number', $roomNumber)->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'Kode kamar '.$roomNumber.' sudah ada.',
            ], 422);
        }

        $monthly = (int) ($request->input('pricing.monthly') ?? $request->input('price') ?? 0);
        $pricing = [
            'daily' => (int) ($request->input('pricing.daily') ?? round($monthly / 25)),
            'weekly' => (int) ($request->input('pricing.weekly') ?? round($monthly / 3.5)),
            'monthly' => $monthly,
        ];

        $status = $this->normalizeStatus((string) $request->input('status', 'Tersedia'));
        $floor = (string) $request->input('floor', 'Lantai 1');
        $type = (string) $request->input('type', 'Standard');
        $size = (string) ($request->input('size') ?: $request->input('dimension') ?: '3 x 4 m');
        $facilities = array_values(array_filter((array) $request->input('facilities', [])));
        $images = array_values(array_filter((array) $request->input('images', [])));
        if (empty($images)) {
            $images = ['https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=900&q=80'];
        }

        $room = Room::create([
            'room_number' => $roomNumber,
            'title' => (string) ($request->input('title') ?: ('Unit '.$roomNumber.' - '.$type)),
            'category' => (string) ($request->input('category') ?: ('Tipe '.$type)),
            'type' => $type,
            'gender_type' => (string) $request->input('gender_type', 'Campur'),
            'floor' => $floor,
            'floor_detail' => 'Kamar '.$roomNumber.' • '.$floor,
            'dimension' => str_starts_with($size, 'Dimensi:') ? $size : 'Dimensi: '.$size,
            'size_sqm' => (float) ($request->input('size_sqm') ?? 12),
            'facilities' => $facilities,
            'detail_facilities' => array_map(fn ($f) => ['icon' => 'check_circle', 'label' => $f], $facilities),
            'pricing' => $pricing,
            'status' => $status,
            'images' => $images,
            'location_desc' => 'Gedung Utama NgeKost-In Sentral, Cilandak Barat, Jakarta Selatan.',
            'note' => (string) $request->input('note', ''),
            'current_tenant_name' => $status === 'Penuh' ? ($request->input('tenant') ?: null) : null,
            'is_catalog_featured' => (bool) $request->input('is_catalog_featured', true),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Kamar '.$room->room_number.' berhasil ditambahkan.',
            'data' => $room->toApiArray(),
        ], 201);
    }

    /**
     * Memperbarui data unit kamar yang sudah ada (khusus admin).
     */
    public function update(Request $request, string $id): JsonResponse
    {
        $room = Room::find($id) ?: Room::where('room_number', strtoupper($id))->first();
        if (! $room) {
            return response()->json(['success' => false, 'message' => 'Kamar tidak ditemukan.'], 404);
        }

        $updates = [];
        if ($request->filled('room_number') || $request->filled('code')) {
            $nextCode = strtoupper(trim((string) ($request->input('room_number') ?: $request->input('code'))));
            if ($nextCode !== $room->room_number && Room::where('room_number', $nextCode)->exists()) {
                return response()->json(['success' => false, 'message' => 'Kode kamar '.$nextCode.' sudah digunakan.'], 422);
            }
            $updates['room_number'] = $nextCode;
        }

        foreach (['title', 'category', 'type', 'gender_type', 'floor', 'note', 'location_desc'] as $field) {
            if ($request->has($field)) {
                $updates[$field] = (string) $request->input($field);
            }
        }

        if ($request->has('size') || $request->has('dimension')) {
            $size = (string) ($request->input('size') ?: $request->input('dimension'));
            $updates['dimension'] = str_starts_with($size, 'Dimensi:') ? $size : 'Dimensi: '.$size;
        }

        if ($request->has('size_sqm')) {
            $updates['size_sqm'] = (float) $request->input('size_sqm');
        }

        if ($request->has('facilities')) {
            $facilities = array_values(array_filter((array) $request->input('facilities', [])));
            $updates['facilities'] = $facilities;
            $updates['detail_facilities'] = array_map(fn ($f) => ['icon' => 'check_circle', 'label' => $f], $facilities);
        }

        if ($request->has('images')) {
            $updates['images'] = array_values(array_filter((array) $request->input('images', [])));
        }

        if ($request->has('pricing') || $request->has('price')) {
            $existing = $room->pricing ?? ['daily' => 0, 'weekly' => 0, 'monthly' => 0];
            $monthly = (int) ($request->input('pricing.monthly') ?? $request->input('price') ?? ($existing['monthly'] ?? 0));
            $updates['pricing'] = [
                'daily' => (int) ($request->input('pricing.daily') ?? round($monthly / 25)),
                'weekly' => (int) ($request->input('pricing.weekly') ?? round($monthly / 3.5)),
                'monthly' => $monthly,
            ];
        }

        if ($request->has('status')) {
            $status = $this->normalizeStatus((string) $request->input('status'));
            $updates['status'] = $status;
            if ($status !== 'Penuh') {
                $updates['current_tenant_name'] = null;
                $updates['current_tenant_id'] = null;
            }
        }

        if ($request->has('tenant')) {
            $updates['current_tenant_name'] = $request->input('tenant') ?: null;
        }

        if ($request->has('is_catalog_featured')) {
            $updates['is_catalog_featured'] = (bool) $request->input('is_catalog_featured');
        }

        if (isset($updates['room_number']) || isset($updates['floor'])) {
            $code = $updates['room_number'] ?? $room->room_number;
            $floor = $updates['floor'] ?? $room->floor;
            $updates['floor_detail'] = 'Kamar '.$code.' • '.$floor;
        }

        $room->fill($updates);
        $room->save();

        return response()->json([
            'success' => true,
            'message' => 'Kamar '.$room->room_number.' berhasil diperbarui.',
            'data' => $room->fresh()->toApiArray(),
        ]);
    }

    /**
     * Menghapus unit kamar dari database (khusus admin).
     */
    public function destroy(string $id): JsonResponse
    {
        $room = Room::find($id) ?: Room::where('room_number', strtoupper($id))->first();
        if (! $room) {
            return response()->json(['success' => false, 'message' => 'Kamar tidak ditemukan.'], 404);
        }

        $code = $room->room_number;
        $room->delete();

        return response()->json([
            'success' => true,
            'message' => 'Kamar '.$code.' berhasil dihapus.',
        ]);
    }

    /**
     * Menormalisasi variasi input status kamar ke label standar (Tersedia, Penuh, Maintenance).
     */
    private function normalizeStatus(string $raw): string
    {
        return match (strtolower(trim($raw))) {
            'available', 'tersedia', 'kosong' => 'Tersedia',
            'occupied', 'penuh', 'terisi' => 'Penuh',
            'maintenance', 'perbaikan' => 'Maintenance',
            default => 'Tersedia',
        };
    }
}
