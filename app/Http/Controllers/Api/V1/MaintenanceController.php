<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Mongo\MaintenanceReport;
use App\Models\Mongo\MongoUser;
use App\Models\Mongo\Room;
use App\Models\Mongo\Technician;
use App\Services\NotificationService;
use App\Services\UploadService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use InvalidArgumentException;

/**
 * Controller untuk mengelola laporan kerusakan fasilitas kamar dan daftar mitra teknisi.
 */
class MaintenanceController extends Controller
{
    public function __construct(private readonly UploadService $uploader) {}

    /**
     * Menampilkan daftar laporan kerusakan (penghuni melihat miliknya, admin melihat seluruh laporan).
     */
    public function index(Request $request): JsonResponse
    {
        /** @var MongoUser $user */
        $user = $request->attributes->get('auth_user');
        $query = MaintenanceReport::query();

        if ($user->role !== 'admin') {
            $query->where('user_id', (string) $user->_id);
        }

        $items = $query->orderBy('createdAt', 'desc')->get()->map(fn (MaintenanceReport $r) => $r->toApiArray());

        if ($request->filled('status') && strtolower((string) $request->input('status')) !== 'all') {
            $filter = strtolower((string) $request->input('status'));
            $items = $items->filter(function (array $r) use ($filter) {
                return strtolower($r['status']) === $filter || strtolower($r['admin_status']) === $filter;
            })->values();
        }

        if ($request->filled('search')) {
            $kw = strtolower(trim((string) $request->input('search')));
            $items = $items->filter(function (array $r) use ($kw) {
                return str_contains(strtolower($r['ticket_code']), $kw)
                    || str_contains(strtolower($r['title']), $kw)
                    || str_contains(strtolower($r['description']), $kw)
                    || str_contains(strtolower($r['reporter_name']), $kw)
                    || str_contains(strtolower($r['location_label']), $kw);
            })->values();
        }

        return response()->json([
            'success' => true,
            'data' => $items,
            'meta' => [
                'total' => $items->count(),
                'submitted' => $items->where('status', 'Terkirim')->count(),
                'in_progress' => $items->where('status', 'Sedang Dikerjakan')->count(),
                'completed' => $items->where('status', 'Selesai')->count(),
                'unassigned' => $items->filter(fn ($r) => empty($r['technician']))->count(),
            ],
        ]);
    }

