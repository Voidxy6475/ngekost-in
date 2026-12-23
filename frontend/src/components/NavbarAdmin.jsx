import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import Icon from "./Icon";
import NotificationBell from "./NotificationBell";

// Daftar menu sidebar khusus panel admin/pemilik kost
const ADMIN_NAV_LINKS = [
  { label: "Dashboard", icon: "grid_view", page: "admin-dashboard" },
  { label: "Data Penghuni", icon: "group", page: "admin-penghuni" },
  { label: "Manajemen Kamar", icon: "meeting_room", page: "admin-kamar" },
  { label: "Rekap Keuangan", icon: "payments", page: "admin-keuangan" },
  { label: "Rekap Perbaikan", icon: "build", page: "admin-perbaikan" },
];

/**
 * Komponen NavbarAdmin
 * Layout wrapper untuk seluruh halaman admin yang menyediakan sidebar navigasi,
 * header pencarian, lonceng notifikasi, dan informasi akun admin.
 */
export default function NavbarAdmin({
  activePage = "admin-dashboard",
  onNavigate,
  searchQuery = "",
  onSearchChange,
  children,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();

  // Handler klik item menu sidebar admin
  function handleMenuClick(event, item) {
    event.preventDefault();
    setSidebarOpen(false);
    onNavigate?.(item.page);
  }

  // Handler logout admin dan pengalihan ke halaman beranda
  async function handleLogoutClick(event) {
    event.preventDefault();
    setSidebarOpen(false);
    await logout();
    onNavigate?.("beranda");
  }

  return (
    <div className="min-h-screen bg-surface font-body-md text-on-surface antialiased">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-inverse-surface/40 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed left-0 top-0 h-full w-64 bg-surface-container-low z-50 flex flex-col justify-between py-space-lg shadow-[0_1px_8px_rgba(0,0,0,0.03)] transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-col gap-space-lg">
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

            <button
              type="button"
              aria-label="Tutup menu admin"
              onClick={() => setSidebarOpen(false)}
              className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high lg:hidden"
            >
              <Icon className="text-[20px]">close</Icon>
            </button>
          </div>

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

        <div className="px-space-md flex flex-col gap-space-xs">
          <a
            href="#beranda"
            onClick={(e) => {
              e.preventDefault();
              setSidebarOpen(false);
              onNavigate?.("beranda");
            }}
            className="flex items-center gap-3 px-space-md py-space-sm rounded-xl text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition-all"
          >
            <Icon className="text-[20px]">public</Icon>
            <span className="font-label-lg text-label-lg">Lihat Web Publik</span>
          </a>
          <a
            href="#logout"
            onClick={handleLogoutClick}
            className="flex items-center gap-3 px-space-md py-space-sm rounded-xl text-on-surface-variant hover:bg-error-container/50 hover:text-error transition-all"
          >
            <Icon className="text-[20px]">logout</Icon>
            <span className="font-label-lg text-label-lg">Keluar</span>
          </a>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="fixed top-0 left-0 lg:left-64 right-0 h-16 bg-surface/85 backdrop-blur-md z-40 flex items-center justify-between px-margin md:px-space-xl shadow-[0_1px_8px_rgba(0,0,0,0.03)] gap-3">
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

          <div className="flex items-center gap-space-md shrink-0">
            <NotificationBell />

            <div className="h-6 w-[1px] bg-outline-variant" />

            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-on-primary">
                {(user?.name || "A").slice(0, 2).toUpperCase()}
              </div>
              <div className="hidden md:flex flex-col text-left">
                <span className="font-label-md text-label-md text-on-surface leading-none">
                  {user?.name || "Admin Kost"}
                </span>
                <span className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                  Pemilik Kost
                </span>
              </div>
            </div>
          </div>
        </header>

        <main className="w-full pt-16 bg-surface">{children}</main>
      </div>
    </div>
  );
}
