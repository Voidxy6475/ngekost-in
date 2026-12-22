import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../../services/api";
import Icon from "../../components/Icon";
import NavbarAdmin from "../../components/NavbarAdmin";

// Data daftar penghuni terdaftar pada portal admin
const INITIAL_TENANTS = [
  {
    id: "dimas",
    name: "Dimas Setiawan",
    initials: "DS",
    avatar:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBZ0BTXr2bu-zG9ry4F5MV7IgqnU7EFyLu9K2wreAgPXVTtLsRj-B0zpPe7VCQ6SC6phvvqKExId6IzKCl1819JGIb_CtZHXm513myAPzkeprimN_USmaquz5_pC4H0n4YJd7UGQ5lp9D54ahZsHtYAVocM1GqhtSaSFEEIxkWtl5As4uiXaql4OaMXw9pqp_t90YT0i_kNoYrruBYenD-YZhYJM4EjwC7L1RcAT9c",
    subtitle: "Karyawan Swasta • Jakarta",
    unit: "Unit A01",
    unitType: "Tipe Deluxe (Lt. 1)",
    phoneDisplay: "0812-7789-2041",
    waNumber: "6281277892041",
    startDate: "15 Jul 2024",
    endDate: "s/d 15 Jul 2025",
    remainingDays: "48 Hari",
    remainingIcon: "timelapse",
    remainingHighlight: true,
    status: "Aktif",
    ktpStatus: "Verified",
  },
  {
    id: "nabila",
    name: "Nabila Annisa",
    initials: "NA",
    avatar:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuAYiV9VMwY4BFY8r49L2NRD-sayfgk02rXAhUdTP-KjY-w_t8gKTS4I1kWlMfnLZu_UYWpDvo1fOzYHUSxP3WlM9Be6hI4kbpswGTypQq42Yc8LiN6ZKMlBP5SUWfjF4PHpIlq_Xgg8KovVptmSy4PJrXW2wUuBWkVdmjDlCb25Jin00cDuTvB6inqdGkSBxsHu7rhqn5m92uppdkuZCuFeZCDteCam0-lvLd5EXuE",
    subtitle: "Mahasiswi Magister • Bandung",
    unit: "Unit B04",
    unitType: "Tipe Superior (Lt. 2)",
    phoneDisplay: "0813-9081-3321",
    waNumber: "6281390813321",
    startDate: "01 Sep 2024",
    endDate: "s/d 01 Sep 2025",
    remainingDays: "96 Hari",
    remainingIcon: "schedule",
    remainingHighlight: false,
    status: "Aktif",
    ktpStatus: "Verified",
  },
  {
    id: "raka",
    name: "Raka Pratama",
    initials: "RP",
    avatar:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuAC04zWtoKh13lSsgp56BA75P8afQfS9etCsDLBUyG1xwAFH8SsXAGafUfXEAFsxxWAYSF1IWBGEM0Gz08SznA047zQYOwnBuHFrUH813UQ1L1ISAsBPIHoVMaGHo10uH6zAzgxrY9SpJP2-BnbDxi9dLWoHKi_YxGPc8z_2rx83_mF1x-9SB5frf2YryEBK-GSlsWCrAOHQZRq0LjoL19jrTczbmRX3c7zEj1SGXc",
    subtitle: "Software Engineer • Bandung",
    unit: "Unit A05",
    unitType: "Tipe Deluxe (Lt. 1)",
    phoneDisplay: "0811-3422-9900",
    waNumber: "6281134229900",
    startDate: "10 Nov 2024",
    endDate: "s/d 10 Nov 2025",
    remainingDays: "45 Hari",
    remainingIcon: "timelapse",
    remainingHighlight: true,
    status: "Aktif",
    ktpStatus: "Verified",
  },
  {
    id: "andi",
    name: "Andi Ramadhan",
    initials: "AR",
    avatarBg: "bg-tertiary-fixed text-on-tertiary-fixed",
    subtitle: "Freelancer Desainer • Surabaya",
    unit: "Unit C02",
    unitType: "Tipe Standard (Lt. 3)",
    phoneDisplay: "0852-1123-8812",
    waNumber: "6285211238812",
    startDate: "01 Jan 2024",
    endDate: "s/d 31 Des 2024",
    remainingDays: "210 Hari",
    remainingIcon: "timelapse",
    remainingHighlight: true,
    status: "Aktif",
    ktpStatus: "Verified",
  },
  {
    id: "siti",
    name: "Siti Lestari",
    initials: "SL",
    avatarBg: "bg-surface-variant text-on-surface",
    subtitle: "Bidan Klinik • Semarang",
    unit: "Unit B02",
    unitType: "Tipe Superior (Lt. 2)",
    phoneDisplay: "0819-3329-8711",
    waNumber: "6281933298711",
    startDate: "15 Feb 2024",
    endDate: "s/d 15 Feb 2025",
    remainingDays: "130 Hari",
    remainingIcon: "timelapse",
    remainingHighlight: true,
    status: "Aktif",
    ktpStatus: "Pending Review",
  },
];

