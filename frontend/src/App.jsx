import { useState } from "react";
import HalamanBeranda from "./pages/HalamanBeranda";
import HalamanDetailPemesanan from "./pages/HalamanDetailPemesanan";
import HalamanKatalogProduk from "./pages/HalamanKatalogProduk";
import HalamanLaporanKerusakan from "./pages/HalamanLaporanKerusakan";
import HalamanLoginRegister from "./pages/HalamanLoginRegister";
import HalamanProfilPenghuni from "./pages/HalamanProfilPenghuni";
import HalamanRiwayatPembayaran from "./pages/HalamanRiwayatPembayaran";
import HalamanDashboardAdmin from "./pages/Admin Pages/HalamanDashboardAdmin";
import HalamanManajemenPenghuni from "./pages/Admin Pages/HalamanManajemenPenghuni";
import HalamanManajemenKamar from "./pages/Admin Pages/HalamanManajemenKamar";
import HalamanRekapKeuangan from "./pages/Admin Pages/HalamanRekapKeuangan";
import HalamanLaporanKerusakanAdmin from "./pages/Admin Pages/HalamanLaporanKerusakanAdmin";

/**
 * Komponen App (Root Aplikasi KostHub)
 * Mengatur perpindahan tampilan untuk 2 sisi aplikasi:
 *
 * 1. Sisi Penghuni & Publik (`src/pages/`):
 *    - "beranda"  : HalamanBeranda (landing page utama beserta katalog ringkas & layanan)
 *    - "katalog"  : HalamanKatalogProduk (daftar lengkap 8 unit kamar + komparasi & survey)
 *    - "detail"   : HalamanDetailPemesanan (ringkasan pesanan & pembayaran dari tombol "Pesan Sekarang")
 *    - "profil"   : HalamanProfilPenghuni (portal profil, kontrak sewa, dan pop-up edit data)
 *    - "tagihan"  : HalamanRiwayatPembayaran (riwayat transaksi, filter, kuitansi, & pembayaran tagihan)
 *    - "layanan"  : HalamanLaporanKerusakan (form laporan kerusakan fasilitas & riwayat tiket)
 *
 * 2. Sisi Pemilik / Admin (`src/pages/Admin Pages/`):
 *    - "admin-dashboard" : HalamanDashboardAdmin (ringkasan KPI & denah okupansi kamar)
 *    - "admin-penghuni"  : HalamanManajemenPenghuni (tabel penghuni, verifikasi KTP)
 *    - "admin-kamar"     : HalamanManajemenKamar (CRUD unit kamar, popup tambah/edit/hapus)
 *    - "admin-keuangan"  : HalamanRekapKeuangan (rekap pendapatan, grafik arus kas, mutasi)
 *    - "admin-perbaikan" : HalamanLaporanKerusakanAdmin (rekap laporan kerusakan & penugasan teknisi)
 *
 * 3. Autentikasi Bersama:
 *    - "login" / "register" : HalamanLoginRegister (mendukung peran Penghuni & Pemilik Kost)
 */
export default function App() {
  // State halaman aktif saat ini
  const [currentPage, setCurrentPage] = useState("beranda");

  // State peran awal saat membuka halaman Login / Register ("tenant" | "owner")
  const [authInitialRole, setAuthInitialRole] = useState("tenant");

  // State unit kamar yang dipilih saat tombol "Pesan Sekarang" diklik di Halaman Katalog
  const [selectedOrderUnit, setSelectedOrderUnit] = useState(null);

  // Fungsi navigasi terpusat yang diteruskan ke Navbar, Footer, dan semua halaman
  function handleNavigate(targetPage, sectionHref, initialRole = "tenant") {
    if (targetPage === "login" || targetPage === "register") {
      setAuthInitialRole(initialRole);
    }

    setCurrentPage(targetPage);

    // Gulirkan layar ke atas saat berpindah ke halaman selain anchor beranda
    if (!sectionHref || targetPage !== "beranda") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    // Jika menargetkan section tertentu di beranda, gulir ke elemen setelah render
    const targetId = sectionHref.replace("#", "");
    requestAnimationFrame(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth" });
    });
  }

  // Handler saat tombol "Pesan Sekarang" diklik pada kartu katalog produk
  function handleOrderUnit(unit) {
    setSelectedOrderUnit(unit);
    handleNavigate("detail");
  }

  // Handler setelah pengguna berhasil masuk/daftar pada sisi Penghuni
  function handleAuthSuccess(role) {
    if (role === "tenant") {
      handleNavigate("profil");
    } else if (role === "owner") {
      handleNavigate("admin-dashboard");
    }
  }

  // ============================================================================
  // RENDER HALAMAN SISI ADMIN / PEMILIK
  // ============================================================================

  // Render halaman Dashboard Admin
  if (currentPage === "admin-dashboard") {
    return <HalamanDashboardAdmin onNavigate={handleNavigate} />;
  }

  // Render halaman Manajemen Penghuni Admin
  if (currentPage === "admin-penghuni") {
    return <HalamanManajemenPenghuni onNavigate={handleNavigate} />;
  }

  // Render halaman Manajemen Kamar Admin
  if (currentPage === "admin-kamar") {
    return <HalamanManajemenKamar onNavigate={handleNavigate} />;
  }

  // Render halaman Rekap Keuangan Admin
  if (currentPage === "admin-keuangan") {
    return <HalamanRekapKeuangan onNavigate={handleNavigate} />;
  }

  // Render halaman Laporan Kerusakan & Manajemen Servis Admin
  if (currentPage === "admin-perbaikan") {
    return <HalamanLaporanKerusakanAdmin onNavigate={handleNavigate} />;
  }

  // Render halaman autentikasi saat pengguna memilih Masuk atau Daftar Akun
  if (currentPage === "login" || currentPage === "register") {
    return (
      <HalamanLoginRegister
        key={authInitialRole}
        mode={currentPage}
        initialRole={authInitialRole}
        onChangeMode={(nextMode) => setCurrentPage(nextMode)}
        onAuthSuccess={handleAuthSuccess}
        onBack={() => handleNavigate("beranda")}
      />
    );
  }

  // Render halaman Katalog Produk
  if (currentPage === "katalog") {
    return (
      <HalamanKatalogProduk
        onNavigate={handleNavigate}
        onOrderUnit={handleOrderUnit}
      />
    );
  }

  // Render halaman Detail Pemesanan Produk (muncul saat "Pesan Sekarang" diklik)
  if (currentPage === "detail") {
    return (
      <HalamanDetailPemesanan
        unit={selectedOrderUnit}
        onBackToCatalog={() => handleNavigate("katalog")}
        onNavigate={handleNavigate}
      />
    );
  }

  // Render halaman Portal Profil Penghuni
  if (currentPage === "profil") {
    return <HalamanProfilPenghuni onNavigate={handleNavigate} />;
  }

  // Render halaman Riwayat Pembayaran & Tagihan Sewa
  if (currentPage === "tagihan") {
    return <HalamanRiwayatPembayaran onNavigate={handleNavigate} />;
  }

  // Render halaman Layanan Laporan Kerusakan & Tiket Komplain
  if (currentPage === "layanan") {
    return <HalamanLaporanKerusakan onNavigate={handleNavigate} />;
  }

  // Render halaman beranda sebagai tampilan default aplikasi
  return <HalamanBeranda onNavigate={handleNavigate} />;
}
