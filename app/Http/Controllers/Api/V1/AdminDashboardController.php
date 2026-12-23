<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Mongo\MaintenanceReport;
use App\Models\Mongo\MongoUser;
use App\Models\Mongo\Room;
use App\Models\Mongo\Transaction;
use Dompdf\Dompdf;
use Dompdf\Options;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Controller untuk statistik dashboard admin, rekap keuangan, grafik pendapatan, dan ekspor PDF/Excel.
 */
class AdminDashboardController extends Controller
{
    /**
     * Mengambil metrik ringkasan dashboard admin dan denah status kamar per lantai.
     */
    public function dashboard(): JsonResponse
    {
        $rooms = Room::all();
        $transactions = Transaction::all();
        $reports = MaintenanceReport::all();
        $tenants = MongoUser::where('role', 'tenant')->get();

        $totalRooms = $rooms->count();
        $occupiedRooms = $rooms->where('status', 'Penuh')->count();
        $availableRooms = $rooms->where('status', 'Tersedia')->count();
        $maintenanceRooms = $rooms->where('status', 'Maintenance')->count();
        $occupancyRate = $totalRooms > 0 ? round(($occupiedRooms / $totalRooms) * 100, 1) : 0;

        $totalRevenue = (int) $transactions->where('status', 'Lunas')->sum('amount');
        $pendingVerification = $transactions->where('status', 'Menunggu Verifikasi')->count();
        $activeReports = $reports->whereIn('status', ['Terkirim', 'Sedang Dikerjakan'])->count();
        $totalMaintenanceCost = (int) $reports->sum('cost');

        // Group rooms into floor plans matching HalamanDashboardAdmin UI
        $floorOrder = ['Lantai 3', 'Lantai 2', 'Lantai 1'];
        $grouped = $rooms->groupBy('floor');
        $floorPlans = [];

        foreach ($floorOrder as $floorName) {
            $floorRooms = ($grouped[$floorName] ?? collect())->sortBy('room_number')->values();
            if ($floorRooms->isEmpty()) {
                continue;
            }
            $sampleType = $floorRooms->first()->type ?? 'Campuran';
            $floorPlans[] = [
                'floorBadge' => strtoupper($floorName),
                'subtitle' => 'Tipe '.$sampleType,
                'rooms' => $floorRooms->map(function (Room $r) {
                    $status = match ($r->status) {
                        'Penuh' => 'occupied',
                        'Maintenance' => 'maintenance',
                        default => 'available',
                    };

                    return [
                        'id' => (string) $r->_id,
                        'code' => $r->room_number,
                        'status' => $status,
                        'tenant' => $r->current_tenant_name ?: null,
                        'price' => 'Rp '.number_format($r->monthlyPrice(), 0, ',', '.').'/bln',
                        'note' => $r->note ?: 'Dalam perbaikan fasilitas',
                    ];
                })->values(),
            ];
        }

        // Any extra floors not in the 3 standard floors
        foreach ($grouped as $floorName => $floorRooms) {
            if (in_array($floorName, $floorOrder, true)) {
                continue;
            }
            $floorPlans[] = [
                'floorBadge' => strtoupper((string) $floorName),
                'subtitle' => 'Unit Tambahan',
                'rooms' => $floorRooms->sortBy('room_number')->values()->map(fn (Room $r) => [
                    'id' => (string) $r->_id,
                    'code' => $r->room_number,
                    'status' => match ($r->status) {
                        'Penuh' => 'occupied',
                        'Maintenance' => 'maintenance',
                        default => 'available',
                    },
                    'tenant' => $r->current_tenant_name ?: null,
                    'price' => 'Rp '.number_format($r->monthlyPrice(), 0, ',', '.').'/bln',
                    'note' => $r->note ?: '',
                ])->values(),
            ];
        }

        return response()->json([
            'success' => true,
            'data' => [
                'metrics' => [
                    'total_rooms' => $totalRooms,
                    'occupied_rooms' => $occupiedRooms,
                    'available_rooms' => $availableRooms,
                    'maintenance_rooms' => $maintenanceRooms,
                    'occupancy_rate' => $occupancyRate,
                    'total_tenants' => $tenants->count(),
                    'total_revenue' => $totalRevenue,
                    'pending_verification' => $pendingVerification,
                    'active_reports' => $activeReports,
                    'total_maintenance_cost' => $totalMaintenanceCost,
                ],
                'floor_plans' => $floorPlans,
            ],
        ]);
    }

