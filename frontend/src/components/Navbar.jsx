import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import Icon from "./Icon";
import NotificationBell from "./NotificationBell";

// Daftar tautan navigasi utama untuk pengguna publik dan penghuni
const NAV_LINKS = [
  { label: "Beranda", href: "#beranda", page: "beranda" },
  { label: "Kamar & Fasilitas", href: "#katalog", page: "katalog" },
  { label: "Portal Penghuni", href: "#portal-penghuni", page: "profil" },
  { label: "Tagihan", href: "#tagihan", page: "tagihan" },
  { label: "Layanan", href: "#layanan", page: "layanan" },
];

/**
 * Komponen Navbar
 * Navigasi utama (fixed header) untuk halaman publik dan portal penghuni,
 * dilengkapi tombol notifikasi, status akun login, dan menu responsif mobile.
 */
export default function Navbar({ onNavigate, activePage = "beranda" }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, isAuthenticated, isAdmin, logout } = useAuth();

  // Mengecek apakah tautan navigasi sedang aktif
  function isLinkActive(link) {
    return link.page === activePage;
  }

  // Handler klik menu navigasi
  function handleNavClick(event, link) {
    event.preventDefault();
    setMenuOpen(false);
    if (onNavigate) {
      if (link.page === "beranda") {
        onNavigate("beranda", link.href);
        return;
      }
      onNavigate(link.page);
    }
  }

  // Handler klik tombol Masuk / Daftar Akun
  function handleAuthClick(event, mode) {
    event.preventDefault();
    setMenuOpen(false);
    if (onNavigate) {
      onNavigate(mode);
    }
  }

  // Handler logout dan kembali ke beranda
  async function handleLogout() {
    setMenuOpen(false);
    await logout();
    onNavigate?.("beranda");
  }

  return (
    <header className="fixed top-0 z-50 w-full bg-[#f8f9ff]/90 shadow-sm backdrop-blur-md">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 lg:px-8">
        <a
          href="#beranda"
          onClick={(e) =>
            handleNavClick(e, { page: "beranda", href: "#beranda" })
          }
          className="flex items-center gap-3"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#00685f] text-white">
            <Icon>apartment</Icon>
          </div>
          <span className="text-2xl font-bold tracking-tight text-[#00685f]">
            NgeKost-In
          </span>
        </a>

        <nav className="hidden items-center gap-7 lg:flex">
          {NAV_LINKS.map((link) => {
            const active = isLinkActive(link);
            return (
              <a
                key={link.label}
                href={link.href}
                aria-current={active ? "page" : undefined}
                onClick={(e) => handleNavClick(e, link)}
                className={`text-sm transition hover:text-[#00685f] ${
                  active
                    ? "font-bold text-[#00685f]"
                    : "font-semibold text-slate-600"
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          {isAuthenticated ? (
            <>
              <NotificationBell />
              <button
                type="button"
                onClick={() => onNavigate?.(isAdmin ? "admin-dashboard" : "profil")}
                className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-50"
              >
                <Icon className="text-[18px] text-[#00685f]">
                  {isAdmin ? "admin_panel_settings" : "account_circle"}
                </Icon>
                <span className="max-w-[140px] truncate">
                  {user?.name || "Akun"}
                </span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                title="Keluar"
                className="flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-red-50 hover:text-red-600 hover:border-red-200"
              >
                <Icon className="text-[18px]">logout</Icon>
              </button>
            </>
          ) : (
            <>
              <a
                href="#login"
                onClick={(e) => handleAuthClick(e, "login")}
                className="font-semibold text-[#00685f] transition hover:text-slate-800"
              >
                Masuk
              </a>
              <a
                href="#register"
                onClick={(e) => handleAuthClick(e, "register")}
                className="rounded-xl bg-[#00685f] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#008378]"
              >
                Daftar Akun
              </a>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          className="rounded-lg p-2 text-[#00685f] lg:hidden"
          aria-label="Buka menu navigasi"
          aria-expanded={menuOpen}
        >
          <Icon>{menuOpen ? "close" : "menu"}</Icon>
        </button>
      </div>

      {menuOpen && (
        <nav className="border-t border-slate-100 bg-white px-5 py-5 shadow-lg lg:hidden">
          {NAV_LINKS.map((link) => {
            const active = isLinkActive(link);
            return (
              <a
                key={link.label}
                href={link.href}
                aria-current={active ? "page" : undefined}
                onClick={(e) => handleNavClick(e, link)}
                className={`block border-b border-slate-100 py-3 hover:text-[#00685f] ${
                  active
                    ? "font-bold text-[#00685f]"
                    : "font-semibold text-slate-700"
                }`}
              >
                {link.label}
              </a>
            );
          })}

          {isAuthenticated ? (
            <div className="flex flex-col gap-3 pt-4">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onNavigate?.(isAdmin ? "admin-dashboard" : "profil");
                }}
                className="w-full rounded-xl bg-slate-100 py-3 text-center text-sm font-semibold text-slate-800"
              >
                {user?.name} ({isAdmin ? "Admin Panel" : "Profil Saya"})
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full rounded-xl border border-red-200 bg-red-50 py-3 text-center text-sm font-semibold text-red-600"
              >
                Keluar
              </button>
            </div>
          ) : (
            <div className="flex gap-3 pt-4">
              <a
                href="#login"
                onClick={(e) => handleAuthClick(e, "login")}
                className="flex-1 rounded-xl border border-[#00685f] py-3 text-center font-semibold text-[#00685f]"
              >
                Masuk
              </a>
              <a
                href="#register"
                onClick={(e) => handleAuthClick(e, "register")}
                className="flex-1 rounded-xl bg-[#00685f] py-3 text-center font-semibold text-white"
              >
                Daftar Akun
              </a>
            </div>
          )}
        </nav>
      )}
    </header>
  );
}
