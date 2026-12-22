import { useState } from "react";
import Icon from "./Icon";

// Daftar tautan navigasi utama yang digunakan di seluruh halaman aplikasi KostHub
const NAV_LINKS = [
  { label: "Beranda", href: "#beranda", page: "beranda" },
  { label: "Kamar & Fasilitas", href: "#katalog", page: "katalog" },
  { label: "Portal Penghuni", href: "#portal-penghuni", page: "profil" },
  { label: "Tagihan", href: "#tagihan", page: "tagihan" },
  { label: "Layanan", href: "#layanan", page: "layanan" },
];

/**
 * Komponen Navbar
 * Menampilkan bilah navigasi tetap di bagian atas layar dengan dukungan:
 * - Logo brand KostHub
 * - Tautan navigasi halaman (Beranda, Katalog, Portal Penghuni, Tagihan, Layanan)
 * - Penanda menu aktif sesuai halaman yang sedang dibuka
 * - Tombol aksi Masuk dan Daftar Akun untuk berpindah ke halaman autentikasi
 */
export default function Navbar({ onNavigate, activePage = "beranda" }) {
  // State untuk membuka/menutup menu navigasi pada tampilan mobile
  const [menuOpen, setMenuOpen] = useState(false);

  // Menentukan apakah item tautan sedang aktif berdasarkan halaman saat ini
  function isLinkActive(link) {
    return link.page === activePage;
  }

  // Fungsi pembantu untuk menangani klik tautan navigasi ke halaman tujuan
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

  // Fungsi pembantu untuk berpindah ke halaman Login atau Register
  function handleAuthClick(event, mode) {
    event.preventDefault();
    setMenuOpen(false);
    if (onNavigate) {
      onNavigate(mode);
    }
  }

  return (
    <header className="fixed top-0 z-50 w-full bg-[#f8f9ff]/90 shadow-sm backdrop-blur-md">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 lg:px-8">
        {/* Bagian Kiri: Logo & Nama Brand KostHub */}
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

        {/* Bagian Tengah: Menu Navigasi Desktop */}
        <nav className="hidden items-center gap-7 lg:flex">
          {NAV_LINKS.map((link) => {
            const active = isLinkActive(link);
            return (
              <a
                key={link.label}
                href={link.href}
                aria-current={active ? "page" : undefined}
                onClick={(e) => handleNavClick(e, link)}
                className={`text-sm transition hover:text-[#00685f] ${active
                  ? "font-bold text-[#00685f]"
                  : "font-semibold text-slate-600"
                  }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        {/* Bagian Kanan: Tombol Aksi Login & Register (Desktop) */}
        <div className="hidden items-center gap-4 lg:flex">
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
        </div>

        {/* Tombol Toggle Hamburger untuk Layar Mobile & Tablet */}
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

      {/* Drawer Menu Navigasi Mobile (tampil saat menuOpen bernilai true) */}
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
                className={`block border-b border-slate-100 py-3 hover:text-[#00685f] ${active
                  ? "font-bold text-[#00685f]"
                  : "font-semibold text-slate-700"
                  }`}
              >
                {link.label}
              </a>
            );
          })}

          {/* Tombol Masuk & Daftar Akun pada Drawer Mobile */}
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
        </nav>
      )}
    </header>
  );
}