    /**
     * Menyimpan laporan kerusakan baru dari penghuni beserta foto bukti opsional.
     */
    public function store(Request $request): JsonResponse
    {
        /** @var MongoUser $user */
        $user = $request->attributes->get('auth_user');

        $validator = Validator::make($request->all(), [
            'description' => ['required', 'string', 'max:2000'],
            'title' => ['nullable', 'string', 'max:150'],
            'category' => ['nullable', 'string', 'max:60'],
            'urgency' => ['nullable', 'in:rendah,sedang,mendesak'],
            'visit_schedule' => ['nullable', 'string', 'max:60'],
            'room_id' => ['nullable', 'string'],
            'location_label' => ['nullable', 'string', 'max:150'],
            'photo' => ['nullable', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:5120'],
            'photos' => ['nullable', 'array'],
            'photos.*' => ['file', 'mimes:jpg,jpeg,png,pdf', 'max:5120'],
            'photo_url' => ['nullable', 'string', 'max:500'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        $photoUrls = [];
        try {
            if ($request->hasFile('photo')) {
                $photoUrls[] = $this->uploader->store($request->file('photo'), 'maintenance');
            }
            if ($request->hasFile('photos')) {
                foreach ((array) $request->file('photos') as $file) {
                    $photoUrls[] = $this->uploader->store($file, 'maintenance');
                }
            }
        } catch (InvalidArgumentException $e) {
            return response()->json(['success' => false, 'message' => $e->getMessage()], 422);
        }

        if (empty($photoUrls) && $request->filled('photo_url')) {
            $photoUrls[] = trim((string) $request->input('photo_url'));
        }

        $room = null;
        if ($request->filled('room_id')) {
            $room = Room::find($request->input('room_id'))
                ?: Room::where('room_number', strtoupper((string) $request->input('room_id')))->first();
        }
        if (! $room && $user->room_code) {
            $room = Room::where('room_number', $user->room_code)->first();
        }

        if (! $room && $user->role !== 'admin') {
            return response()->json([
                'success' => false,
                'message' => 'Anda belum menyewa kamar. Silakan pilih dan pesan kamar terlebih dahulu sebelum mengirim laporan.',
            ], 422);
        }

        $categoryLabels = [
            'ac' => 'Keluhan AC / Pendingin',
            'sanitasi' => 'Kerusakan Sanitasi & Kran',
            'listrik' => 'Masalah Kelistrikan & Lampu',
            'pintu' => 'Kendala Pintu & Smart Lock',
            'wifi' => 'Gangguan Internet / WiFi',
            'mebel' => 'Perbaikan Mebel / Kasur',
        ];
        $category = strtolower((string) $request->input('category', 'ac'));
        $title = (string) ($request->input('title') ?: ($categoryLabels[$category] ?? 'Laporan Kerusakan Fasilitas'));
        $ticketCode = '#TK-'.(884 + MaintenanceReport::count());

        $report = MaintenanceReport::create([
            'ticket_code' => $ticketCode,
            'user_id' => (string) $user->_id,
            'reporter_name' => (string) $user->name,
            'reporter_phone' => (string) $user->phone,
            'room_id' => $room ? (string) $room->_id : null,
            'room_code' => $room?->room_number ?? ($user->room_code ?? ''),
            'location_label' => (string) ($request->input('location_label') ?: ($room ? ('Unit '.$room->room_number.' ('.$room->floor.')') : 'Area Umum Kost')),
            'is_inventory' => false,
            'category' => $category,
            'urgency' => (string) $request->input('urgency', 'sedang'),
            'visit_schedule' => (string) $request->input('visit_schedule', 'pagi'),
            'title' => $title,
            'description' => trim((string) $request->input('description')),
            'photo_url' => $photoUrls[0] ?? null,
            'photo_urls' => $photoUrls,
            'status' => 'Terkirim',
            'admin_status' => 'Belum Ditugaskan',
            'technician_id' => null,
            'technician_snapshot' => null,
            'technician_notes' => '',
            'cost' => 0,
        ]);

        NotificationService::sendToAdmin(
            'Laporan Kerusakan Baru ('.$ticketCode.')',
            $user->name.' melaporkan "'.$title.'" di '.$report->location_label.'.',
            'maintenance',
            ['maintenance_id' => (string) $report->_id, 'ticket_code' => $ticketCode]
        );

        return response()->json([
            'success' => true,
            'message' => 'Laporan kerusakan '.$ticketCode.' berhasil dikirim.',
            'data' => $report->toApiArray(),
        ], 201);
    }

    /**
     * Memperbarui status pengerjaan, penugasan teknisi, catatan, dan biaya perbaikan (khusus admin).
     */
    public function adminUpdate(Request $request, string $id): JsonResponse
    {
        $report = MaintenanceReport::find($id)
            ?: MaintenanceReport::where('ticket_code', $id)->first();

        if (! $report) {
            return response()->json(['success' => false, 'message' => 'Laporan perbaikan tidak ditemukan.'], 404);
        }

        if ($request->has('technician_id')) {
            $techId = $request->input('technician_id');
            if ($techId) {
                $tech = Technician::find($techId);
                if ($tech) {
                    $report->technician_id = (string) $tech->_id;
                    $report->technician_snapshot = $tech->toApiArray();
                    if (! $request->has('status') && ! $request->has('admin_status')) {
                        $report->admin_status = 'Ditugaskan';
                        $report->status = 'Sedang Dikerjakan';
                    }
                }
            } else {
                $report->technician_id = null;
                $report->technician_snapshot = null;
            }
        }

        if ($request->has('admin_status')) {
            $adminStatus = (string) $request->input('admin_status');
            $report->admin_status = $adminStatus;
            $report->status = match ($adminStatus) {
                'Selesai' => 'Selesai',
                'Dalam Pengerjaan', 'Ditugaskan' => 'Sedang Dikerjakan',
                default => 'Terkirim',
            };
        } elseif ($request->has('status')) {
            $status = (string) $request->input('status');
            $report->status = $status;
            $report->admin_status = match ($status) {
                'Selesai' => 'Selesai',
                'Sedang Dikerjakan' => 'Dalam Pengerjaan',
                default => $report->technician_id ? 'Ditugaskan' : 'Baru Masuk',
            };
        }

        if ($request->has('technician_notes')) {
            $report->technician_notes = (string) $request->input('technician_notes');
        }

        if ($request->has('cost')) {
            $report->cost = max(0, (int) $request->input('cost'));
        }

        if ($report->status === 'Selesai' && ! $report->resolved_at) {
            $report->resolved_at = now();
        }

        $report->save();

        if ($report->user_id) {
            NotificationService::sendToUser(
                (string) $report->user_id,
                'Update Laporan '.$report->ticket_code,
                'Status laporan "'.$report->title.'" diperbarui menjadi: '.$report->admin_status.'.',
                'maintenance',
                ['maintenance_id' => (string) $report->_id]
            );
        }

        return response()->json([
            'success' => true,
            'message' => 'Laporan '.$report->ticket_code.' berhasil diperbarui.',
            'data' => $report->fresh()->toApiArray(),
        ]);
    }

    /**
     * Menampilkan daftar seluruh mitra teknisi yang tersimpan.
     */
    public function technicians(): JsonResponse
    {
        $items = Technician::orderBy('createdAt', 'desc')->get()->map(fn (Technician $t) => $t->toApiArray());

        return response()->json([
            'success' => true,
            'data' => $items,
        ]);
    }

    /**
     * Menambahkan data kontak mitra teknisi baru (khusus admin).
     */
    public function storeTechnician(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'name' => ['required', 'string', 'max:150'],
            'specialty' => ['required', 'string', 'max:150'],
            'phone' => ['nullable', 'string', 'max:40'],
            'phone_display' => ['nullable', 'string', 'max:40'],
            'partnership' => ['nullable', 'string', 'max:150'],
            'location' => ['nullable', 'string', 'max:120'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first(),
            ], 422);
        }

        $name = trim((string) $request->input('name'));
        $phone = trim((string) ($request->input('phone_display') ?: $request->input('phone') ?: ''));
        $digits = preg_replace('/\D+/', '', $phone) ?? '';
        if (str_starts_with($digits, '0')) {
            $digits = '62'.substr($digits, 1);
        } elseif ($digits !== '' && ! str_starts_with($digits, '62')) {
            $digits = '62'.$digits;
        }

        $parts = preg_split('/\s+/', $name) ?: ['T'];
        $initials = strtoupper(substr($parts[0] ?? 'T', 0, 1).substr($parts[1] ?? '', 0, 1));
        $shortName = count($parts) >= 2 ? $parts[0].' '.$parts[1] : $name;

        $tech = Technician::create([
            'name' => $name,
            'short_name' => $shortName,
            'initials' => $initials,
            'specialty' => trim((string) $request->input('specialty')),
            'short_specialty' => trim((string) $request->input('specialty')),
            'partnership' => (string) $request->input('partnership', 'Teknisi Perorangan / Mitra Langganan'),
            'phone_display' => $phone,
            'wa_number' => $digits,
            'location' => (string) $request->input('location', 'Jakarta Selatan'),
            'avatar_class' => 'bg-primary-fixed text-on-primary-fixed',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Kontak teknisi '.$tech->name.' berhasil disimpan.',
            'data' => $tech->toApiArray(),
        ], 201);
    }
}
