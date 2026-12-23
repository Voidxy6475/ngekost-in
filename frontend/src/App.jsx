import { useEffect, useState } from "react";
import { useAuth } from "./context/AuthContext";
import { api } from "./services/api";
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

// Daftar halaman yang memerlukan autentikasi penghuni (tenant) dan khusus admin
const TENANT_PAGES = ["detail", "profil", "tagihan", "layanan"];
const ADMIN_PAGES = [
  "admin-dashboard",
  "admin-penghuni",
  "admin-kamar",
  "admin-keuangan",
  "admin-perbaikan",
];

/**
 * Komponen root aplikasi frontend NgeKost-In.
 * Mengatur navigasi antar halaman (routing berbasis state), guard RBAC, dan sinkronisasi status Midtrans.
 */
export default function App() {
  // State autentikasi dan navigasi halaman
  const { isAuthenticated, isAdmin, loading } = useAuth();
  const [currentPage, setCurrentPage] = useState("beranda");
  const [pendingPage, setPendingPage] = useState(null);
  const [authInitialRole, setAuthInitialRole] = useState("tenant");
  const [selectedOrderUnit, setSelectedOrderUnit] = useState(null);

  // Sinkronkan status pembayaran apabila pengguna kembali dari redirect URL Midtrans
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const orderId = params.get("order_id");
    if (params.get("payment") === "finish" && orderId && isAuthenticated) {
      api
        .checkMidtransStatus(orderId)
        .catch(() => {})
        .finally(() => {
          window.history.replaceState({}, "", window.location.pathname);
          setCurrentPage("tagihan");
        });
    }
  }, [isAuthenticated]);

  // Fungsi navigasi halaman lengkap dengan pemeriksaan hak akses (RBAC guard)
  function handleNavigate(targetPage, sectionHref, initialRole = "tenant") {
    if (targetPage === "login" || targetPage === "register") {
      setAuthInitialRole(initialRole);
      setCurrentPage(targetPage);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    // RBAC Route Guard: halaman admin hanya dapat diakses oleh role admin
    if (ADMIN_PAGES.includes(targetPage) && (!isAuthenticated || !isAdmin)) {
      setPendingPage(targetPage);
      setAuthInitialRole("owner");
      setCurrentPage("login");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (TENANT_PAGES.includes(targetPage) && !isAuthenticated) {
      setPendingPage(targetPage);
      setAuthInitialRole("tenant");
      setCurrentPage("login");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setCurrentPage(targetPage);

    if (!sectionHref || targetPage !== "beranda") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const targetId = sectionHref.replace("#", "");
    requestAnimationFrame(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth" });
    });
  }

  // Handler saat pengguna memilih unit kamar untuk dipesan dari katalog/beranda
  function handleOrderUnit(unit) {
    setSelectedOrderUnit(unit);
    if (!isAuthenticated) {
      setPendingPage("detail");
      setAuthInitialRole("tenant");
      setCurrentPage("login");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    handleNavigate("detail");
  }

  // Handler pengalihan halaman setelah login atau registrasi berhasil
  function handleAuthSuccess(role) {
    if (role === "owner" || role === "admin") {
      const next =
        pendingPage && ADMIN_PAGES.includes(pendingPage)
          ? pendingPage
          : "admin-dashboard";
      setPendingPage(null);
      setCurrentPage(next);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const next =
      pendingPage && TENANT_PAGES.includes(pendingPage) ? pendingPage : "profil";
    setPendingPage(null);
    setCurrentPage(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Tampilan indikator loading saat memvalidasi sesi JWT
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f8f9ff] text-[#00685f]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#00685f]/20 border-t-[#00685f]" />
          <span className="text-sm font-semibold">Memuat NgeKost-In...</span>
        </div>
      </div>
    );
  }

  // ========================================================================
  // RENDER HALAMAN ADMIN
  // ========================================================================
  if (currentPage === "admin-dashboard") {
    return <HalamanDashboardAdmin onNavigate={handleNavigate} />;
  }
  if (currentPage === "admin-penghuni") {
    return <HalamanManajemenPenghuni onNavigate={handleNavigate} />;
  }
  if (currentPage === "admin-kamar") {
    return <HalamanManajemenKamar onNavigate={handleNavigate} />;
  }
  if (currentPage === "admin-keuangan") {
    return <HalamanRekapKeuangan onNavigate={handleNavigate} />;
  }
  if (currentPage === "admin-perbaikan") {
    return <HalamanLaporanKerusakanAdmin onNavigate={handleNavigate} />;
  }

  // ========================================================================
  // RENDER HALAMAN AUTENTIKASI (LOGIN / REGISTER)
  // ========================================================================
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

  // ========================================================================
  // RENDER HALAMAN PUBLIK & PENGHUNI
  // ========================================================================
  if (currentPage === "katalog") {
    return (
      <HalamanKatalogProduk
        onNavigate={handleNavigate}
        onOrderUnit={handleOrderUnit}
      />
    );
  }

  if (currentPage === "detail") {
    return (
      <HalamanDetailPemesanan
        unit={selectedOrderUnit}
        onBackToCatalog={() => handleNavigate("katalog")}
        onNavigate={handleNavigate}
      />
    );
  }

  if (currentPage === "profil") {
    return <HalamanProfilPenghuni onNavigate={handleNavigate} />;
  }

  if (currentPage === "tagihan") {
    return <HalamanRiwayatPembayaran onNavigate={handleNavigate} />;
  }

  if (currentPage === "layanan") {
    return <HalamanLaporanKerusakan onNavigate={handleNavigate} />;
  }

  return (
    <HalamanBeranda
      onNavigate={handleNavigate}
      onOrderUnit={handleOrderUnit}
    />
  );
}
