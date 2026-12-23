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
        // Kumpulkan laporan perbaikan aktif berdasarkan room_code dan room_id
        $activeReportsList = $reports->whereIn('status', ['Terkirim', 'Sedang Dikerjakan']);
        $activeReportByCode = [];
        $activeReportById = [];
        foreach ($activeReportsList as $rep) {
            if ($rep->room_code) {
                $activeReportByCode[strtoupper((string) $rep->room_code)] = $rep;
            }
            if ($rep->room_id) {
                $activeReportById[(string) $rep->room_id] = $rep;
            }
        }

        $resolveRoomFloorItem = function (Room $r) use ($activeReportByCode, $activeReportById) {
            $activeRep = $activeReportById[(string) $r->_id]
                ?? $activeReportByCode[strtoupper((string) $r->room_number)]
                ?? null;

            $hasMaintenance = $r->status === 'Maintenance' || $activeRep !== null;
            $status = $hasMaintenance
                ? 'maintenance'
                : match ($r->status) {
                    'Penuh' => 'occupied',
                    default => 'available',
                };

            $note = $activeRep
                ? ($activeRep->title.' ('.$activeRep->ticket_code.')')
                : ($r->note ?: 'Dalam perbaikan fasilitas');

            return [
                'id' => (string) $r->_id,
                'code' => $r->room_number,
                'status' => $status,
                'has_active_maintenance' => $activeRep !== null,
                'tenant' => $r->current_tenant_name ?: null,
                'price' => 'Rp '.number_format($r->monthlyPrice(), 0, ',', '.').'/bln',
                'note' => $note,
            ];
        };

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
                'rooms' => $floorRooms->map($resolveRoomFloorItem)->values(),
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
                'rooms' => $floorRooms->sortBy('room_number')->values()->map($resolveRoomFloorItem)->values(),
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
        $allReports = MaintenanceReport::where('cost', '>', 0)->orderBy('createdAt', 'desc')->get();
        $reports = $allReports;

        if ($request->filled('start_date')) {
            $start = strtotime((string) $request->input('start_date'));
            if ($start) {
                $transactions = $transactions->filter(fn (Transaction $t) => ($t->paid_at ?? $t->createdAt)?->getTimestamp() >= $start)->values();
                $reports = $reports->filter(fn (MaintenanceReport $r) => ($r->resolved_at ?? $r->updatedAt ?? $r->createdAt)?->getTimestamp() >= $start)->values();
            }
        } elseif ($request->filled('period')) {
            $startTs = $periodStart->getTimestamp();
            $transactions = $transactions->filter(fn (Transaction $t) => ($t->paid_at ?? $t->createdAt)?->getTimestamp() >= $startTs)->values();
            $reports = $reports->filter(fn (MaintenanceReport $r) => ($r->resolved_at ?? $r->updatedAt ?? $r->createdAt)?->getTimestamp() >= $startTs)->values();
        }

        if ($request->filled('end_date')) {
            $end = strtotime((string) $request->input('end_date').' 23:59:59');
            if ($end) {
                $transactions = $transactions->filter(fn (Transaction $t) => ($t->paid_at ?? $t->createdAt)?->getTimestamp() <= $end)->values();
                $reports = $reports->filter(fn (MaintenanceReport $r) => ($r->resolved_at ?? $r->updatedAt ?? $r->createdAt)?->getTimestamp() <= $end)->values();
            }
        }

        $paid = $transactions->where('status', 'Lunas');
        $overdue = $transactions->whereIn('status', ['Belum Bayar', 'Menunggu Verifikasi']);
        $totalIncome = (int) $paid->sum('amount');
        $totalPending = (int) $overdue->sum('amount');
        $totalExpenses = (int) $reports->sum('cost');

        // Build chart buckets dynamically based on chart_range (pendapatan, pengeluaran, laba/rugi)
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
                    'income' => 0,
                    'expense' => 0,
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
                        $b['income'] += (int) $t->amount;
                        break;
                    }
                }
                unset($b);
            }

            foreach ($allReports as $r) {
                $dt = $r->resolved_at ?? $r->updatedAt ?? $r->createdAt;
                if (! $dt) {
                    continue;
                }
                $ts = $dt->getTimestamp();
                foreach ($buckets as &$b) {
                    if ($ts >= $b['start_ts'] && $ts <= $b['end_ts']) {
                        $b['expense'] += (int) $r->cost;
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
                    'income' => 0,
                    'expense' => 0,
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
                    $bucketMap[$key]['income'] += (int) $t->amount;
                }
            }

            foreach ($allReports as $r) {
                $dt = $r->resolved_at ?? $r->updatedAt ?? $r->createdAt;
                if (! $dt) {
                    continue;
                }
                $key = $dt->format('Y-m');
                if (isset($bucketMap[$key])) {
                    $bucketMap[$key]['expense'] += (int) $r->cost;
                }
            }

            $buckets = array_values($bucketMap);
        }

        // Helper membangun series chart dengan skala Y yang rapi
        $buildSeries = function (array $values) use ($buckets) {
            $absMax = 0;
            foreach ($values as $v) {
                if (abs($v) > $absMax) {
                    $absMax = abs($v);
                }
            }
            $chartMax = $this->niceChartMax($absMax);
            $data = [];
            foreach ($buckets as $idx => $b) {
                $amount = (int) $values[$idx];
                $percent = $chartMax > 0 && abs($amount) > 0
                    ? max(4, (int) round((abs($amount) / $chartMax) * 100))
                    : 0;
                $prefix = $amount < 0 ? '-' : '';
                $data[] = [
                    'month' => $b['month'],
                    'amount' => $amount,
                    'value' => $prefix.$this->formatShortRupiah(abs($amount)),
                    'full_value' => $prefix.'Rp '.number_format(abs($amount), 0, ',', '.'),
                    'percent' => $percent,
                    'isNegative' => $amount < 0,
                    'isActive' => (bool) $b['isActive'],
                ];
            }
            $ticks = [
                ['label' => $this->formatShortRupiah($chartMax), 'value' => $chartMax],
                ['label' => $this->formatShortRupiah((int) round($chartMax * 0.75)), 'value' => (int) round($chartMax * 0.75)],
                ['label' => $this->formatShortRupiah((int) round($chartMax * 0.5)), 'value' => (int) round($chartMax * 0.5)],
                ['label' => $this->formatShortRupiah((int) round($chartMax * 0.25)), 'value' => (int) round($chartMax * 0.25)],
                ['label' => 'Rp 0', 'value' => 0],
            ];

            return [
                'data' => $data,
                'ticks' => $ticks,
                'max' => $chartMax,
            ];
        };

        $incomeSeries = $buildSeries(array_column($buckets, 'income'));
        $expenseSeries = $buildSeries(array_column($buckets, 'expense'));
        $profitValues = array_map(fn ($b) => (int) $b['income'] - (int) $b['expense'], $buckets);
        $profitSeries = $buildSeries($profitValues);

        // Gabungkan mutasi pemasukan (transaksi) dan pengeluaran (biaya teknisi/perbaikan)
        $incomeMutations = $transactions->map(function (Transaction $t) {
            $arr = $t->toApiArray();
            $arr['entry_type'] = 'income';
            $arr['sort_ts'] = ($t->paid_at ?? $t->createdAt)?->getTimestamp() ?? 0;

            return $arr;
        });

        $expenseMutations = $reports->map(function (MaintenanceReport $r) {
            $dt = $r->resolved_at ?? $r->updatedAt ?? $r->createdAt ?? now();
            $techName = is_array($r->technician_snapshot) ? ($r->technician_snapshot['name'] ?? 'Teknisi') : 'Teknisi';
            $cost = (int) ($r->cost ?? 0);

            return [
                'id' => (string) $r->_id,
                '_id' => (string) $r->_id,
                'entry_type' => 'expense',
                'invoice' => $r->ticket_code ?: ('#TK-'.strtoupper(substr((string) $r->_id, -4))),
                'invoice_number' => $r->ticket_code ?: '',
                'order_id' => '',
                'user_name' => $techName,
                'room_code' => $r->room_code ?? '',
                'room_title' => $r->location_label ?? ($r->room_code ? 'Unit '.$r->room_code : 'Area Umum'),
                'description' => 'Biaya Perbaikan: '.($r->title ?? 'Perbaikan Fasilitas'),
                'amount' => $cost,
                'amount_formatted' => '-Rp '.number_format($cost, 0, ',', '.'),
                'payment_method' => 'maintenance',
                'payment_channel' => 'Biaya Teknisi',
                'status' => 'Pengeluaran',
                'ui_status' => 'PENGELUARAN',
                'date' => $dt->translatedFormat('d M Y'),
                'full_date' => $dt->translatedFormat('d F Y'),
                'time' => $dt->setTimezone('Asia/Jakarta')->format('H:i').' WIB',
                'sort_ts' => $dt->getTimestamp(),
            ];
        });

        $mutations = $incomeMutations
            ->concat($expenseMutations)
            ->sortByDesc('sort_ts')
            ->values();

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
                    'expense_count' => $reports->count(),
                    'manual_pending_count' => $transactions->where('payment_method', 'manual')->where('status', 'Menunggu Verifikasi')->count(),
                    'total_count' => $mutations->count(),
                ],
                'chart_data' => $incomeSeries['data'],
                'chart_ticks' => $incomeSeries['ticks'],
                'chart_max' => $incomeSeries['max'],
                'chart_series' => [
                    'income' => $incomeSeries,
                    'expense' => $expenseSeries,
                    'profit' => $profitSeries,
                ],
                'transactions' => $transactions->map(fn (Transaction $t) => $t->toApiArray())->values(),
                'mutations' => $mutations,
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
     * Menyertakan mutasi pemasukan (sewa) dan pengeluaran (biaya perbaikan/teknisi) beserta Laba/Rugi.
     */
    public function exportFinance(Request $request): Response
    {
        $format = strtolower((string) $request->input('format', 'xlsx'));
        $transactions = Transaction::orderBy('createdAt', 'desc')->get();
        $reports = MaintenanceReport::where('cost', '>', 0)->orderBy('createdAt', 'desc')->get();

        $paidTotal = (int) $transactions->where('status', 'Lunas')->sum('amount');
        $expenses = (int) $reports->sum('cost');
        $netProfit = $paidTotal - $expenses;
        $profitLabel = $netProfit >= 0 ? 'Laba Bersih' : 'Rugi Bersih';

        // Gabungkan mutasi pemasukan dan pengeluaran lalu urutkan terbaru
        $exportRows = collect();
        foreach ($transactions as $t) {
            $dt = $t->paid_at ?? $t->createdAt;
            $exportRows->push([
                'type' => 'Pemasukan',
                'is_expense' => false,
                'ref' => (string) $t->invoice_number,
                'order_id' => (string) $t->order_id,
                'date' => $dt?->setTimezone('Asia/Jakarta')->translatedFormat('d M Y H:i') ?? '-',
                'date_excel' => $dt?->setTimezone('Asia/Jakarta')->format('Y-m-d H:i') ?? '-',
                'party' => (string) $t->user_name,
                'unit' => (string) $t->room_code,
                'channel' => (string) $t->payment_channel,
                'status' => (string) $t->status,
                'amount' => (int) $t->amount,
                'sort_ts' => $dt?->getTimestamp() ?? 0,
            ]);
        }

        foreach ($reports as $r) {
            $dt = $r->resolved_at ?? $r->updatedAt ?? $r->createdAt;
            $techName = is_array($r->technician_snapshot) ? ($r->technician_snapshot['name'] ?? 'Teknisi') : 'Teknisi';
            $exportRows->push([
                'type' => 'Pengeluaran',
                'is_expense' => true,
                'ref' => (string) ($r->ticket_code ?: '#TK'),
                'order_id' => '-',
                'date' => $dt?->setTimezone('Asia/Jakarta')->translatedFormat('d M Y H:i') ?? '-',
                'date_excel' => $dt?->setTimezone('Asia/Jakarta')->format('Y-m-d H:i') ?? '-',
                'party' => $techName.' ('.($r->title ?? 'Perbaikan').')',
                'unit' => (string) ($r->room_code ?: 'Umum'),
                'channel' => 'Biaya Teknisi',
                'status' => 'Pengeluaran',
                'amount' => (int) $r->cost,
                'sort_ts' => $dt?->getTimestamp() ?? 0,
            ]);
        }

        $exportRows = $exportRows->sortByDesc('sort_ts')->values();

        if ($format === 'pdf') {
            $rowsHtml = '';
            foreach ($exportRows as $item) {
                $rowBg = $item['is_expense'] ? '#fff1f2' : '#ecfdf5';
                $typeColor = $item['is_expense'] ? '#be123c' : '#047857';
                $amountPrefix = $item['is_expense'] ? '-' : '+';
                $rowsHtml .= '<tr style="background:'.$rowBg.'">'
                    .'<td style="color:'.$typeColor.';font-weight:bold">'.htmlspecialchars($item['type']).'</td>'
                    .'<td>'.htmlspecialchars($item['ref']).'</td>'
                    .'<td>'.htmlspecialchars($item['date']).'</td>'
                    .'<td>'.htmlspecialchars($item['party']).'</td>'
                    .'<td>'.htmlspecialchars($item['unit']).'</td>'
                    .'<td>'.htmlspecialchars($item['channel']).'</td>'
                    .'<td>'.htmlspecialchars($item['status']).'</td>'
                    .'<td style="text-align:right;color:'.$typeColor.';font-weight:bold">'.$amountPrefix.'Rp '.number_format($item['amount'], 0, ',', '.').'</td>'
                    .'</tr>';
            }

            $netColor = $netProfit >= 0 ? '#047857' : '#be123c';
            $netPrefix = $netProfit < 0 ? '-' : '';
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
                .'<strong>Total Pemasukan (Lunas):</strong> <span style="color:#047857">Rp '.number_format($paidTotal, 0, ',', '.').'</span>'
                .' &nbsp;|&nbsp; <strong>Total Pengeluaran (Biaya Perbaikan):</strong> <span style="color:#be123c">Rp '.number_format($expenses, 0, ',', '.').'</span>'
                .' &nbsp;|&nbsp; <strong>'.$profitLabel.':</strong> <span style="color:'.$netColor.'">'.$netPrefix.'Rp '.number_format(abs($netProfit), 0, ',', '.').'</span>'
                .'</div>'
                .'<table><thead><tr>'
                .'<th>Jenis</th><th>Ref / Invoice</th><th>Tanggal</th><th>Penghuni / Teknisi</th><th>Unit</th><th>Metode</th><th>Status</th><th style="text-align:right">Nominal</th>'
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
        $sheet->mergeCells('A1:I1');
        $sheet->getStyle('A1')->getFont()->setBold(true)->setSize(14);
        $netPrefix = $netProfit < 0 ? '-' : '';
        $sheet->setCellValue('A2', 'Total Pemasukan (Lunas): Rp '.number_format($paidTotal, 0, ',', '.').' | Total Pengeluaran (Perbaikan): Rp '.number_format($expenses, 0, ',', '.').' | '.$profitLabel.': '.$netPrefix.'Rp '.number_format(abs($netProfit), 0, ',', '.'));
        $sheet->mergeCells('A2:I2');

        $headers = ['Jenis', 'Ref / Invoice', 'Order ID Midtrans', 'Tanggal', 'Penghuni / Teknisi', 'Unit Kamar', 'Metode Pembayaran', 'Status', 'Nominal (Rp)'];
        foreach ($headers as $idx => $h) {
            $col = chr(65 + $idx);
            $sheet->setCellValue($col.'4', $h);
            $sheet->getStyle($col.'4')->getFont()->setBold(true)->getColor()->setARGB('FFFFFFFF');
            $sheet->getStyle($col.'4')->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setARGB('FF00685F');
            $sheet->getStyle($col.'4')->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
            $sheet->getColumnDimension($col)->setAutoSize(true);
        }

        $row = 5;
        foreach ($exportRows as $item) {
            $sheet->setCellValue('A'.$row, $item['type']);
            $sheet->setCellValue('B'.$row, $item['ref']);
            $sheet->setCellValue('C'.$row, $item['order_id']);
            $sheet->setCellValue('D'.$row, $item['date_excel']);
            $sheet->setCellValue('E'.$row, $item['party']);
            $sheet->setCellValue('F'.$row, $item['unit']);
            $sheet->setCellValue('G'.$row, $item['channel']);
            $sheet->setCellValue('H'.$row, $item['status']);
            $sheet->setCellValue('I'.$row, $item['is_expense'] ? -$item['amount'] : $item['amount']);

            $bgColor = $item['is_expense'] ? 'FFFFF1F2' : 'FFECFDF5';
            $sheet->getStyle('A'.$row.':I'.$row)->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setARGB($bgColor);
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
