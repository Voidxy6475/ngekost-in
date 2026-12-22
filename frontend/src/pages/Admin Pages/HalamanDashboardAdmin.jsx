import { useEffect, useRef, useState } from "react";
import { api } from "../../services/api";
import Icon from "../../components/Icon";
import NavbarAdmin from "../../components/NavbarAdmin";

// Data pemetaan 24 unit kamar per lantai untuk Visual Denah Okupansi Kamar
const FLOOR_PLANS = [
  {
    floorBadge: "LANTAI 3",
    subtitle: "Tipe Standar & Balkon View",
    rooms: [
      { code: "C01", status: "occupied", tenant: "Budi Santoso" },
      { code: "C02", status: "occupied", tenant: "Nadia Z." },
      { code: "C03", status: "available", price: "Rp 1.650.000/bln" },
      { code: "C04", status: "occupied", tenant: "Reza Kurnia" },
      { code: "C05", status: "available", price: "Rp 1.650.000/bln" },
      { code: "C06", status: "occupied", tenant: "Farhan Alif" },
      { code: "C07", status: "occupied", tenant: "Dewi Lestari" },
      { code: "C08", status: "occupied", tenant: "Gilang R." },
    ],
  },
  {
    floorBadge: "LANTAI 2",
    subtitle: "Tipe Deluxe AC Queen",
    rooms: [
      { code: "B01", status: "occupied", tenant: "Hendra Gunawan" },
      { code: "B02", status: "occupied", tenant: "Siti Sarah" },
      { code: "B03", status: "occupied", tenant: "Maya Putri" },
      { code: "B04", status: "occupied", tenant: "Dimas Aditya" },
      { code: "B05", status: "occupied", tenant: "Eko Prabowo" },
      { code: "B06", status: "available", price: "Rp 1.850.000/bln" },
      { code: "B07", status: "occupied", tenant: "Bayu Segara" },
      { code: "B08", status: "occupied", tenant: "Vina Melati" },
    ],
  },
  {
    floorBadge: "LANTAI 1",
    subtitle: "Tipe Eksekutif Luas",
    rooms: [
      { code: "A01", status: "maintenance", note: "Servis AC (Tiket #402)" },
      { code: "A02", status: "occupied", tenant: "Andi Wijaya" },
      { code: "A03", status: "occupied", tenant: "Rina Kusuma" },
      { code: "A04", status: "occupied", tenant: "Fajar Sidiq" },
      { code: "A05", status: "available", price: "Rp 2.100.000/bln" },
      { code: "A06", status: "occupied", tenant: "Taufik H." },
      { code: "A07", status: "occupied", tenant: "Lestari Anisa" },
      { code: "A08", status: "occupied", tenant: "Panji Saputra" },
    ],
  },
];

const CURRENT_MONTH_LABEL = new Date().toLocaleDateString("id-ID", {
  month: "long",
  year: "numeric",
});

// Pilihan periode bulan laporan dashboard
const PERIOD_OPTIONS = [
  `${CURRENT_MONTH_LABEL} (Bulan Berjalan)`,
  "Semua Periode",
];

/**
 * HalamanDashboardAdmin
 * Halaman Dashboard Utama Pemilik / Admin KostHub pada folder `src/pages/Admin Pages/`:
 * - Menggunakan komponen NavbarAdmin (sidebar & topbar admin)
 * - Menampilkan ringkasan KPI (Kapasitas Hunian, Okupansi, Penerimaan Sewa, Perbaikan)
 * - Menampilkan Visual Denah Okupansi 24 Kamar per lantai dengan pencarian & interaksi klik
 */