/**
 * HalamanManajemenPenghuni
 * Halaman Manajemen Data Penghuni & Legalitas Kontrak pada folder `src/pages/Admin Pages/`:
 * - Menggunakan komponen NavbarAdmin (sidebar & topbar admin)
 * - Menampilkan metrik KPI penghuni, validitas legalitas (donut SVG), dan rata durasi sewa
 * - Menyediakan filter status, pencarian real-time, tabel data penghuni, dan modal detail/verifikasi KTP
 */
export default function HalamanManajemenPenghuni({ onNavigate }) {
  // ==========================================================================
  // STATE DATA PENGHUNI, PENCARIAN & MODAL DETAIL
  // ==========================================================================
  const [tenants, setTenants] = useState([]);
  const [tenantMeta, setTenantMeta] = useState({
    total: 0,
    active: 0,
    verified_ktp: 0,
    pending_ktp: 0,
    verification_percent: 0,
  });
  const [statusFilter, setStatusFilter] = useState("all"); // "all" | "active"
  const [ktpFilter, setKtpFilter] = useState("all"); // "all" | "Verified" | "Pending Review"
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTenant, setSelectedTenant] = useState(null);
  const [activePageNum, setActivePageNum] = useState(1);

  const [toast, setToast] = useState("");
  const toastTimerRef = useRef(null);

  async function fetchTenants() {
    try {
      const res = await api.getAdminUsers();
      if (res.meta) setTenantMeta(res.meta);
      const mapped = (res.data || []).map((u) => ({
        id: u.id,
        name: u.name,
        initials: u.initials || (u.name || "P").slice(0, 2).toUpperCase(),
        avatar: u.avatar_url || null,
        avatarBg: "bg-tertiary-fixed text-on-tertiary-fixed",
        subtitle: u.occupation || u.email,
        unit: u.unit || "Belum ada unit",
        unitType: u.unit_type || "-",
        phoneDisplay: u.phone_display || u.phone || "-",
        waNumber: u.wa_number || "",
        startDate: u.start_date || "-",
        endDate: u.end_date || "-",
        remainingDays: u.remaining_days || "-",
        remainingIcon: "timelapse",
        remainingHighlight: true,
        status: u.status || "Aktif",
        ktpStatus: u.ktp_status || "Pending Review",
        idCardUrl: u.id_card_url || null,
        email: u.email,
      }));
      setTenants(mapped);
    } catch (err) {
      showToast(err.message || "Gagal memuat data penghuni.");
    }
  }

  useEffect(() => {
    fetchTenants();
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Menampilkan notifikasi toast singkat
  function showToast(message) {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast(message);
    toastTimerRef.current = setTimeout(() => {
      setToast("");
    }, 3000);
  }

  // Menyaring daftar penghuni berdasarkan filter status, status KTP, dan kata kunci pencarian
  const filteredTenants = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return tenants.filter((tenant) => {
      const matchStatus =
        statusFilter === "all" || tenant.status === "Aktif";
      const matchKtp =
        ktpFilter === "all" || tenant.ktpStatus === ktpFilter;
      const matchSearch =
        !query ||
        tenant.name.toLowerCase().includes(query) ||
        tenant.unit.toLowerCase().includes(query) ||
        tenant.phoneDisplay.toLowerCase().includes(query) ||
        tenant.subtitle.toLowerCase().includes(query);

      return matchStatus && matchKtp && matchSearch;
    });
  }, [tenants, statusFilter, ktpFilter, searchQuery]);

  const ITEMS_PER_PAGE = 10;
  const totalPages = Math.max(1, Math.ceil(filteredTenants.length / ITEMS_PER_PAGE));
  const safePage = Math.min(activePageNum, totalPages);
  const paginatedTenants = filteredTenants.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );
  const pageStart = filteredTenants.length === 0 ? 0 : (safePage - 1) * ITEMS_PER_PAGE + 1;
  const pageEnd = Math.min(safePage * ITEMS_PER_PAGE, filteredTenants.length);

  useEffect(() => {
    setActivePageNum(1);
  }, [statusFilter, ktpFilter, searchQuery]);

  // Menandai KTP penghuni sebagai Verified di MongoDB
  async function handleVerifyKtp(tenantId) {
    try {
      await api.verifyUserKtp(tenantId, "Verified");
      setTenants((prev) =>
        prev.map((t) =>
          t.id === tenantId ? { ...t, ktpStatus: "Verified" } : t
        )
      );
      setSelectedTenant((prev) =>
        prev && prev.id === tenantId ? { ...prev, ktpStatus: "Verified" } : prev
      );
      showToast("Legalitas KTP penghuni berhasil diverifikasi.");
    } catch (err) {
      showToast(err.message || "Gagal memverifikasi KTP.");
    }
  }

  // Mengganti filter lanjutan KTP secara bergiliran (Semua -> Pending Review -> Verified)
  function handleCycleKtpFilter() {
    if (ktpFilter === "all") {
      setKtpFilter("Pending Review");
      showToast("Menampilkan penghuni dengan KTP Pending Review.");
    } else if (ktpFilter === "Pending Review") {
      setKtpFilter("Verified");
      showToast("Menampilkan penghuni dengan KTP Verified.");
    } else {
      setKtpFilter("all");
      showToast("Menampilkan semua status legalitas KTP.");
    }
  }

  return (
    <NavbarAdmin
      activePage="admin-penghuni"
      onNavigate={onNavigate}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
    >
      <div className="flex flex-col w-full">
        <div className="px-margin md:px-space-xl py-space-lg flex flex-col gap-space-lg">
          {/* ================================================================
              HEADER HALAMAN & TOMBOL EKSPOR DATA
              ================================================================ */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-space-md">
            <div className="flex flex-col gap-1">
              <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">
                Manajemen Data Penghuni &amp; Legalitas Kontrak
              </h1>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Kendali terpusat identitas penyewa, riwayat durasi sewa,
                validasi berkas identitas, dan eskalasi tagihan.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() =>
                  showToast(`Rekap data ${tenantMeta.total} penghuni siap diekspor ke Excel/PDF.`)
                }
                className="flex items-center gap-2 px-space-md py-2.5 rounded-xl bg-surface-container text-on-surface font-label-lg text-label-lg shadow-sm hover:bg-surface-container-high transition-all active:scale-[0.98]"
              >
                <Icon className="text-[19px]">file_download</Icon>
                <span>Ekspor Data (Excel/PDF)</span>
              </button>
            </div>
          </div>

          {/* ================================================================
              RIBBON METRIK KPI PENGHUNI (3 KARTU)
              ================================================================ */}
          <div className="grid grid-cols-1 gap-space-md md:grid-cols-3">
            {/* KPI 1: Total Penghuni */}
            <div className="p-space-md rounded-2xl bg-surface-container-lowest shadow-sm flex items-center justify-between">
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
                  Total Penghuni
                </span>
                <span className="font-display-lg text-display-lg text-on-surface mt-1">
                  {tenantMeta.total}
                </span>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-surface-container flex items-center justify-center text-primary">
                <Icon className="text-[26px]">groups</Icon>
              </div>
            </div>

            {/* KPI 2: Validitas Legalitas dengan Micro SVG Donut */}
            <div className="p-space-md rounded-2xl bg-surface-container-lowest shadow-sm flex items-center justify-between">
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
                  Validitas Legalitas
                </span>
                <span className="font-display-lg text-display-lg text-on-surface mt-1">
                  {tenantMeta.verification_percent}%
                </span>
              </div>
              <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
                <svg className="w-12 h-12 -rotate-90" viewBox="0 0 36 36">
                  <path
                    className="text-surface-container-high"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3.5"
                  />
                  <path
                    className="text-secondary"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="currentColor"
                    strokeDasharray={`${tenantMeta.verification_percent}, 100`}
                    strokeLinecap="round"
                    strokeWidth="3.5"
                  />
                </svg>
                <span className="absolute font-label-sm text-label-sm text-secondary font-bold">
                  {tenantMeta.verification_percent}
                </span>
              </div>
            </div>

            {/* KPI 3: KTP Menunggu Verifikasi */}
            <div className="p-space-md rounded-2xl bg-surface-container-lowest shadow-sm flex items-center justify-between">
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
                  Menunggu Verifikasi KTP
                </span>
                <span className="font-display-lg text-display-lg text-on-surface mt-1">
                  {tenantMeta.pending_ktp}{" "}
                  <span className="font-headline-sm text-headline-sm text-on-surface-variant">
                    Akun
                  </span>
                </span>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-tertiary-fixed/30 flex items-center justify-center text-tertiary">
                <Icon className="text-[26px]">badge</Icon>
              </div>
            </div>
          </div>

          {/* ================================================================
              BAR KONTROL FILTER & PENCARIAN
              ================================================================ */}
          <div className="bg-surface-container-lowest p-space-md rounded-2xl shadow-sm flex flex-col gap-space-md">
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-space-md">
              {/* Pill Filter Status Penghuni */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
                <button
                  type="button"
                  onClick={() => setStatusFilter("all")}
                  className={`px-4 py-2 rounded-xl font-label-sm text-label-sm whitespace-nowrap transition-colors ${
                    statusFilter === "all"
                      ? "bg-secondary-container text-on-secondary-container shadow-sm"
                      : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
                  }`}
                >
                  Semua ({tenantMeta.total})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter("active")}
                  className={`px-4 py-2 rounded-xl font-label-sm text-label-sm whitespace-nowrap transition-colors ${
                    statusFilter === "active"
                      ? "bg-secondary-container text-on-secondary-container shadow-sm"
                      : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
                  }`}
                >
                  Penghuni Aktif ({tenantMeta.active})
                </button>
                {ktpFilter !== "all" && (
                  <span className="px-3 py-1.5 rounded-xl bg-primary-fixed text-on-primary-fixed font-label-sm text-label-sm whitespace-nowrap">
                    KTP: {ktpFilter}
                  </span>
                )}
              </div>

              {/* Input Pencarian Terintegrasi & Tombol Filter KTP */}
              <div className="flex items-center gap-2 shrink-0">
                <div className="flex items-center gap-2 bg-surface-container-low px-3 py-2 rounded-xl w-full sm:w-72">
                  <Icon className="text-[20px] text-outline">search</Icon>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama, unit, no telepon..."
                    className="bg-transparent border-none text-body-sm font-body-sm focus:outline-none w-full text-on-surface placeholder:text-outline"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleCycleKtpFilter}
                  title="Filter Lanjutan (Status KTP)"
                  className="p-2 rounded-xl bg-surface-container-low hover:bg-surface-container text-on-surface-variant transition-colors"
                >
                  <Icon className="text-[20px]">tune</Icon>
                </button>
              </div>
            </div>
          </div>

          {/* ================================================================
              TABEL DATA UTAMA PENGHUNI
              ================================================================ */}
          <div className="bg-surface-container-lowest rounded-2xl shadow-sm overflow-hidden flex flex-col">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider">
                    <th className="py-3.5 px-space-md font-semibold">
                      Profil &amp; Nama Penghuni
                    </th>
                    <th className="py-3.5 px-space-md font-semibold">
                      Unit Kamar
                    </th>
                    <th className="py-3.5 px-space-md font-semibold">
                      Kontak WhatsApp
                    </th>
                    <th className="py-3.5 px-space-md font-semibold">
                      Periode Sewa
                    </th>
                    <th className="py-3.5 px-space-md font-semibold">
                      Sisa Waktu
                    </th>
                    <th className="py-3.5 px-space-md font-semibold">
                      Status Penghuni
                    </th>
                    <th className="py-3.5 px-space-md font-semibold">
                      Legalitas KTP
                    </th>
                    <th className="py-3.5 px-space-md font-semibold text-center">
                      Tindakan
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-container-low/60">
                  {paginatedTenants.length > 0 ? (
                    paginatedTenants.map((tenant) => (
                      <tr
                        key={tenant.id}
                        className="hover:bg-surface-container-low/60 transition-colors"
                      >
                        {/* Profil & Nama Penghuni */}
                        <td className="py-4 px-space-md">
                          <div className="flex items-center gap-3">
                            <div className="relative shrink-0">
                              {tenant.avatar ? (
                                <img
                                  src={tenant.avatar}
                                  alt={tenant.name}
                                  className="w-10 h-10 rounded-full object-cover"
                                />
                              ) : (
                                <div
                                  className={`w-10 h-10 rounded-full flex items-center justify-center font-bold font-label-lg text-label-lg ${tenant.avatarBg}`}
                                >
                                  {tenant.initials}
                                </div>
                              )}
                              <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-secondary ring-2 ring-surface-container-lowest" />
                            </div>
                            <div className="flex flex-col min-w-0">
                              <span className="font-label-lg text-label-lg text-on-surface truncate">
                                {tenant.name}
                              </span>
                              <span className="font-body-sm text-body-sm text-on-surface-variant truncate">
                                {tenant.subtitle}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Unit Kamar */}
                        <td className="py-4 px-space-md">
                          <div className="flex flex-col">
                            <span className="font-label-lg text-label-lg text-on-surface">
                              {tenant.unit}
                            </span>
                            <span className="font-body-sm text-body-sm text-on-surface-variant">
                              {tenant.unitType}
                            </span>
                          </div>
                        </td>

                        {/* Kontak WhatsApp */}
                        <td className="py-4 px-space-md">
                          <a
                            href={`https://wa.me/${tenant.waNumber}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-secondary font-label-md text-label-md hover:underline"
                          >
                            <Icon className="text-[17px]">chat</Icon>
                            <span>{tenant.phoneDisplay}</span>
                          </a>
                        </td>

                        {/* Periode Sewa */}
                        <td className="py-4 px-space-md">
                          <div className="flex flex-col font-body-sm text-body-sm text-on-surface">
                            <span>{tenant.startDate}</span>
                            <span className="text-on-surface-variant">
                              {tenant.endDate}
                            </span>
                          </div>
                        </td>

                        {/* Sisa Waktu */}
                        <td className="py-4 px-space-md">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-label-sm text-label-sm font-semibold ${
                              tenant.remainingHighlight
                                ? "bg-surface-container text-primary"
                                : "bg-surface-container-low text-on-surface-variant"
                            }`}
                          >
                            <Icon className="text-[14px]">
                              {tenant.remainingIcon}
                            </Icon>{" "}
                            {tenant.remainingDays}
                          </span>
                        </td>

                        {/* Status Penghuni */}
                        <td className="py-4 px-space-md">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container font-label-sm text-label-sm">
                            <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
                            {tenant.status}
                          </span>
                        </td>

                        {/* Legalitas KTP */}
                        <td className="py-4 px-space-md">
                          {tenant.ktpStatus === "Verified" ? (
                            <div className="inline-flex items-center gap-1 text-primary font-label-sm text-label-sm bg-primary-fixed/40 px-2.5 py-1 rounded-full">
                              <span
                                className="material-symbols-outlined text-[16px] text-primary"
                                style={{ fontVariationSettings: "'FILL' 1" }}
                              >
                                verified
                              </span>
                              <span>Verified</span>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1 text-on-surface-variant font-label-sm text-label-sm bg-surface-container-high px-2.5 py-1 rounded-full">
                              <Icon className="text-[16px] text-outline">
                                pending_actions
                              </Icon>
                              <span>Pending Review</span>
                            </div>
                          )}
                        </td>

                        {/* Tombol Tindakan (Detail Profil) */}
                        <td className="py-4 px-space-md text-center">
                          <div className="inline-flex items-center justify-center">
                            <button
                              type="button"
                              title="Detail Profil"
                              onClick={() => setSelectedTenant(tenant)}
                              className="p-2 rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-primary transition-all"
                            >
                              <Icon className="text-[20px]">visibility</Icon>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={8}
                        className="py-10 text-center font-body-md text-body-md text-on-surface-variant"
                      >
                        Tidak ada data penghuni yang sesuai dengan pencarian
                        Anda.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Bar Paginasi Tabel (Maks. 10 data/halaman) */}
            <div className="px-space-md py-3 bg-surface-container-low flex items-center justify-between">
              <span className="font-body-sm text-body-sm text-on-surface-variant">
                Menampilkan {pageStart}–{pageEnd} dari {filteredTenants.length}{" "}
                penghuni terdaftar
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={safePage === 1}
                  onClick={() =>
                    setActivePageNum((prev) => Math.max(1, prev - 1))
                  }
                  className="p-1.5 rounded-lg text-outline hover:bg-surface-container disabled:opacity-40"
                >
                  <Icon className="text-[20px]">chevron_left</Icon>
                </button>
                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                  (num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setActivePageNum(num)}
                      className={`w-8 h-8 rounded-lg font-label-sm text-label-sm flex items-center justify-center ${
                        safePage === num
                          ? "bg-primary text-on-primary font-bold"
                          : "text-on-surface-variant hover:bg-surface-container"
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
                    setActivePageNum((prev) => Math.min(totalPages, prev + 1))
                  }
                  className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container disabled:opacity-40"
                >
                  <Icon className="text-[20px]">chevron_right</Icon>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ====================================================================
          MODAL DETAIL PROFIL PENGHUNI & VERIFIKASI KTP
          ==================================================================== */}
      {selectedTenant && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-surface/40 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedTenant(null);
          }}
        >
          <div className="bg-surface-container-lowest w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden">
            <div className="bg-primary text-on-primary px-space-lg py-space-md flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Icon className="text-[22px]">badge</Icon>
                <span className="font-label-lg text-label-lg font-bold">
                  Detail Penghuni — {selectedTenant.unit}
                </span>
              </div>
              <button
                type="button"
                aria-label="Tutup detail penghuni"
                onClick={() => setSelectedTenant(null)}
                className="text-on-primary hover:bg-on-primary/20 rounded-lg p-1 transition-colors"
              >
                <Icon className="text-[20px]">close</Icon>
              </button>
            </div>

            <div className="p-space-lg space-y-space-md">
              <div className="flex items-center gap-space-md">
                {selectedTenant.avatar ? (
                  <img
                    src={selectedTenant.avatar}
                    alt={selectedTenant.name}
                    className="w-14 h-14 rounded-full object-cover"
                  />
                ) : (
                  <div
                    className={`w-14 h-14 rounded-full flex items-center justify-center font-bold font-headline-sm text-headline-sm ${selectedTenant.avatarBg}`}
                  >
                    {selectedTenant.initials}
                  </div>
                )}
                <div>
                  <h3 className="font-headline-sm text-headline-sm text-on-surface">
                    {selectedTenant.name}
                  </h3>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    {selectedTenant.subtitle}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-body-sm">
                <div className="bg-surface-container-low p-3 rounded-xl">
                  <span className="text-on-surface-variant font-label-sm block">
                    Unit &amp; Tipe
                  </span>
                  <span className="font-semibold text-on-surface">
                    {selectedTenant.unit} • {selectedTenant.unitType}
                  </span>
                </div>
                <div className="bg-surface-container-low p-3 rounded-xl">
                  <span className="text-on-surface-variant font-label-sm block">
                    WhatsApp
                  </span>
                  <span className="font-semibold text-on-surface">
                    {selectedTenant.phoneDisplay}
                  </span>
                </div>
                <div className="bg-surface-container-low p-3 rounded-xl">
                  <span className="text-on-surface-variant font-label-sm block">
                    Masa Kontrak
                  </span>
                  <span className="font-semibold text-on-surface">
                    {selectedTenant.startDate} {selectedTenant.endDate}
                  </span>
                </div>
                <div className="bg-surface-container-low p-3 rounded-xl">
                  <span className="text-on-surface-variant font-label-sm block">
                    Legalitas KTP
                  </span>
                  <span className="font-semibold text-primary">
                    {selectedTenant.ktpStatus}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                {selectedTenant.ktpStatus !== "Verified" && (
                  <button
                    type="button"
                    onClick={() => handleVerifyKtp(selectedTenant.id)}
                    className="px-4 py-2 rounded-xl bg-secondary text-on-secondary font-label-md text-label-md hover:opacity-95 transition-all"
                  >
                    Verifikasi KTP Sekarang
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedTenant(null)}
                  className="px-4 py-2 rounded-xl bg-surface-container text-on-surface font-label-md text-label-md hover:bg-surface-container-high transition-colors"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Notifikasi Toast Ringkas */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-50 bg-inverse-surface text-inverse-on-surface px-space-md py-3 rounded-xl shadow-xl flex items-center gap-space-sm"
        >
          <Icon className="text-secondary-fixed text-[20px]">task_alt</Icon>
          <span className="font-body-sm text-body-sm">{toast}</span>
        </div>
      )}
    </NavbarAdmin>
  );
}
