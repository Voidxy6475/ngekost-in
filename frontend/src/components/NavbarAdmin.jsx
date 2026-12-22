import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";

// Daftar menu navigasi sidebar untuk sisi Pemilik / Admin KostHub
const ADMIN_NAV_LINKS = [
  { label: "Dashboard", icon: "grid_view", page: "admin-dashboard" },
  { label: "Data Penghuni", icon: "group", page: "admin-penghuni" },
  { label: "Manajemen Kamar", icon: "meeting_room", page: "admin-kamar" },
  { label: "Rekap Keuangan", icon: "payments", page: "admin-keuangan" },
  { label: "Rekap Perbaikan", icon: "build", page: "admin-perbaikan" },
];

/**
 * Komponen NavbarAdmin
 * Menyediakan navigasi lengkap untuk seluruh halaman sisi Pemilik / Admin, terdiri dari:
 * - Sidebar kiri tetap (brand KostHub Admin Panel, menu navigasi, dan tombol Keluar)
 * - Topbar atas tetap (kolom pencarian global, tombol notifikasi, dan profil Pemilik Kost)
 * - Drawer responsif untuk layar mobile/tablet
 *
 * Props:
 * - activePage: identifier halaman admin yang sedang aktif
 * - onNavigate: callback navigasi terpusat dari App.jsx
 * - searchQuery: nilai teks pencarian global pada topbar (opsional)
 * - onSearchChange: callback saat input pencarian berubah (opsional)
 * - children: konten utama halaman admin yang dibungkus oleh layout navbar ini
 */