    /**
     * Menghitung rekap keuangan (pemasukan, tunggakan, biaya perbaikan) dan data grafik berdasarkan rentang waktu.
     */
    public function financeRecap(Request $request): JsonResponse
    {
        $query = Transaction::query();
        $allTransactions = $query->orderBy('createdAt', 'desc')->get();

        // Filter period for summary KPI (Total Pendapatan, Tertunggak, Transaksi)
        $period = strtolower((string) $request->input('period', '6m'));
        $periodStart = match ($period) {
            'month', 'bulan_ini' => now()->startOfMonth(),
            '3m', '3_bulan' => now()->subMonths(2)->startOfMonth(),
            'year', 'tahun_ini', '1y' => now()->startOfYear(),
            default => now()->subMonths(5)->startOfMonth(), // 6m
        };

        $transactions = $allTransactions;
        if ($request->filled('start_date')) {
            $start = strtotime((string) $request->input('start_date'));
            if ($start) {
                $transactions = $transactions->filter(fn (Transaction $t) => ($t->paid_at ?? $t->createdAt)?->getTimestamp() >= $start)->values();
            }
        } elseif ($request->filled('period')) {
            $startTs = $periodStart->getTimestamp();
            $transactions = $transactions->filter(fn (Transaction $t) => ($t->paid_at ?? $t->createdAt)?->getTimestamp() >= $startTs)->values();
        }

        if ($request->filled('end_date')) {
            $end = strtotime((string) $request->input('end_date').' 23:59:59');
            if ($end) {
                $transactions = $transactions->filter(fn (Transaction $t) => ($t->paid_at ?? $t->createdAt)?->getTimestamp() <= $end)->values();
            }
        }

        $paid = $transactions->where('status', 'Lunas');
        $overdue = $transactions->whereIn('status', ['Belum Bayar', 'Menunggu Verifikasi']);
        $totalIncome = (int) $paid->sum('amount');
        $totalPending = (int) $overdue->sum('amount');
        $totalExpenses = (int) MaintenanceReport::sum('cost');

        // Build chart buckets dynamically based on chart_range
        $chartRange = strtolower((string) $request->input('chart_range', '6m'));
        $allPaid = $allTransactions->where('status', 'Lunas');
        $buckets = [];

        if ($chartRange === 'month' || $chartRange === 'bulan_ini') {
            // 4 weeks in the current month
            $monthStart = now()->startOfMonth();
            $daysInMonth = now()->daysInMonth;
            $weekRanges = [
                [1, 7, 'Mgg 1'],
                [8, 14, 'Mgg 2'],
                [15, 21, 'Mgg 3'],
                [22, $daysInMonth, 'Mgg 4'],
            ];
            $currentDay = (int) now()->format('j');
            foreach ($weekRanges as [$dStart, $dEnd, $label]) {
                $buckets[] = [
                    'key' => $dStart.'-'.$dEnd,
                    'month' => $label,
                    'amount' => 0,
                    'isActive' => $currentDay >= $dStart && $currentDay <= $dEnd,
                    'start_ts' => $monthStart->copy()->day($dStart)->startOfDay()->getTimestamp(),
                    'end_ts' => $monthStart->copy()->day($dEnd)->endOfDay()->getTimestamp(),
                ];
            }

            foreach ($allPaid as $t) {
                $dt = $t->paid_at ?? $t->createdAt;
                if (! $dt) {
                    continue;
                }
                $ts = $dt->getTimestamp();
                foreach ($buckets as &$b) {
                    if ($ts >= $b['start_ts'] && $ts <= $b['end_ts']) {
                        $b['amount'] += (int) $t->amount;
                        break;
                    }
                }
                unset($b);
            }
        } else {
            $monthCount = match ($chartRange) {
                '3m', '3_bulan' => 3,
                'year', '1y', '1_tahun' => 12,
                default => 6,
            };

            $bucketMap = [];
            for ($i = $monthCount - 1; $i >= 0; $i--) {
                $dt = now()->subMonths($i);
                $key = $dt->format('Y-m');
                $bucketMap[$key] = [
                    'key' => $key,
                    'month' => $i === 0 ? $dt->translatedFormat('M').' (Kini)' : $dt->translatedFormat('M'),
                    'amount' => 0,
                    'isActive' => $i === 0,
                ];
            }

            foreach ($allPaid as $t) {
                $dt = $t->paid_at ?? $t->createdAt;
                if (! $dt) {
                    continue;
                }
                $key = $dt->format('Y-m');
                if (isset($bucketMap[$key])) {
                    $bucketMap[$key]['amount'] += (int) $t->amount;
                }
            }

            $buckets = array_values($bucketMap);
        }

        $rawMax = max(0, ...array_column($buckets, 'amount'));
        $chartMax = $this->niceChartMax($rawMax);

        $chartData = [];
        foreach ($buckets as $b) {
            $amount = (int) $b['amount'];
            $percent = $chartMax > 0 && $amount > 0
                ? max(4, (int) round(($amount / $chartMax) * 100))
                : 0;
            $chartData[] = [
                'month' => $b['month'],
                'amount' => $amount,
                'value' => $this->formatShortRupiah($amount),
                'full_value' => 'Rp '.number_format($amount, 0, ',', '.'),
                'percent' => $percent,
                'isActive' => (bool) $b['isActive'],
            ];
        }

        $yTicks = [
            ['label' => $this->formatShortRupiah($chartMax), 'value' => $chartMax],
            ['label' => $this->formatShortRupiah((int) round($chartMax * 0.75)), 'value' => (int) round($chartMax * 0.75)],
            ['label' => $this->formatShortRupiah((int) round($chartMax * 0.5)), 'value' => (int) round($chartMax * 0.5)],
            ['label' => $this->formatShortRupiah((int) round($chartMax * 0.25)), 'value' => (int) round($chartMax * 0.25)],
            ['label' => 'Rp 0', 'value' => 0],
        ];

        return response()->json([
            'success' => true,
            'data' => [
                'summary' => [
                    'total_income' => $totalIncome,
                    'total_pending' => $totalPending,
                    'total_expenses' => $totalExpenses,
                    'net_balance' => $totalIncome - $totalExpenses,
                    'paid_count' => $paid->count(),
                    'pending_count' => $overdue->count(),
                    'manual_pending_count' => $transactions->where('payment_method', 'manual')->where('status', 'Menunggu Verifikasi')->count(),
                    'total_count' => $transactions->count(),
                ],
                'chart_data' => $chartData,
                'chart_ticks' => $yTicks,
                'chart_max' => $chartMax,
                'transactions' => $transactions->map(fn (Transaction $t) => $t->toApiArray())->values(),
            ],
        ]);
    }

