import { useEffect, useState } from "react";
import { api } from "../../services/api";
import Icon from "../../components/Icon";
import NavbarAdmin from "../../components/NavbarAdmin";

// ============================================================================
// DATA TRANSAKSI MASUK
// ============================================================================
const TRANSACTIONS = [
  {
    id: "TRX-202406-081",
    date: "02 Jun 2024, 09:14",
    name: "Dimas Anggoro",
    initials: "DA",
    unit: "Kamar A03 (Lt. 1)",
    unitShort: "Kamar A03",
    amount: "Rp 2.450.000",
    bank: "QRIS Dinamis Otomatis",
    type: "auto",
  },
  {
    id: "TRX-202406-082",
    date: "02 Jun 2024, 11:30",
    name: "Siti Nurhaliza",
    initials: "SN",
    unit: "Kamar B02 (Lt. 2)",
    unitShort: "Kamar B02",
    amount: "Rp 2.750.000",
    bank: "Bank Mandiri (137-00-1928371-2)",
    type: "manual",
  },
  {
    id: "TRX-202406-083",
    date: "02 Jun 2024, 14:02",
    name: "Fajar Wibowo",
    initials: "FW",
    unit: "Kamar A05 (Lt. 1)",
    unitShort: "Kamar A05",
    amount: "Rp 2.450.000",
    bank: "QRIS Dinamis Otomatis",
    type: "auto",
  },
  {
    id: "TRX-202406-084",
    date: "03 Jun 2024, 08:45",
    name: "Reza Kurnia",
    initials: "RK",
    unit: "Kamar C01 (Lt. 3)",
    unitShort: "Kamar C01",
    amount: "Rp 100.000",
    bank: "Transfer Bank BCA",
    type: "auto",
  },
];

// Data grafik arus kas per bulan
const CHART_DATA = [
  { month: "Jan", value: "39.5M", barHeight: 135, barY: 75 },
  { month: "Feb", value: "41.8M", barHeight: 145, barY: 65 },
  { month: "Mar", value: "44.2M", barHeight: 155, barY: 55 },
  { month: "Apr", value: "43.0M", barHeight: 150, barY: 60 },
  { month: "Mei", value: "46.5M", barHeight: 165, barY: 45 },
  { month: "Jun (Kini)", value: "48.2M", barHeight: 175, barY: 35, isActive: true },
];

// Pilihan periode filter total pendapatan
const PERIOD_OPTIONS = ["Bulan Ini", "3 Bulan", "6 Bulan", "Tahun Ini"];

// Pilihan rentang waktu grafik tren arus kas
const CHART_RANGES = ["Bulan Ini", "3 Bulan", "6 Bulan", "1 Tahun"];

const PERIOD_PARAM_MAP = {
  "Bulan Ini": "month",
  "3 Bulan": "3m",
  "6 Bulan": "6m",
  "Tahun Ini": "year",
};

const CHART_RANGE_PARAM_MAP = {
  "Bulan Ini": "month",
  "3 Bulan": "3m",
  "6 Bulan": "6m",
  "1 Tahun": "year",
};

function formatShortRupiah(amount) {
  const num = Number(amount || 0);
  if (num >= 1_000_000_000) {
    return `Rp ${(num / 1_000_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })}M`;
  }
  if (num >= 1_000_000) {
    return `Rp ${(num / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })}jt`;
  }
  if (num >= 1_000) {
    return `Rp ${Math.round(num / 1_000).toLocaleString("id-ID")}rb`;
  }
  return "Rp 0";
}

