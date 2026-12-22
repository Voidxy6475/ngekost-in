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

// Pilihan periode filter
const PERIOD_OPTIONS = ["Bulan Ini", "6 Bulan", "Tahun 2024"];

// Pilihan rentang grafik
const CHART_RANGES = ["6 Bulan", "3 Bulan", "1 Tahun"];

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
                Kost Singgah Asri
              </span>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Jl. Mawar No. 14, Jakarta Selatan
              </p>
            </div>

            <div className="flex justify-between font-label-sm text-label-sm pt-2">
              <span className="text-on-surface-variant">No. Resi</span>
              <span className="font-mono text-on-surface">{trx.id}</span>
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

            <div className="p-2 rounded bg-secondary-container/50 text-on-secondary-container text-center font-label-sm text-label-sm font-semibold mt-2">
              LUNAS - Pembayaran Terverifikasi Sistem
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
  const [activePeriod, setActivePeriod] = useState("6 Bulan");
  const [activeChartRange, setActiveChartRange] = useState("6 Bulan");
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
  const [chartDataState, setChartDataState] = useState(CHART_DATA);
  const [recapSummary, setRecapSummary] = useState(null);

  async function fetchRecap() {
    try {
      const res = await api.getFinanceRecap();
      if (res.data?.summary) setRecapSummary(res.data.summary);
      if (res.data?.chart_data?.length) setChartDataState(res.data.chart_data);
      if (Array.isArray(res.data?.transactions)) {
        setTransactionsList(
          res.data.transactions.map((t) => ({
            id: t.id,
            invoice: t.invoice_number || t.order_id,
            date: `${t.date}, ${t.time}`,
            name: t.user_name || "Penghuni",
            initials: (t.user_name || "P").slice(0, 2).toUpperCase(),
            unit: `Kamar ${t.room_code || "-"}`,
            unitShort: `Kamar ${t.room_code || "-"}`,
            amount: t.amount_formatted || `Rp ${Number(t.amount || 0).toLocaleString("id-ID")}`,
            bank: t.payment_channel || (t.payment_method === "manual" ? "Transfer Manual" : "Midtrans Snap"),
            type: t.status === "Menunggu Verifikasi" && t.payment_method === "manual" ? "manual" : "auto",
            status: t.status,
            proofUrl: t.payment_proof_url,
          }))
        );
      }
    } catch (err) {
      showToast(err.message || "Gagal memuat rekap keuangan.");
    }
  }

  useEffect(() => {
    fetchRecap();
  }, []);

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
  // RENDER GRAFIK SVG (Arus Kas Bar Chart)
  // ============================================================================
  const BAR_WIDTH = 46;
  const BAR_GAP = 105;
  const startX = 65;

  function renderChart() {
    return (
      <svg
        className="w-full h-full overflow-visible"
        fill="none"
        preserveAspectRatio="none"
        viewBox="0 0 700 240"
      >
        {/* Grid Lines */}
        {[
          { y: 30, label: "Rp 50M" },
          { y: 80, label: "Rp 40M" },
          { y: 130, label: "Rp 30M" },
          { y: 180, label: "Rp 20M" },
        ].map(({ y, label }) => (
          <g key={y}>
            <line
              className="text-surface-container-high"
              stroke="currentColor"
              strokeDasharray="4 4"
              strokeWidth="1"
              x1="0"
              x2="700"
              y1={y}
              y2={y}
            />
            <text className="fill-outline" fontSize="11" x="10" y={y - 4}>
              {label}
            </text>
          </g>
        ))}
        {/* Baseline */}
        <line
          className="text-surface-container-highest"
          stroke="currentColor"
          strokeWidth="1"
          x1="0"
          x2="700"
          y1="210"
          y2="210"
        />

        {/* Bars */}
        {chartDataState.map((bar, i) => {
          const x = startX + i * BAR_GAP;
          const cx = x + BAR_WIDTH / 2;
          return (
            <g key={bar.month} className="cursor-pointer">
              {bar.isActive && (
                <rect
                  fill="#008378"
                  height="20"
                  rx="4"
                  width="56"
                  x={x - 5}
                  y={bar.barY - 27}
                />
              )}
              {bar.isActive && (
                <text
                  fill="white"
                  fontSize="11"
                  fontWeight="bold"
                  textAnchor="middle"
                  x={cx}
                  y={bar.barY - 11}
                >
                  {bar.value}
                </text>
              )}
              {!bar.isActive && (
                <text
                  className="fill-outline"
                  fontSize="11"
                  textAnchor="middle"
                  x={cx}
                  y={bar.barY - 8}
                >
                  {bar.value}
                </text>
              )}
              <rect
                fill="#00685f"
                height={bar.barHeight}
                rx="6"
                width={BAR_WIDTH}
                x={x}
                y={bar.barY}
                className={
                  bar.isActive
                    ? "ring-2 ring-primary ring-offset-2 opacity-100"
                    : "opacity-100 hover:opacity-85 transition-all"
                }
              />
              <text
                className={
                  bar.isActive ? "fill-primary font-bold" : "fill-outline"
                }
                fontSize="12"
                fontWeight={bar.isActive ? "bold" : "normal"}
                textAnchor="middle"
                x={cx}
                y="230"
              >
                {bar.month}
              </text>
            </g>
          );
        })}
      </svg>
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
              KPI CARDS: TOTAL PENDAPATAN & PEMBAYARAN TERTUNGGAK
              ================================================================ */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-space-lg w-full">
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
                  <span className="font-headline-lg text-headline-lg text-on-surface">
                    Rp {Number(recapSummary?.total_income ?? 0).toLocaleString("id-ID")}
                  </span>
                </div>
              </div>
              <div className="mt-4 pt-3 flex items-center gap-2 text-secondary font-label-sm text-label-sm relative z-10">
                <Icon className="text-[16px]">calendar_month</Icon>
                <span>Periode: {activePeriod}</span>
              </div>
            </div>

            {/* Card 2: Pembayaran Tertunggak */}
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
                  <span className="font-headline-lg text-headline-lg text-error">
                    Rp {Number(recapSummary?.total_pending ?? 0).toLocaleString("id-ID")}
                  </span>
                </div>
              </div>
              <div className="mt-4 pt-3 flex items-center gap-2 relative z-10">
                <button
                  type="button"
                  onClick={() =>
                    showToast(
                      "Menampilkan filter tagihan tertunggak untuk Unit B04 dan C02."
                    )
                  }
                  className="flex items-center gap-1.5 text-error font-label-sm text-label-sm hover:underline"
                >
                  <Icon className="text-[15px]">filter_alt</Icon>
                  Lihat tagihan tertunggak
                </button>
              </div>
            </div>
          </div>

          {/* ================================================================
              GRAFIK TREN ARUS KAS 6 BULAN
              ================================================================ */}
          <div className="p-space-xl bg-surface-container-lowest rounded-xl shadow-sm flex flex-col w-full">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="font-headline-sm text-headline-sm text-on-surface">
                  Tren Arus Kas &amp; Pemasukan
                </h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  Grafik pendapatan bruto kost per bulan dari sewa kamar dan
                  fasilitas tambahan.
                </p>
              </div>

              {/* Toggle Rentang Grafik */}
              <div className="bg-surface-container-low p-1 rounded-xl flex items-center gap-1 border border-surface-container-highest shrink-0">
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

            {/* SVG Bar Chart */}
            <div className="w-full h-64 flex items-end">{renderChart()}</div>
          </div>

          {/* ================================================================
              TABEL MUTASI PEMBAYARAN MASUK
              ================================================================ */}
          <div className="bg-surface-container-lowest rounded-xl shadow-sm flex flex-col overflow-hidden">
            {/* Header Tabel */}
            <div className="p-space-lg flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-container-low">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary text-on-primary flex items-center justify-center shadow-sm">
                  <Icon className="text-[20px]">receipt_long</Icon>
                </div>
                <div>
                  <h2 className="font-headline-sm text-headline-sm text-on-surface">
                    Daftar Mutasi Pembayaran Masuk
                  </h2>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    Log otomatis dari payment gateway &amp; unggahan bukti
                    manual penghuni kost.
                  </p>
                </div>
              </div>

              {/* Filter Tabel */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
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
                    <th className="py-3 px-space-md text-right">Nominal</th>
                    <th className="py-3 px-space-md text-center">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="text-on-surface font-body-md text-body-md divide-y divide-surface-container-low/60">
                  {transactionsList.filter(
                    (trx) =>
                      !searchQuery.trim() ||
                      (trx.invoice || trx.id)
                        .toLowerCase()
                        .includes(searchQuery.trim().toLowerCase()) ||
                      trx.name
                        .toLowerCase()
                        .includes(searchQuery.trim().toLowerCase()) ||
                      trx.unit
                        .toLowerCase()
                        .includes(searchQuery.trim().toLowerCase())
                  ).map((trx, idx) => (
                    <tr
                      key={trx.id}
                      className={`hover:bg-surface-container-low/70 transition-colors ${
                        idx % 2 === 1 ? "bg-surface-container-low/30" : ""
                      }`}
                    >
                      {/* ID Transaksi */}
                      <td className="py-4 px-space-lg font-label-md text-label-md text-primary font-mono">
                        {trx.invoice || trx.id}
                      </td>

                      {/* Tanggal */}
                      <td className="py-4 px-space-md font-body-sm text-body-sm text-on-surface-variant whitespace-nowrap">
                        {trx.date}
                      </td>

                      {/* Penghuni */}
                      <td className="py-4 px-space-md">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-surface-container text-on-surface flex items-center justify-center font-bold text-xs shrink-0">
                            {trx.initials}
                          </div>
                          <p className="font-label-md text-label-md text-on-surface leading-tight">
                            {trx.name}
                          </p>
                        </div>
                      </td>

                      {/* Unit Kamar */}
                      <td className="py-4 px-space-md">
                        <span className="font-label-sm text-label-sm text-on-surface-variant bg-surface-container px-2.5 py-1 rounded-lg inline-block whitespace-nowrap">
                          {trx.unit}
                        </span>
                      </td>

                      {/* Nominal */}
                      <td className="py-4 px-space-md text-right font-label-md text-label-md font-mono text-on-surface whitespace-nowrap">
                        {trx.amount}
                      </td>

                      {/* Tindakan */}
                      <td className="py-4 px-space-md">
                        <div className="flex items-center justify-center gap-1">
                          {/* Tombol Lihat Kuitansi */}
                          <button
                            type="button"
                            title="Lihat Kuitansi"
                            onClick={() => setModalKuitansi(trx)}
                            className="p-2 rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-primary transition-all"
                          >
                            <Icon className="text-[18px]">receipt</Icon>
                          </button>

                          {/* Tombol Verifikasi (hanya untuk transaksi manual) */}
                          {trx.type === "manual" && (
                            <button
                              type="button"
                              title="Verifikasi Bukti Transfer"
                              onClick={() => setModalVerifikasi(trx)}
                              className="p-2 rounded-lg text-on-surface-variant hover:bg-secondary-container/50 hover:text-secondary transition-all"
                            >
                              <Icon className="text-[18px]">verified_user</Icon>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Footer Paginasi */}
            <div className="p-space-lg bg-surface-container-low flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <span className="font-body-sm text-body-sm text-on-surface-variant">
                Menampilkan{" "}
                <span className="font-bold text-on-surface">1 - 4</span> dari 24
                transaksi bulan ini
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={activePage === 1}
                  onClick={() => setActivePage((p) => Math.max(1, p - 1))}
                  className="p-2 rounded-lg bg-surface-container-lowest text-on-surface-variant hover:text-on-surface transition-all shadow-sm disabled:opacity-40"
                >
                  <Icon className="text-[18px]">chevron_left</Icon>
                </button>
                {[1, 2, 3].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setActivePage(num)}
                    className={`px-3 py-1 rounded-lg font-label-sm text-label-sm transition-all shadow-sm ${
                      activePage === num
                        ? "bg-primary text-on-primary"
                        : "bg-surface-container-lowest text-on-surface hover:bg-surface-container-high"
                    }`}
                  >
                    {num}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={activePage === 3}
                  onClick={() => setActivePage((p) => Math.min(3, p + 1))}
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