    /**
     * Memformat nominal Rupiah ke bentuk singkat (rb, jt, M) untuk label grafik.
     */
    private function formatShortRupiah(int $amount): string
    {
        if ($amount >= 1_000_000_000) {
            $val = $amount / 1_000_000_000;

            return 'Rp '.rtrim(rtrim(number_format($val, 1, ',', '.'), '0'), ',').'M';
        }
        if ($amount >= 1_000_000) {
            $val = $amount / 1_000_000;

            return 'Rp '.rtrim(rtrim(number_format($val, 1, ',', '.'), '0'), ',').'jt';
        }
        if ($amount >= 1_000) {
            $val = $amount / 1_000;

            return 'Rp '.number_format($val, 0, ',', '.').'rb';
        }

        return 'Rp 0';
    }

    /**
     * Menghitung batas atas sumbu Y grafik agar angka terlihat rapi.
     */
    private function niceChartMax(int $maxAmount): int
    {
        if ($maxAmount <= 0) {
            return 1_000_000;
        }
        $magnitude = (int) pow(10, floor(log10($maxAmount)));
        $normalized = $maxAmount / $magnitude;
        $nice = match (true) {
            $normalized <= 1 => 1,
            $normalized <= 2 => 2,
            $normalized <= 2.5 => 2.5,
            $normalized <= 5 => 5,
            default => 10,
        };

        return (int) ceil($nice * $magnitude);
    }