// ============================================================================
// MODAL VERIFIKASI BUKTI TRANSFER
// ============================================================================
function ModalVerifikasiBukti({ trx, onClose, onApprove, onReject }) {
  const [rejectReason, setRejectReason] = useState("");
  const [showRejectInput, setShowRejectInput] = useState(false);

  function handleReject() {
    if (!showRejectInput) {
      setShowRejectInput(true);
      return;
    }
    if (rejectReason.trim()) {
      onReject(trx, rejectReason);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-on-surface/40 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-surface-container-lowest rounded-2xl shadow-xl max-w-xl w-full overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-space-lg flex items-center justify-between bg-surface-container-low">
          <div className="flex items-center gap-2">
            <Icon className="text-primary text-[22px]">verified_user</Icon>
            <h3 className="font-headline-sm text-headline-sm text-on-surface">
              Verifikasi Bukti Transfer Manual
            </h3>
          </div>
          <button
            type="button"
            aria-label="Tutup modal verifikasi"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-surface-container-high text-on-surface-variant transition-all"
          >
            <Icon className="text-[20px]">close</Icon>
          </button>
        </div>

        {/* Body */}
        <div className="p-space-xl flex flex-col gap-space-lg">
          <div className="flex flex-col sm:flex-row gap-space-lg">
            {/* Foto Bukti Placeholder */}
            <div className="sm:w-1/2 flex flex-col gap-2">
              <span className="font-label-sm text-label-sm text-on-surface-variant">
                Foto Struk / Tangkapan Layar:
              </span>
              <div className="relative rounded-xl overflow-hidden shadow-sm bg-surface-container aspect-[3/4] flex items-center justify-center">
                <img
                  src={
                    trx.proofUrl ||
                    "https://lh3.googleusercontent.com/aida-public/AB6AXuCrVQCl4GCSKl6gcZw1sVX1gkTcaPDjRSk5mbYHodyVmhXELvDfJYfDJnsv7KYi0lRR0jr7bIidQhZ9Hbz0o8r7PdTSyFpXHVL4rC2HxN-B7QxtrERXAxEEXLGQUgpHXlKmUxrZ1lBwneApHjNFhdKLgp0LEm4LlYO8XgNFCosXmVaukgBDd2tIHMODi1hCuclp7_4vaqxraRaSEbDRcyw_-vdDUZxpLUTmWj2V62M"
                  }
                  alt="Bukti transfer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-2 right-2 bg-inverse-surface/80 text-inverse-on-surface px-2 py-1 rounded font-label-sm text-label-sm">
                  Perbesar
                </div>
              </div>
            </div>

            {/* Detail Transaksi */}
            <div className="sm:w-1/2 flex flex-col justify-between">
              <div className="flex flex-col gap-3">
                <div>
                  <span className="font-label-sm text-label-sm text-on-surface-variant">
                    ID Transaksi
                  </span>
                  <p className="font-label-md text-label-md font-mono text-primary">
                    {trx.id}
                  </p>
                </div>
                <div>
                  <span className="font-label-sm text-label-sm text-on-surface-variant">
                    Penyewa / Kamar
                  </span>
                  <p className="font-label-md text-label-md text-on-surface">
                    {trx.name} ({trx.unitShort})
                  </p>
                </div>
                <div>
                  <span className="font-label-sm text-label-sm text-on-surface-variant">
                    Nominal Tercatat
                  </span>
                  <p className="font-headline-sm text-headline-sm text-on-surface">
                    {trx.amount}
                  </p>
                </div>
                <div>
                  <span className="font-label-sm text-label-sm text-on-surface-variant">
                    Bank Pengirim
                  </span>
                  <p className="font-body-sm text-body-sm text-on-surface">
                    {trx.bank}
                  </p>
                </div>
              </div>

              {/* Input alasan tolak (muncul jika showRejectInput) */}
              {showRejectInput && (
                <div className="mt-3">
                  <label className="font-label-sm text-label-sm text-error block mb-1">
                    Alasan Penolakan:
                  </label>
                  <input
                    type="text"
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Contoh: Bukti buram atau saldo belum masuk"
                    className="w-full bg-surface-container-low rounded-xl px-3 py-2 font-body-sm text-body-sm text-on-surface outline-none focus:ring-2 focus:ring-error/40"
                    autoFocus
                  />
                </div>
              )}

              <div className="p-space-md rounded-xl bg-surface-container-low mt-4">
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  Pastikan mutasi rekening Anda menerima saldo sesuai jumlah di
                  atas sebelum mengklik persetujuan.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Aksi */}
        <div className="p-space-lg bg-surface-container-low flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={handleReject}
            className="px-4 py-2.5 rounded-xl bg-surface-container text-error hover:bg-error-container/50 font-label-md text-label-md transition-all flex items-center gap-1.5"
          >
            <Icon className="text-[18px]">cancel</Icon>
            {showRejectInput ? "Konfirmasi Tolak" : "Tolak Bukti"}
          </button>
          <button
            type="button"
            onClick={() => onApprove(trx)}
            className="px-5 py-2.5 rounded-xl bg-primary text-on-primary hover:opacity-95 shadow-md font-label-md text-label-md transition-all flex items-center gap-1.5"
          >
            <Icon className="text-[18px]">check_circle</Icon>
            Setujui &amp; Terbitkan Kuitansi
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MODAL KUITANSI DIGITAL
// ============================================================================
function ModalKuitansi({ trx, onClose, onSendWa }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-on-surface/40 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-surface-container-lowest rounded-2xl shadow-xl max-w-md w-full overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-space-lg flex items-center justify-between bg-surface-container-low">
          <div className="flex items-center gap-2">
            <Icon className="text-primary text-[20px]">verified</Icon>
            <h3 className="font-headline-sm text-headline-sm text-on-surface">
              Kuitansi Pembayaran Digital
            </h3>
          </div>
          <button
            type="button"
            aria-label="Tutup kuitansi"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-surface-container-high text-on-surface-variant transition-all"
          >
            <Icon className="text-[20px]">close</Icon>
          </button>
        </div>

        {/* Body */}
        <div className="p-space-xl flex flex-col gap-4">
          <div className="p-space-lg bg-surface rounded-xl flex flex-col gap-3">
            <div className="text-center pb-2">
              <span className="font-headline-sm text-headline-sm text-primary block">
                NgeKost-In
              </span>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Cilandak Barat, Jakarta Selatan
              </p>
            </div>

            <div className="flex justify-between font-label-sm text-label-sm pt-2">
              <span className="text-on-surface-variant">No. Invoice</span>
              <span className="font-mono text-on-surface">{trx.invoice || trx.id}</span>
            </div>
            <div className="flex justify-between font-label-sm text-label-sm">
              <span className="text-on-surface-variant">Diterima Dari</span>
              <span className="text-on-surface font-semibold">{trx.name}</span>
            </div>
            <div className="flex justify-between font-label-sm text-label-sm">
              <span className="text-on-surface-variant">Unit Kamar</span>
              <span className="text-on-surface">{trx.unitShort}</span>
            </div>
            <div className="flex justify-between font-label-sm text-label-sm">
              <span className="text-on-surface-variant">Jumlah Bayar</span>
              <span className="text-primary font-bold font-headline-sm text-headline-sm">
                {trx.amount}
              </span>
            </div>

            <div
              className={`p-2 rounded text-center font-label-sm text-label-sm font-semibold mt-2 ${
                trx.status === "Lunas"
                  ? "bg-secondary-container/50 text-on-secondary-container"
                  : trx.status === "Menunggu Verifikasi"
                    ? "bg-amber-100 text-amber-800"
                    : "bg-error-container text-error"
              }`}
            >
              {trx.status === "Lunas"
                ? "LUNAS - Pembayaran Terverifikasi Sistem"
                : trx.status === "Menunggu Verifikasi"
                  ? "MENUNGGU VERIFIKASI - Belum Terkonfirmasi"
                  : `${(trx.status || "BELUM BAYAR").toUpperCase()} - Tagihan Belum Lunas`}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-space-lg bg-surface-container-low flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={() => onSendWa(trx)}
            className="px-4 py-2 rounded-xl bg-primary text-on-primary hover:opacity-95 font-label-md text-label-md flex items-center gap-1"
          >
            <Icon className="text-[16px]">share</Icon>
            Kirim via WA
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// HALAMAN UTAMA REKAP KEUANGAN
// ============================================================================
/**
 * HalamanRekapKeuangan
 * Halaman Rekapitulasi Keuangan & Laba Rugi pada folder `src/pages/Admin Pages/`:
 * - Menggunakan NavbarAdmin (sidebar & topbar admin)
 * - Menampilkan KPI keuangan: total pendapatan & pembayaran tertunggak
 * - Grafik arus kas 6 bulan berbasis SVG
 * - Tabel mutasi pembayaran masuk dengan modal verifikasi & kuitansi
 */
export default function HalamanRekapKeuangan({ onNavigate }) {
  // ============================================================================
  // STATE
  // ============================================================================
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // "all" | "Lunas" | "overdue" | "expense"
  const [activePeriod, setActivePeriod] = useState("6 Bulan");
  const [activeChartRange, setActiveChartRange] = useState("6 Bulan");
  const [activeChartType, setActiveChartType] = useState("income"); // "income" | "expense" | "profit"
  const [activePage, setActivePage] = useState(1);

  // State modal
  const [modalVerifikasi, setModalVerifikasi] = useState(null); // trx | null
  const [modalKuitansi, setModalKuitansi] = useState(null); // trx | null

  // Toast notifikasi
  const [toast, setToast] = useState("");
  let toastTimer = null;

  function showToast(msg) {
    clearTimeout(toastTimer);
    setToast(msg);
    toastTimer = setTimeout(() => setToast(""), 3500);
  }

  const [transactionsList, setTransactionsList] = useState([]);
  const [chartSeriesState, setChartSeriesState] = useState(null);
  const [chartDataState, setChartDataState] = useState([]);
  const [chartTicksState, setChartTicksState] = useState([]);
  const [recapSummary, setRecapSummary] = useState(null);

  async function fetchRecap(periodLabel = activePeriod, rangeLabel = activeChartRange) {
    try {
      const res = await api.getFinanceRecap({
        period: PERIOD_PARAM_MAP[periodLabel] || "6m",
        chart_range: CHART_RANGE_PARAM_MAP[rangeLabel] || "6m",
      });
      if (res.data?.summary) setRecapSummary(res.data.summary);
      if (res.data?.chart_series) setChartSeriesState(res.data.chart_series);
      if (Array.isArray(res.data?.chart_data)) setChartDataState(res.data.chart_data);
      if (Array.isArray(res.data?.chart_ticks)) setChartTicksState(res.data.chart_ticks);
      const sourceList = Array.isArray(res.data?.mutations)
        ? res.data.mutations
        : Array.isArray(res.data?.transactions)
        ? res.data.transactions
        : [];
      setTransactionsList(
        sourceList.map((t) => ({
          id: t.id,
          entryType: t.entry_type || "income",
          invoice: t.invoice_number || t.invoice || t.order_id,
          date: `${t.date}, ${t.time}`,
          name: t.user_name || (t.entry_type === "expense" ? "Teknisi" : "Penghuni"),
          initials: (t.user_name || (t.entry_type === "expense" ? "TK" : "P"))
            .slice(0, 2)
            .toUpperCase(),
          unit: t.room_code ? `Kamar ${t.room_code}` : t.room_title || "Area Umum",
          unitShort: t.room_code ? `Kamar ${t.room_code}` : t.room_title || "Area Umum",
          description: t.description || "",
          amount:
            t.amount_formatted ||
            `Rp ${Number(t.amount || 0).toLocaleString("id-ID")}`,
          bank:
            t.payment_channel ||
            (t.payment_method === "manual" ? "Transfer Manual" : "Midtrans Snap"),
          type:
            t.entry_type === "expense"
              ? "expense"
              : t.status === "Menunggu Verifikasi" && t.payment_method === "manual"
              ? "manual"
              : "auto",
          status: t.status,
          proofUrl: t.payment_proof_url,
        }))
      );
    } catch (err) {
      showToast(err.message || "Gagal memuat rekap keuangan.");
    }
  }

  useEffect(() => {
    fetchRecap(activePeriod, activeChartRange);
  }, [activePeriod, activeChartRange]);

  useEffect(() => {
    setActivePage(1);
  }, [searchQuery, statusFilter, activePeriod]);

  const ITEMS_PER_PAGE = 10;
  const filteredTransactionsList = transactionsList.filter((trx) => {
    const matchSearch =
      !searchQuery.trim() ||
      (trx.invoice || trx.id)
        .toLowerCase()
        .includes(searchQuery.trim().toLowerCase()) ||
      trx.name.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
      trx.unit.toLowerCase().includes(searchQuery.trim().toLowerCase());
    const matchStatus =
      statusFilter === "all"
        ? true
        : statusFilter === "expense"
          ? trx.entryType === "expense"
          : statusFilter === "Lunas"
            ? trx.entryType !== "expense" && trx.status === "Lunas"
            : trx.entryType !== "expense" && trx.status !== "Lunas";
    return matchSearch && matchStatus;
  });
  const totalPages = Math.max(
    1,
    Math.ceil(filteredTransactionsList.length / ITEMS_PER_PAGE)
  );
  const safePage = Math.min(activePage, totalPages);
  const paginatedTransactions = filteredTransactionsList.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );
  const pageStart =
    filteredTransactionsList.length === 0
      ? 0
      : (safePage - 1) * ITEMS_PER_PAGE + 1;
  const pageEnd = Math.min(
    safePage * ITEMS_PER_PAGE,
    filteredTransactionsList.length
  );

  // ============================================================================
  // HANDLER MODAL VERIFIKASI KE MONGODB
  // ============================================================================
  async function handleApprove(trx) {
    try {
      await api.verifyTransaction(trx.id, { status: "Lunas", admin_note: "Disetujui oleh admin" });
      setModalVerifikasi(null);
      setModalKuitansi(trx);
      showToast("Bukti pembayaran diverifikasi! Kuitansi diterbitkan otomatis.");
      fetchRecap();
    } catch (err) {
      showToast(err.message || "Gagal menyetujui pembayaran.");
    }
  }

  async function handleReject(trx, reason) {
    try {
      await api.verifyTransaction(trx.id, { status: "Ditolak", admin_note: reason });
      setModalVerifikasi(null);
      showToast(`Bukti ${trx.invoice || trx.id} ditolak: "${reason}". Notifikasi dikirim ke penyewa.`);
      fetchRecap();
    } catch (err) {
      showToast(err.message || "Gagal menolak pembayaran.");
    }
  }

  function handleSendWa(trx) {
    setModalKuitansi(null);
    showToast(`Kuitansi ${trx.invoice || trx.id} siap dikirim ke WhatsApp ${trx.name}.`);
  }

  // ============================================================================
  // RENDER GRAFIK BAR CHART RESPONSIF (Skala Dinamis rb / jt / M)
  // ============================================================================
  function renderChart() {
    const ticks =
      chartTicksState.length > 0
        ? chartTicksState
        : [
            { label: "Rp 1jt", value: 1000000 },
            { label: "Rp 750rb", value: 750000 },
            { label: "Rp 500rb", value: 500000 },
            { label: "Rp 250rb", value: 250000 },
            { label: "Rp 0", value: 0 },
          ];

    const activeSeries = chartSeriesState?.[activeChartType] || {
      data: chartDataState,
      ticks: ticks,
    };
    const seriesData = activeSeries.data || [];
    const seriesTicks =
      activeSeries.ticks && activeSeries.ticks.length > 0
        ? activeSeries.ticks
        : ticks;

    if (seriesData.length === 0) {
      return (
        <div className="w-full h-full flex items-center justify-center text-sm text-on-surface-variant">
          Belum ada data keuangan pada rentang waktu ini.
        </div>
      );
    }

    return (
      <div className="relative w-full h-full flex gap-3 select-none pt-6 pb-8">
        {/* Label Sumbu Y */}
        <div className="flex flex-col justify-between items-end pr-2 text-[11px] font-medium text-outline shrink-0 w-16">
          {seriesTicks.map((tick) => (
            <span key={tick.value} className="leading-none">
              {tick.label}
            </span>
          ))}
        </div>

        {/* Area Grid + Batang Grafik */}
        <div className="relative flex-1 flex flex-col">
          {/* Garis Grid Horizontal */}
          <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
            {seriesTicks.map((tick, idx) => (
              <div
                key={tick.value}
                className={`w-full border-t ${
                  idx === seriesTicks.length - 1
                    ? "border-surface-container-highest"
                    : "border-dashed border-surface-container-high"
                }`}
              />
            ))}
          </div>

          {/* Bar Columns */}
          <div className="relative z-10 flex-1 flex items-end justify-around gap-2 sm:gap-4 px-1">
            {seriesData.map((bar) => {
              const displayValue =
                bar.value || formatShortRupiah(bar.amount || 0);
              const fullValue =
                bar.full_value ||
                `Rp ${Number(bar.amount || 0).toLocaleString("id-ID")}`;
              const heightPct = Math.max(0, Math.min(100, bar.percent ?? 0));
              const isExpenseStyle =
                activeChartType === "expense" ||
                (activeChartType === "profit" && bar.isNegative);
              const hasValue = Number(bar.amount || 0) !== 0;

              return (
                <div
                  key={bar.month}
                  title={`${bar.month}: ${fullValue}`}
                  className="group flex-1 flex flex-col items-center justify-end h-full min-w-[28px] max-w-[76px] relative"
                >
                  {/* Nilai di atas batang */}
                  <span
                    className={`mb-1.5 text-[10px] sm:text-[11px] whitespace-nowrap font-semibold transition-transform group-hover:-translate-y-0.5 ${
                      bar.isActive
                        ? isExpenseStyle
                          ? "bg-rose-600 text-white px-2 py-0.5 rounded-md shadow-sm"
                          : "bg-[#00685f] text-white px-2 py-0.5 rounded-md shadow-sm"
                        : isExpenseStyle
                        ? "text-rose-700"
                        : "text-on-surface-variant"
                    }`}
                  >
                    {displayValue}
                  </span>

                  {/* Batang grafik */}
                  <div
                    className={`w-full max-w-[48px] rounded-t-lg transition-all duration-500 ${
                      hasValue
                        ? isExpenseStyle
                          ? bar.isActive
                            ? "bg-gradient-to-t from-rose-700 to-rose-400 shadow-md shadow-rose-500/25"
                            : "bg-gradient-to-t from-rose-600/80 to-rose-400/85 group-hover:from-rose-700 group-hover:to-rose-400"
                          : bar.isActive
                          ? "bg-gradient-to-t from-[#00685f] to-[#009c8d] shadow-md shadow-[#00685f]/25"
                          : "bg-gradient-to-t from-[#00685f]/75 to-[#008378]/85 group-hover:from-[#00685f] group-hover:to-[#009c8d]"
                        : "bg-surface-container-high/70 h-[3px]"
                    }`}
                    style={
                      hasValue
                        ? { height: `${Math.max(4, heightPct)}%` }
                        : { height: "3px" }
                    }
                  />

                  {/* Label sumbu X */}
                  <span
                    className={`absolute -bottom-6 text-[10px] sm:text-xs whitespace-nowrap ${
                      bar.isActive
                        ? "text-primary font-bold"
                        : "text-on-surface-variant"
                    }`}
                  >
                    {bar.month}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // RENDER
  // ============================================================================
  return (
    <NavbarAdmin
      activePage="admin-keuangan"
      onNavigate={onNavigate}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
    >
      <div className="flex flex-col w-full">
        <div className="p-space-xl flex flex-col gap-space-xl pb-12">

          {/* ================================================================
              HEADER & FILTER PERIODE
              ================================================================ */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-space-lg">
            <div className="flex flex-col gap-1">
              <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">
                Rekapitulasi Keuangan &amp; Laba Rugi Operasional
              </h1>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Konsolidasi buku kas masuk, alokasi beban rutin kost, dan
                penagihan piutang sewa.
              </p>
            </div>

            {/* Panel Filter Periode & Tombol Ekspor */}
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {/* Toggle Periode */}
              <div className="bg-surface-container-lowest p-1 rounded-xl shadow-sm flex items-center">
                {PERIOD_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setActivePeriod(opt)}
                    className={`px-3.5 py-2 rounded-lg font-label-md text-label-md transition-all ${
                      activePeriod === opt
                        ? "bg-primary text-on-primary shadow-sm"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>

              {/* Tombol Ekspor */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      showToast("Menyiapkan file PDF rekap keuangan...");
                      await api.exportFinance("pdf");
                      showToast("Laporan PDF berhasil diunduh.");
                    } catch (err) {
                      showToast(err.message || "Gagal mengekspor PDF.");
                    }
                  }}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-container-lowest text-on-surface hover:bg-surface-container-high transition-all shadow-sm font-label-md text-label-md"
                >
                  <Icon className="text-[18px] text-tertiary">description</Icon>
                  <span>Cetak PDF</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      showToast("Menyiapkan file Excel (.xlsx)...");
                      await api.exportFinance("xlsx");
                      showToast("Laporan Excel (.xlsx) berhasil diunduh.");
                    } catch (err) {
                      showToast(err.message || "Gagal mengekspor Excel.");
                    }
                  }}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-secondary text-on-secondary hover:opacity-95 transition-all shadow-md font-label-md text-label-md"
                >
                  <Icon className="text-[18px]">table_view</Icon>
                  <span>Ekspor .xlsx</span>
                </button>
              </div>
            </div>
          </div>

          {/* ================================================================
              KPI CARDS: PENDAPATAN, PENGELUARAN, LABA/RUGI, TERTUNGGAK
              ================================================================ */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-space-lg w-full">
            {/* Card 1: Total Pendapatan */}
            <div className="p-space-lg bg-surface-container-lowest rounded-xl shadow-sm flex flex-col justify-between relative overflow-hidden group hover:shadow-md transition-all">
              <div className="absolute -right-3 -top-3 w-24 h-24 bg-secondary-container/50 rounded-full blur-xl group-hover:scale-125 transition-transform pointer-events-none" />
              <div className="relative z-10">
                <div className="flex items-center justify-between">
                  <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
                    Total Pendapatan
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-secondary-container flex items-center justify-center text-primary">
                    <Icon className="text-[18px]">trending_up</Icon>
                  </div>
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-headline-md text-headline-md font-bold text-emerald-700">
                    Rp {Number(recapSummary?.total_income ?? 0).toLocaleString("id-ID")}
                  </span>
                </div>
              </div>
              <div className="mt-4 pt-3 flex items-center gap-2 text-secondary font-label-sm text-label-sm relative z-10">
                <Icon className="text-[16px]">calendar_month</Icon>
                <span>Periode: {activePeriod}</span>
              </div>
            </div>

            {/* Card 2: Total Pengeluaran (Biaya Perbaikan) */}
            <div className="p-space-lg bg-surface-container-lowest rounded-xl shadow-sm flex flex-col justify-between relative overflow-hidden group hover:shadow-md transition-all">
              <div className="absolute -right-3 -top-3 w-24 h-24 bg-rose-100 rounded-full blur-xl pointer-events-none" />
              <div className="relative z-10">
                <div className="flex items-center justify-between">
                  <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
                    Total Pengeluaran
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-rose-100 flex items-center justify-center text-rose-700">
                    <Icon className="text-[18px]">trending_down</Icon>
                  </div>
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-headline-md text-headline-md font-bold text-rose-700">
                    Rp {Number(recapSummary?.total_expenses ?? 0).toLocaleString("id-ID")}
                  </span>
                </div>
              </div>
              <div className="mt-4 pt-3 flex items-center gap-2 text-rose-700 font-label-sm text-label-sm relative z-10">
                <Icon className="text-[16px]">build</Icon>
                <span>Total biaya perbaikan teknisi</span>
              </div>
            </div>

            {/* Card 3: Total Laba / Rugi */}
            <div className="p-space-lg bg-surface-container-lowest rounded-xl shadow-sm flex flex-col justify-between relative overflow-hidden group hover:shadow-md transition-all">
              <div className="absolute -right-3 -top-3 w-24 h-24 bg-primary/10 rounded-full blur-xl pointer-events-none" />
              <div className="relative z-10">
                <div className="flex items-center justify-between">
                  <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
                    Total Laba / Rugi
                  </span>
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      Number(recapSummary?.net_balance ?? 0) >= 0
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-rose-100 text-rose-700"
                    }`}
                  >
                    <Icon className="text-[18px]">account_balance</Icon>
                  </div>
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span
                    className={`font-headline-md text-headline-md font-bold ${
                      Number(recapSummary?.net_balance ?? 0) >= 0
                        ? "text-emerald-700"
                        : "text-rose-700"
                    }`}
                  >
                    {Number(recapSummary?.net_balance ?? 0) < 0 ? "-" : ""}Rp{" "}
                    {Math.abs(Number(recapSummary?.net_balance ?? 0)).toLocaleString("id-ID")}
                  </span>
                </div>
              </div>
              <div className="mt-4 pt-3 flex items-center gap-2 text-on-surface-variant font-label-sm text-label-sm relative z-10">
                <Icon className="text-[16px]">calculate</Icon>
                <span>
                  {Number(recapSummary?.net_balance ?? 0) >= 0 ? "Laba Bersih" : "Rugi Bersih"}
                </span>
              </div>
            </div>

            {/* Card 4: Pembayaran Tertunggak */}
            <div className="p-space-lg bg-surface-container-lowest rounded-xl shadow-sm flex flex-col justify-between relative overflow-hidden group hover:shadow-md transition-all">
              <div className="absolute -right-3 -top-3 w-24 h-24 bg-surface-container-high rounded-full blur-xl pointer-events-none" />
              <div className="relative z-10">
                <div className="flex items-center justify-between">
                  <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
                    Pembayaran Tertunggak
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-surface-container-highest flex items-center justify-center text-on-surface">
                    <Icon className="text-[18px]">pending_actions</Icon>
                  </div>
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-headline-md text-headline-md font-bold text-error">
                    Rp {Number(recapSummary?.total_pending ?? 0).toLocaleString("id-ID")}
                  </span>
                </div>
              </div>
              <div className="mt-4 pt-3 flex items-center gap-2 relative z-10">
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter("overdue");
                    setActivePage(1);
                    document
                      .getElementById("tabel-mutasi-keuangan")
                      ?.scrollIntoView({ behavior: "smooth" });
                    showToast(
                      "Menampilkan tagihan yang belum lunas / menunggu verifikasi."
                    );
                  }}
                  className="flex items-center gap-1.5 text-error font-label-sm text-label-sm hover:underline"
                >
                  <Icon className="text-[15px]">filter_alt</Icon>
                  Lihat tagihan tertunggak
                </button>
              </div>
            </div>
          </div>

          {/* ================================================================
              GRAFIK TREN ARUS KAS: PENDAPATAN, PENGELUARAN, LABA/RUGI
              ================================================================ */}
          <div className="p-space-xl bg-surface-container-lowest rounded-xl shadow-sm flex flex-col w-full">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="font-headline-sm text-headline-sm text-on-surface">
                  {activeChartType === "income"
                    ? "Grafik Pendapatan Sewa"
                    : activeChartType === "expense"
                    ? "Grafik Pengeluaran (Biaya Perbaikan)"
                    : "Grafik Laba / Rugi Bersih"}
                </h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  {activeChartType === "income"
                    ? "Pendapatan bruto kost per periode dari sewa kamar."
                    : activeChartType === "expense"
                    ? "Total biaya perbaikan & teknisi yang dicatat pada setiap periode."
                    : "Selisih antara pendapatan sewa dan biaya perbaikan (laba/rugi)."}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {/* Toggle Jenis Grafik (3 jenis) */}
                <div className="bg-surface-container-low p-1 rounded-xl flex items-center gap-1 border border-surface-container-highest">
                  {[
                    { key: "income", label: "Pendapatan" },
                    { key: "expense", label: "Pengeluaran" },
                    { key: "profit", label: "Laba/Rugi" },
                  ].map((type) => (
                    <button
                      key={type.key}
                      type="button"
                      onClick={() => setActiveChartType(type.key)}
                      className={`px-3 py-1.5 rounded-lg font-label-sm text-label-sm transition-all ${
                        activeChartType === type.key
                          ? type.key === "expense"
                            ? "bg-rose-600 text-white font-semibold shadow-sm"
                            : "bg-primary text-on-primary font-semibold shadow-sm"
                          : "text-on-surface-variant hover:text-on-surface"
                      }`}
                    >
                      {type.label}
                    </button>
                  ))}
                </div>

                {/* Toggle Rentang Grafik */}
                <div className="bg-surface-container-low p-1 rounded-xl flex items-center gap-1 border border-surface-container-highest">
                  {CHART_RANGES.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setActiveChartRange(r)}
                      className={`px-3 py-1.5 rounded-lg font-label-sm text-label-sm transition-all ${
                        activeChartRange === r
                          ? "bg-primary text-on-primary font-semibold shadow-sm"
                          : "text-on-surface-variant hover:text-on-surface"
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* SVG Bar Chart */}
            <div className="w-full h-64 flex items-end">{renderChart()}</div>
          </div>

          {/* ================================================================
              TABEL MUTASI KEUANGAN (PEMASUKAN & PENGELUARAN TEKNISI)
              ================================================================ */}
          <div
            id="tabel-mutasi-keuangan"
            className="bg-surface-container-lowest rounded-xl shadow-sm flex flex-col overflow-hidden"
          >
            {/* Header Tabel */}
            <div className="p-space-lg flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-container-low">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary text-on-primary flex items-center justify-center shadow-sm">
                  <Icon className="text-[20px]">receipt_long</Icon>
                </div>
                <div>
                  <h2 className="font-headline-sm text-headline-sm text-on-surface">
                    Daftar Mutasi Keuangan (Masuk &amp; Keluar)
                  </h2>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    Baris hijau untuk pembayaran masuk, baris merah untuk biaya teknisi/perbaikan.
                  </p>
                </div>
              </div>

              {/* Filter Tabel */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div className="flex items-center gap-1 bg-surface-container-lowest p-1 rounded-xl border border-surface-container-highest">
                  {[
                    { key: "all", label: "Semua" },
                    { key: "Lunas", label: "Lunas" },
                    { key: "overdue", label: "Tertunggak" },
                    { key: "expense", label: "Pengeluaran" },
                  ].map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => {
                        setStatusFilter(opt.key);
                        setActivePage(1);
                      }}
                      className={`px-3 py-1.5 rounded-lg font-label-sm text-label-sm transition-all ${
                        statusFilter === opt.key
                          ? opt.key === "overdue" || opt.key === "expense"
                            ? "bg-rose-600 text-white shadow-sm"
                            : "bg-primary text-on-primary shadow-sm"
                          : "text-on-surface-variant hover:text-on-surface"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 bg-surface-container px-3 py-2 rounded-xl">
                  <Icon className="text-[18px] text-outline">search</Icon>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari transaksi..."
                    className="bg-transparent border-none text-body-sm font-body-sm focus:outline-none w-40 text-on-surface placeholder:text-outline"
                  />
                </div>
              </div>
            </div>

            {/* Table Body */}
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-surface-container-low font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-space-lg">ID Transaksi</th>
                    <th className="py-3 px-space-md">Tanggal</th>
                    <th className="py-3 px-space-md">Penghuni</th>
                    <th className="py-3 px-space-md">Unit / Kamar</th>
                    <th className="py-3 px-space-md">Status</th>
                    <th className="py-3 px-space-md text-right">Nominal</th>
                    <th className="py-3 px-space-md text-center">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="text-on-surface font-body-md text-body-md divide-y divide-surface-container-low/60">
                  {(() => {
                    if (paginatedTransactions.length === 0) {
                      return (
                        <tr>
                          <td
                            colSpan={7}
                            className="py-10 text-center text-on-surface-variant font-body-sm text-body-sm"
                          >
                            Tidak ada transaksi yang sesuai dengan filter.
                          </td>
                        </tr>
                      );
                    }

                    return paginatedTransactions.map((trx) => {
                      const isExpense = trx.entryType === "expense";
                      return (
                        <tr
                          key={`${trx.entryType}-${trx.id}`}
                          className={`transition-colors ${
                            isExpense
                              ? "bg-rose-50/70 hover:bg-rose-100/70"
                              : "bg-emerald-50/50 hover:bg-emerald-100/50"
                          }`}
                        >
                          {/* ID Transaksi */}
                          <td
                            className={`py-4 px-space-lg font-label-md text-label-md font-mono font-semibold ${
                              isExpense ? "text-rose-700" : "text-primary"
                            }`}
                          >
                            {trx.invoice || trx.id}
                          </td>

                          {/* Tanggal */}
                          <td className="py-4 px-space-md font-body-sm text-body-sm text-on-surface-variant whitespace-nowrap">
                            {trx.date}
                          </td>

                          {/* Penghuni / Teknisi */}
                          <td className="py-4 px-space-md">
                            <div className="flex items-center gap-3">
                              <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                                  isExpense
                                    ? "bg-rose-200 text-rose-800"
                                    : "bg-emerald-200 text-emerald-800"
                                }`}
                              >
                                {trx.initials}
                              </div>
                              <div>
                                <p className="font-label-md text-label-md text-on-surface leading-tight">
                                  {trx.name}
                                </p>
                                {isExpense && trx.description && (
                                  <p className="text-[11px] text-rose-700/80 leading-tight mt-0.5">
                                    {trx.description}
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Unit Kamar */}
                          <td className="py-4 px-space-md">
                            <span className="font-label-sm text-label-sm text-on-surface-variant bg-white/80 px-2.5 py-1 rounded-lg inline-block whitespace-nowrap border border-outline-variant/20">
                              {trx.unit}
                            </span>
                          </td>

                          {/* Status Pembayaran */}
                          <td className="py-4 px-space-md whitespace-nowrap">
                            {isExpense ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 font-label-sm text-label-sm font-bold">
                                <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />
                                Biaya Teknisi
                              </span>
                            ) : trx.status === "Lunas" ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-label-sm text-label-sm font-bold">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                                Lunas
                              </span>
                            ) : trx.status === "Menunggu Verifikasi" ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 font-label-sm text-label-sm font-bold">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                                Menunggu Verifikasi
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-error-container text-error font-label-sm text-label-sm font-bold">
                                <span className="w-1.5 h-1.5 rounded-full bg-error" />
                                {trx.status || "Belum Bayar"}
                              </span>
                            )}
                          </td>

                          {/* Nominal */}
                          <td
                            className={`py-4 px-space-md text-right font-label-md text-label-md font-mono font-bold whitespace-nowrap ${
                              isExpense ? "text-rose-700" : "text-emerald-700"
                            }`}
                          >
                            {isExpense ? trx.amount : `+${trx.amount}`}
                          </td>

                          {/* Tindakan */}
                          <td className="py-4 px-space-md">
                            <div className="flex items-center justify-center gap-1">
                              {!isExpense ? (
                                <>
                                  <button
                                    type="button"
                                    title="Lihat Detail Transaksi"
                                    onClick={() => setModalKuitansi(trx)}
                                    className="p-2 rounded-lg text-on-surface-variant hover:bg-white hover:text-primary transition-all"
                                  >
                                    <Icon className="text-[18px]">receipt</Icon>
                                  </button>

                                  {trx.status !== "Lunas" && (
                                    <button
                                      type="button"
                                      title="Verifikasi Pembayaran"
                                      onClick={() => setModalVerifikasi(trx)}
                                      className="p-2 rounded-lg text-on-surface-variant hover:bg-secondary-container/50 hover:text-secondary transition-all"
                                    >
                                      <Icon className="text-[18px]">verified_user</Icon>
                                    </button>
                                  )}
                                </>
                              ) : (
                                <span className="text-[11px] font-semibold text-rose-700/70">
                                  Keluar
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    });
                    ));
                  })()}
                </tbody>
              </table>
            </div>

            {/* Footer Paginasi (Maks. 10 data/halaman) */}
            <div className="p-space-lg bg-surface-container-low flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <span className="font-body-sm text-body-sm text-on-surface-variant">
                Menampilkan{" "}
                <span className="font-bold text-on-surface">
                  {pageStart}–{pageEnd}
                </span>{" "}
                dari {filteredTransactionsList.length} transaksi tercatat
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage === 1}
                  onClick={() => setActivePage((p) => Math.max(1, p - 1))}
                  className="p-2 rounded-lg bg-surface-container-lowest text-on-surface-variant hover:text-on-surface transition-all shadow-sm disabled:opacity-40"
                >
                  <Icon className="text-[18px]">chevron_left</Icon>
                </button>
                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                  (num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setActivePage(num)}
                      className={`px-3 py-1 rounded-lg font-label-sm text-label-sm transition-all shadow-sm ${
                        safePage === num
                          ? "bg-primary text-on-primary"
                          : "bg-surface-container-lowest text-on-surface hover:bg-surface-container-high"
                      }`}
                    >
                      {num}
                    </button>
                  )
                )}
                <button
                  type="button"
                  disabled={safePage === totalPages}
                  onClick={() =>
                    setActivePage((p) => Math.min(totalPages, p + 1))
                  }
                  className="p-2 rounded-lg bg-surface-container-lowest text-on-surface-variant hover:text-on-surface transition-all shadow-sm disabled:opacity-40"
                >
                  <Icon className="text-[18px]">chevron_right</Icon>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ======================================================================
          MODAL VERIFIKASI BUKTI TRANSFER
          ====================================================================== */}
      {modalVerifikasi && (
        <ModalVerifikasiBukti
          trx={modalVerifikasi}
          onClose={() => setModalVerifikasi(null)}
          onApprove={handleApprove}
          onReject={handleReject}
        />
      )}

      {/* ======================================================================
          MODAL KUITANSI DIGITAL
          ====================================================================== */}
      {modalKuitansi && (
        <ModalKuitansi
          trx={modalKuitansi}
          onClose={() => setModalKuitansi(null)}
          onSendWa={handleSendWa}
        />
      )}

      {/* Toast Notifikasi */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-50 bg-inverse-surface text-inverse-on-surface px-space-md py-3 rounded-xl shadow-xl flex items-center gap-space-sm max-w-sm"
        >
          <Icon className="text-secondary-fixed text-[20px] shrink-0">
            task_alt
          </Icon>
          <span className="font-body-sm text-body-sm">{toast}</span>
        </div>
      )}
    </NavbarAdmin>
  );
}