export default function HalamanDashboardAdmin({ onNavigate }) {
  // ==========================================================================
  // STATE DASHBOARD ADMIN
  // ==========================================================================
  const [selectedPeriod, setSelectedPeriod] = useState(PERIOD_OPTIONS[0]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRoomToast, setSelectedRoomToast] = useState(null);
  const [floorPlans, setFloorPlans] = useState([]);
  const [dashMetrics, setDashMetrics] = useState(null);
  const [loadingDash, setLoadingDash] = useState(true);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    setLoadingDash(true);
    api
      .getAdminDashboard()
      .then((res) => {
        if (Array.isArray(res.data?.floor_plans)) setFloorPlans(res.data.floor_plans);
        if (res.data?.metrics) setDashMetrics(res.data.metrics);
      })
      .catch(() => {})
      .finally(() => setLoadingDash(false));
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Menampilkan informasi singkat unit saat kartu denah kamar diklik
  function handleRoomClick(room) {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }

    let detail = "";
    if (room.status === "occupied") {
      detail = `Dihuni oleh ${room.tenant}`;
    } else if (room.status === "available") {
      detail = `Tersedia siap huni (${room.price})`;
    } else {
      detail = `Dalam perbaikan: ${room.note}`;
    }

    setSelectedRoomToast({ code: room.code, detail });
    toastTimerRef.current = setTimeout(() => {
      setSelectedRoomToast(null);
    }, 3000);
  }

  // Mengecek apakah unit kamar cocok dengan kata kunci pencarian di topbar
  function isRoomMatched(room) {
    const keyword = searchQuery.trim().toLowerCase();
    if (!keyword) return true;
    const matchCode = room.code.toLowerCase().includes(keyword);
    const matchTenant = (room.tenant || "").toLowerCase().includes(keyword);
    const matchNote = (room.note || "").toLowerCase().includes(keyword);
    return matchCode || matchTenant || matchNote;
  }

  // Merender satu kartu unit kamar pada denah okupansi sesuai statusnya
  function renderRoomTile(room) {
    const matched = isRoomMatched(room);
    const dimClass = matched ? "opacity-100" : "opacity-35";

    if (room.status === "available") {
      return (
        <button
          key={room.code}
          type="button"
          onClick={() => handleRoomClick(room)}
          className={`p-3 rounded-xl bg-emerald-50/70 hover:bg-emerald-100/60 transition-all flex flex-col justify-between min-h-[96px] text-left cursor-pointer group shadow-sm border border-emerald-200 ${dimClass}`}
        >
          <div className="flex items-center justify-between w-full">
            <span className="font-headline-sm text-headline-sm text-emerald-800 font-bold">
              {room.code}
            </span>
            <span className="w-2 h-2 rounded-full bg-[#16a34a]" />
          </div>
          <div className="mt-2 w-full">
            <span className="inline-block px-1.5 py-0.5 rounded text-label-sm font-bold bg-emerald-100 text-emerald-800">
              Kosong
            </span>
            <p className="font-body-sm text-body-sm text-emerald-700 mt-0.5">
              {room.price}
            </p>
          </div>
        </button>
      );
    }

    if (room.status === "maintenance") {
      return (
        <button
          key={room.code}
          type="button"
          onClick={() => handleRoomClick(room)}
          className={`p-3 rounded-xl bg-rose-50/80 hover:bg-rose-100/70 transition-all flex flex-col justify-between min-h-[96px] text-left cursor-pointer group shadow-sm border border-rose-200 ${dimClass}`}
        >
          <div className="flex items-center justify-between w-full">
            <span className="font-headline-sm text-headline-sm text-rose-700 font-bold">
              {room.code}
            </span>
            <div className="flex items-center gap-1">
              <Icon className="text-[18px] text-rose-600">build</Icon>
              <span className="w-2 h-2 rounded-full bg-[#dc2626]" />
            </div>
          </div>
          <div className="mt-2 w-full">
            <span className="inline-block px-1.5 py-0.5 rounded text-label-sm font-bold bg-rose-100 text-rose-700 border border-rose-200">
              Perbaikan
            </span>
            <p className="font-body-sm text-body-sm text-rose-600 mt-0.5 truncate">
              {room.note}
            </p>
          </div>
        </button>
      );
    }

    return (
      <button
        key={room.code}
        type="button"
        onClick={() => handleRoomClick(room)}
        className={`p-3 rounded-xl bg-surface-container-low hover:bg-surface-container-high transition-all flex flex-col justify-between min-h-[96px] text-left cursor-pointer group shadow-sm border border-blue-100 ${dimClass}`}
      >
        <div className="flex items-center justify-between w-full">
          <span className="font-headline-sm text-headline-sm text-on-surface font-bold">
            {room.code}
          </span>
          <span className="w-2 h-2 rounded-full bg-[#2563eb]" />
        </div>
        <div className="mt-2 w-full">
          <p className="font-label-sm text-label-sm text-on-surface truncate font-semibold">
            {room.tenant}
          </p>
          <span className="inline-block px-1.5 py-0.5 rounded text-label-sm font-semibold bg-blue-50 text-blue-700 border border-blue-200 mt-0.5">
            Terisi
          </span>
        </div>
      </button>
    );
  }

  return (
    <NavbarAdmin
      activePage="admin-dashboard"
      onNavigate={onNavigate}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
    >
      <div className="flex flex-col w-full">
        {/* ==================================================================
            HEADER BANNER PENGELOLAAN PROPERTI & FILTER PERIODE
            ================================================================== */}
        <div className="px-margin md:px-space-xl pt-6 pb-2">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-container-lowest p-space-lg rounded-xl shadow-sm">
            <div className="flex flex-col">
              <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">
                Pengelolaan Properti NgeKost-In
              </h1>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Monitoring real-time hunian, alur kas penerimaan sewa, serta
                eskalasi servis unit.
              </p>
            </div>

            {/* Kontrol Pilih Periode Bulan */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-2 bg-surface-container-low px-3 py-2 rounded-xl">
                <Icon className="text-[18px] text-on-surface-variant">
                  calendar_month
                </Icon>
                <select
                  aria-label="Pilih periode bulan laporan"
                  value={selectedPeriod}
                  onChange={(e) => setSelectedPeriod(e.target.value)}
                  className="bg-transparent font-label-md text-label-md text-on-surface outline-none cursor-pointer"
                >
                  {PERIOD_OPTIONS.map((period) => (
                    <option key={period} value={period}>
                      {period}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* ==================================================================
            SEKSI 1: KARTU METRIK RINGKASAN KPI (4 KARTU)
            ================================================================== */}
        <div className="px-margin md:px-space-xl py-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-desktop">
          {/* Kartu 1: Kapasitas Hunian */}
          <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm hover:shadow-md transition-shadow relative overflow-hidden flex flex-col justify-between">
            <div className="absolute -right-4 -top-4 w-24 h-24 bg-surface-container-low rounded-full opacity-60 pointer-events-none" />
            <div className="flex items-start justify-between relative z-10">
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
                  Kapasitas Hunian
                </span>
                <div className="flex items-baseline gap-2 mt-2">
                  <span className="font-display-lg text-display-lg text-on-surface leading-none">
                    {dashMetrics ? dashMetrics.total_rooms : 0}
                  </span>
                  <span className="font-label-md text-label-md text-on-surface-variant">
                    Kamar
                  </span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-surface-container-low text-primary flex items-center justify-center">
                <Icon className="text-[22px]">meeting_room</Icon>
              </div>
            </div>
            <div className="mt-4 pt-3 text-body-sm text-on-surface-variant relative z-10">
              {floorPlans.length} Lantai Operasional Aktif
            </div>
          </div>

          {/* Kartu 2: Tingkat Okupansi */}
          <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm hover:shadow-md transition-shadow relative overflow-hidden flex flex-col justify-between">
            <div className="flex items-start justify-between">
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
                  Tingkat Okupansi
                </span>
                <div className="flex items-baseline gap-2 mt-2">
                  <span className="font-display-lg text-display-lg text-primary leading-none">
                    {dashMetrics ? `${dashMetrics.occupancy_rate}%` : "0%"}
                  </span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-secondary-container/30 text-secondary flex items-center justify-center">
                <Icon className="text-[22px]">pie_chart</Icon>
              </div>
            </div>
            <div className="mt-4 flex flex-col gap-2">
              <div className="w-full bg-surface-container-high h-2 rounded-full overflow-hidden">
                <div
                  className="bg-primary h-full rounded-full transition-all duration-500"
                  style={{ width: `${dashMetrics ? dashMetrics.occupancy_rate : 0}%` }}
                />
              </div>
              <span className="font-label-sm text-label-sm text-on-surface-variant">
                {dashMetrics
                  ? `${dashMetrics.occupied_rooms} Terisi • ${dashMetrics.available_rooms} Kosong • ${dashMetrics.maintenance_rooms} Perbaikan`
                  : "Memuat data okupansi..."}
              </span>
            </div>
          </div>

          {/* Kartu 3: Penerimaan Sewa */}
          <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm hover:shadow-md transition-shadow relative overflow-hidden flex flex-col justify-between">
            <div className="flex items-start justify-between">
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
                  Penerimaan Sewa
                </span>
                <div className="flex items-baseline gap-1 mt-2">
                  <span className="font-label-md text-label-md text-on-surface-variant">
                    Rp
                  </span>
                  <span className="font-headline-lg text-headline-lg text-on-surface font-bold leading-none">
                    {dashMetrics
                      ? Number(dashMetrics.total_revenue || 0).toLocaleString("id-ID")
                      : "0"}
                  </span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-tertiary/10 text-tertiary flex items-center justify-center">
                <Icon className="text-[22px]">account_balance_wallet</Icon>
              </div>
            </div>
            <div className="mt-4 pt-3 text-body-sm text-secondary font-semibold">
              {selectedPeriod}
            </div>
          </div>

          {/* Kartu 4: Perlu Tindakan Perbaikan */}
          <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm hover:shadow-md transition-shadow relative overflow-hidden flex flex-col justify-between">
            <div className="flex items-start justify-between">
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm text-error uppercase tracking-wider font-bold">
                  Perlu Tindakan Perbaikan
                </span>
                <div className="flex items-baseline gap-2 mt-2">
                  <span className="font-display-lg text-display-lg text-error leading-none">
                    {dashMetrics ? dashMetrics.active_reports : 0}
                  </span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-error-container text-on-error-container flex items-center justify-center">
                <Icon className="text-[22px]">priority_high</Icon>
              </div>
            </div>
            <div className="mt-4 pt-2 text-body-sm text-on-surface-variant">
              Tiket prioritas menunggu tindak lanjut
            </div>
          </div>
        </div>

        {/* ==================================================================
            SEKSI 2: VISUAL DENAH OKUPANSI KAMAR (24 UNIT / 3 LANTAI)
            ================================================================== */}
        <div className="px-margin md:px-space-xl py-4 pb-12">
          <div className="bg-surface-container-lowest p-space-lg rounded-xl shadow-sm">
            {/* Header & Legenda Status Kamar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between pb-6 gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Icon className="text-primary text-[22px]">domain</Icon>
                  <h2 className="font-headline-sm text-headline-sm text-on-surface">
                    Visual Denah Okupansi Kamar
                  </h2>
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                  Pemetaan fisik {dashMetrics ? dashMetrics.total_rooms : 0} unit
                  kost NgeKost-In berdasarkan lantai dan status teraktual dari
                  database.
                </p>
              </div>

              {/* Pill Legenda Status */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-blue-800 font-label-sm text-label-sm border border-blue-200">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#2563eb]" />{" "}
                  Terisi
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 font-label-sm text-label-sm border border-emerald-200">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#16a34a]" />{" "}
                  Kosong (Tersedia)
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 text-rose-800 font-label-sm text-label-sm border border-rose-200">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#dc2626]" />{" "}
                  Perbaikan
                </div>
              </div>
            </div>

            {/* Grid Denah Per Lantai */}
            {loadingDash ? (
              <div className="py-12 text-center text-on-surface-variant text-sm">
                Memuat denah okupansi kamar...
              </div>
            ) : floorPlans.length === 0 ? (
              <div className="py-12 text-center text-on-surface-variant text-sm">
                Belum ada data kamar di database.
              </div>
            ) : (
              <div className="flex flex-col gap-6">
                {floorPlans.map((floor) => (
                  <div key={floor.floorBadge} className="flex flex-col gap-3">
                    <div className="flex items-center gap-3">
                      <span className="px-2.5 py-0.5 bg-surface-container text-primary rounded font-label-sm text-label-sm tracking-wide">
                        {floor.floorBadge}
                      </span>
                      <div className="h-[1px] flex-1 bg-surface-container" />
                      <span className="font-label-sm text-label-sm text-on-surface-variant">
                        {floor.subtitle}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-3">
                      {floor.rooms.map((room) => renderRoomTile(room))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Toast Informasi Unit Saat Kartu Denah Diklik */}
      {selectedRoomToast && (
        <div
          role="status"
          className="fixed bottom-6 left-6 lg:left-72 z-50 bg-inverse-surface text-inverse-on-surface px-space-md py-3 rounded-xl shadow-xl flex items-center gap-space-sm"
        >
          <Icon className="text-secondary-fixed text-[20px]">meeting_room</Icon>
          <div className="flex flex-col">
            <span className="font-label-md text-label-md font-bold">
              Kamar {selectedRoomToast.code}
            </span>
            <span className="font-body-sm text-body-sm opacity-90">
              {selectedRoomToast.detail}
            </span>
          </div>
        </div>
      )}
    </NavbarAdmin>
  );
}