    /**
     * Mengekspor laporan rekap keuangan ke dalam format PDF (Dompdf) atau Excel (PhpSpreadsheet).
     */
    public function exportFinance(Request $request): Response
    {
        $format = strtolower((string) $request->input('format', 'xlsx'));
        $transactions = Transaction::orderBy('createdAt', 'desc')->get();
        $paidTotal = (int) $transactions->where('status', 'Lunas')->sum('amount');
        $expenses = (int) MaintenanceReport::sum('cost');

        if ($format === 'pdf') {
            $rowsHtml = '';
            foreach ($transactions as $t) {
                $dt = ($t->paid_at ?? $t->createdAt)?->translatedFormat('d M Y H:i') ?? '-';
                $rowsHtml .= '<tr>'
                    .'<td>'.htmlspecialchars((string) $t->invoice_number).'</td>'
                    .'<td>'.htmlspecialchars($dt).'</td>'
                    .'<td>'.htmlspecialchars((string) $t->user_name).'</td>'
                    .'<td>'.htmlspecialchars((string) $t->room_code).'</td>'
                    .'<td>'.htmlspecialchars((string) $t->payment_channel).'</td>'
                    .'<td>'.htmlspecialchars((string) $t->status).'</td>'
                    .'<td style="text-align:right">Rp '.number_format((int) $t->amount, 0, ',', '.').'</td>'
                    .'</tr>';
            }

            $html = '<html><head><meta charset="utf-8"><style>'
                .'body{font-family:DejaVu Sans,sans-serif;font-size:11px;color:#1b1b18;}'
                .'h1{color:#00685f;margin-bottom:4px;font-size:18px;}'
                .'.sub{color:#555;margin-bottom:16px;}'
                .'.summary{margin-bottom:14px;padding:10px;background:#f0f7f6;border:1px solid #cce3e0;}'
                .'table{width:100%;border-collapse:collapse;margin-top:8px;}'
                .'th{background:#00685f;color:#fff;padding:7px;text-align:left;font-size:10px;}'
                .'td{border-bottom:1px solid #ddd;padding:6px;font-size:10px;}'
                .'</style></head><body>'
                .'<h1>Laporan Rekap Keuangan — NgeKost-In</h1>'
                .'<div class="sub">Dicetak pada: '.now()->setTimezone('Asia/Jakarta')->translatedFormat('d F Y H:i').' WIB</div>'
                .'<div class="summary">'
                .'<strong>Total Pemasukan (Lunas):</strong> Rp '.number_format($paidTotal, 0, ',', '.')
                .' &nbsp;|&nbsp; <strong>Biaya Perbaikan:</strong> Rp '.number_format($expenses, 0, ',', '.')
                .' &nbsp;|&nbsp; <strong>Saldo Bersih:</strong> Rp '.number_format($paidTotal - $expenses, 0, ',', '.')
                .'</div>'
                .'<table><thead><tr>'
                .'<th>Invoice</th><th>Tanggal</th><th>Penghuni</th><th>Unit</th><th>Metode</th><th>Status</th><th style="text-align:right">Nominal</th>'
                .'</tr></thead><tbody>'.$rowsHtml.'</tbody></table></body></html>';

            $options = new Options;
            $options->set('defaultFont', 'DejaVu Sans');
            $dompdf = new Dompdf($options);
            $dompdf->loadHtml($html);
            $dompdf->setPaper('A4', 'landscape');
            $dompdf->render();

            $filename = 'rekap-keuangan-ngekostin-'.now()->format('Ymd').'.pdf';

            return response($dompdf->output(), 200, [
                'Content-Type' => 'application/pdf',
                'Content-Disposition' => 'attachment; filename="'.$filename.'"',
            ]);
        }

        // Excel (.xlsx) export using PhpSpreadsheet
        $spreadsheet = new Spreadsheet;
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Rekap Keuangan');

        $sheet->setCellValue('A1', 'LAPORAN REKAP KEUANGAN NGEKOST-IN');
        $sheet->mergeCells('A1:G1');
        $sheet->getStyle('A1')->getFont()->setBold(true)->setSize(14);
        $sheet->setCellValue('A2', 'Total Pemasukan (Lunas): Rp '.number_format($paidTotal, 0, ',', '.').' | Biaya Perbaikan: Rp '.number_format($expenses, 0, ',', '.').' | Saldo Bersih: Rp '.number_format($paidTotal - $expenses, 0, ',', '.'));
        $sheet->mergeCells('A2:G2');

        $headers = ['Invoice / ID', 'Order ID Midtrans', 'Tanggal', 'Penghuni', 'Unit Kamar', 'Metode Pembayaran', 'Status', 'Nominal (Rp)'];
        foreach ($headers as $idx => $h) {
            $col = chr(65 + $idx);
            $sheet->setCellValue($col.'4', $h);
            $sheet->getStyle($col.'4')->getFont()->setBold(true)->getColor()->setARGB('FFFFFFFF');
            $sheet->getStyle($col.'4')->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setARGB('FF00685F');
            $sheet->getStyle($col.'4')->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
            $sheet->getColumnDimension($col)->setAutoSize(true);
        }

        $row = 5;
        foreach ($transactions as $t) {
            $dt = ($t->paid_at ?? $t->createdAt)?->setTimezone('Asia/Jakarta')->format('Y-m-d H:i') ?? '-';
            $sheet->setCellValue('A'.$row, (string) $t->invoice_number);
            $sheet->setCellValue('B'.$row, (string) $t->order_id);
            $sheet->setCellValue('C'.$row, $dt);
            $sheet->setCellValue('D'.$row, (string) $t->user_name);
            $sheet->setCellValue('E'.$row, (string) $t->room_code);
            $sheet->setCellValue('F'.$row, (string) $t->payment_channel);
            $sheet->setCellValue('G'.$row, (string) $t->status);
            $sheet->setCellValue('H'.$row, (int) $t->amount);
            $row++;
        }

        $filename = 'rekap-keuangan-ngekostin-'.now()->format('Ymd').'.xlsx';
        $writer = new Xlsx($spreadsheet);

        return new StreamedResponse(function () use ($writer) {
            $writer->save('php://output');
        }, 200, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'Content-Disposition' => 'attachment; filename="'.$filename.'"',
        ]);
    }
}