export default function NavbarAdmin({
  activePage = "admin-dashboard",
  onNavigate,
  searchQuery = "",
  onSearchChange,
  children,
}) {
  // State untuk membuka/menutup sidebar di layar kecil (mobile/tablet)
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // State notifikasi toast saat menu admin yang belum tersedia atau lonceng diklik
  const [notice, setNotice] = useState("");
  const noticeTimerRef = useRef(null);

  // Bersihkan timer notifikasi saat komponen dibongkar
  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) {
        clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  // Menampilkan pemberitahuan singkat pada pojok kanan bawah
  function showNotice(message) {
    if (noticeTimerRef.current) {
      clearTimeout(noticeTimerRef.current);
    }
    setNotice(message);
    noticeTimerRef.current = setTimeout(() => {
      setNotice("");
    }, 2800);
  }

  // Menangani klik menu navigasi sidebar admin
  function handleMenuClick(event, item) {
    event.preventDefault();
    setSidebarOpen(false);

    // Halaman admin yang sudah tersedia di proyek
    const availablePages = [
      "admin-dashboard",
      "admin-penghuni",
      "admin-kamar",
      "admin-keuangan",
      "admin-perbaikan",
    ];
    if (availablePages.includes(item.page)) {
      onNavigate?.(item.page);
      return;
    }

    // Menu lain yang akan ditambahkan pada tahap berikutnya
    showNotice(`Halaman "${item.label}" siap ditambahkan di src/pages/Admin Pages/.`);
  }

  // Menangani tombol Keluar untuk kembali ke Beranda landing page
  function handleLogoutClick(event) {
    event.preventDefault();
    setSidebarOpen(false);
    onNavigate?.("beranda");
  }

  return (
    <div className="min-h-screen bg-surface font-body-md text-on-surface antialiased">
      {/* Backdrop Sidebar Mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-inverse-surface/40 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ====================================================================
          SIDEBAR KIRI ADMIN PANEL
          ==================================================================== */}
      <aside
        className={`fixed left-0 top-0 h-full w-64 bg-surface-container-low z-50 flex flex-col justify-between py-space-lg shadow-[0_1px_8px_rgba(0,0,0,0.03)] transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-col gap-space-lg">
          {/* Header Brand KostHub Admin Panel */}
          <div className="px-space-lg flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#00685f] text-white">
                <Icon>apartment</Icon>
              </div>
              <div className="flex flex-col">
                <span className="font-headline-sm text-headline-sm text-primary tracking-tight leading-none">
                  NgeKost-In
                </span>
                <span className="font-label-sm text-label-sm text-on-surface-variant tracking-wider uppercase mt-1">
                  Admin Panel
                </span>
              </div>
            </div>

            {/* Tombol Tutup Sidebar di Mobile */}
            <button
              type="button"
              aria-label="Tutup menu admin"
              onClick={() => setSidebarOpen(false)}
              className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high lg:hidden"
            >
              <Icon className="text-[20px]">close</Icon>
            </button>
          </div>

          {/* Daftar Menu Navigasi Admin */}
          <nav className="flex flex-col gap-1 px-space-md">
            {ADMIN_NAV_LINKS.map((item) => {
              const isActive = activePage === item.page;
              return (
                <a
                  key={item.page}
                  href={`#${item.page}`}
                  aria-current={isActive ? "page" : undefined}
                  onClick={(e) => handleMenuClick(e, item)}
                  className={`flex items-center gap-3 px-space-md py-space-sm rounded-xl transition-all ${
                    isActive
                      ? "bg-primary text-on-primary font-bold shadow-[0_2px_8px_rgba(0,104,95,0.2)]"
                      : "text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
                  }`}
                >
                  <Icon className="text-[20px]">{item.icon}</Icon>
                  <span className="font-label-lg text-label-lg">
                    {item.label}
                  </span>
                </a>
              );
            })}
          </nav>
        </div>

        {/* Bagian Bawah Sidebar: Tombol Keluar */}
        <div className="px-space-md flex flex-col gap-space-xs">
          <a
            href="#beranda"
            onClick={handleLogoutClick}
            className="flex items-center gap-3 px-space-md py-space-sm rounded-xl text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition-all"
          >
            <Icon className="text-[20px]">logout</Icon>
            <span className="font-label-lg text-label-lg">Keluar</span>
          </a>
        </div>
      </aside>

      {/* ====================================================================
          AREA KONTEN KANAN (TOPBAR + KONTEN HALAMAN ADMIN)
          ==================================================================== */}
      <div className="lg:pl-64">
        {/* Topbar Tetap Admin */}
        <header className="fixed top-0 left-0 lg:left-64 right-0 h-16 bg-surface/85 backdrop-blur-md z-40 flex items-center justify-between px-margin md:px-space-xl shadow-[0_1px_8px_rgba(0,0,0,0.03)] gap-3">
          {/* Kiri: Tombol Hamburger Mobile + Kotak Pencarian Global */}
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              type="button"
              aria-label="Buka menu admin"
              onClick={() => setSidebarOpen(true)}
              className="p-2 rounded-xl text-on-surface-variant hover:bg-surface-container-high lg:hidden"
            >
              <Icon className="text-[22px]">menu</Icon>
            </button>

            <div className="flex items-center gap-3 w-full sm:w-80 bg-surface-container-lowest px-3 py-2 rounded-xl border border-surface-container-highest">
              <Icon className="text-outline text-[18px]">search</Icon>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange?.(e.target.value)}
                placeholder="Cari nomor kamar, nama penyewa..."
                className="bg-transparent border-none text-body-sm font-body-sm focus:outline-none w-full text-on-surface placeholder:text-outline"
              />
            </div>
          </div>

          {/* Kanan: Notifikasi & Profil Pemilik Kost */}
          <div className="flex items-center gap-space-md shrink-0">
            <button
              type="button"
              aria-label="Lihat notifikasi admin"
              onClick={() =>
                showNotice("3 notifikasi operasional: Tiket servis AC unit A01 aktif.")
              }
              className="relative w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container-high transition-colors"
            >
              <Icon className="text-[22px]">notifications</Icon>
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-error" />
            </button>

            <div className="h-6 w-[1px] bg-outline-variant" />

            <div className="flex items-center gap-3">
              <img
                alt="Foto profil pemilik kost Rian Pratama"
                className="w-8 h-8 rounded-full object-cover"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuD4s3DSBw95zUDN4Z1R8Ogw8VNu6mK4Z5o-GByRJZjhZAWGv2YIbRmu5IiDi0z2naxX-PEkO5WmJetYL1xaDEMqwjm2Ku1UXLvLz5YYAPMslED_D0XGdOEWeZbwyOlb4xpeo7kPdM2swkxjYSK9NZiArSEw1KbAQ5acwmBqWOkNcKgH36PPkIjxTJEVsc0vQdYVbL4jv3Akyf8z9nZOqCSNERc0vS7ZwPyhX6lwWPg"
              />
              <div className="hidden md:flex flex-col text-left">
                <span className="font-label-md text-label-md text-on-surface leading-none">
                  Rian Pratama
                </span>
                <span className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                  Pemilik Kost
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Konten Utama Halaman Admin */}
        <main className="w-full pt-16 bg-surface">{children}</main>
      </div>

      {/* Notifikasi Toast Ringkas Navigasi Admin */}
      {notice && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-50 bg-inverse-surface text-inverse-on-surface px-space-md py-3 rounded-xl shadow-xl flex items-center gap-space-sm"
        >
          <Icon className="text-secondary-fixed text-[20px]">info</Icon>
          <span className="font-body-sm text-body-sm">{notice}</span>
        </div>
      )}
    </div>
  );
}
