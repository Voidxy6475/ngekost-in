import { useEffect, useMemo, useRef, useState } from "react";
import Footer from "../components/Footer";
import Icon from "../components/Icon";
import Navbar from "../components/Navbar";
import { CATALOG_UNITS } from "../data/katalogData";
import { api, openMidtransSnap } from "../services/api";

// Pilihan paket durasi sewa beserta persentase diskon masing-masing
const DURATION_OPTIONS = [
  {
    months: 1,
    title: "1 Bulan",
    subtitle: "Reguler",
    discountRate: 0,
    footerLabel: "Normal",
    badge: "",
  },
  {
    months: 3,
    title: "3 Bulan",
    subtitle: "Triwulan",
    discountRate: 0,
    footerLabel: "Normal",
    badge: "",
  },
  {
    months: 6,
    title: "6 Bulan",
    subtitle: "Semester",
    discountRate: 0.03,
    footerLabel: "Diskon 3%",
    badge: "Hemat 3%",
  },
  {
    months: 12,
    title: "1 Tahun",
    subtitle: "Tahunan",
    discountRate: 0.05,
    footerLabel: "Diskon 5%",
    badge: "Hemat 5%",
  },
];

// Daftar kanal pembayaran yang didukung oleh gateway pembayaran KostHub
const PAYMENT_CHANNELS = [
  { icon: "qr_code_scanner", label: "QRIS (Semua E-Wallet)" },
  { icon: "account_balance", label: "Virtual Account BCA, Mandiri, BNI, BRI" },
  {
    icon: "credit_card",
    label: "Kartu Kredit / Debit (Visa, Mastercard, JCB)",
  },
  { icon: "account_balance_wallet", label: "GoPay, OVO, ShopeePay, DANA" },
  { icon: "store", label: "Indomaret & Alfamart" },
];

// Pembantu format nominal angka ke format Rupiah Indonesia
function formatIDR(amount) {
  return `Rp ${amount.toLocaleString("id-ID")}`;
}

/**
 * HalamanDetailPemesanan
 * Halaman ringkasan pemesanan dan pembayaran untuk unit kamar yang dipilih
 * dari Halaman Katalog Produk saat tombol "Pesan Sekarang" diklik.
 *
 * Props:
 * - unit: objek kamar terpilih (fallback ke unit pertama katalog jika kosong)
 * - onBackToCatalog: callback untuk kembali ke Halaman Katalog Produk
 * - onNavigate: callback navigasi global Navbar & Footer
 */
export default function HalamanDetailPemesanan({
  unit,
  onBackToCatalog,
  onNavigate,
}) {
  // Gunakan unit terpilih, atau unit pertama sebagai fallback aman
  const selectedUnit = unit || CATALOG_UNITS[0];

  // ==========================================================================
  // STATE PERIODE SEWA & PEMBAYARAN
  // ==========================================================================
  const [checkInDate, setCheckInDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [selectedDuration, setSelectedDuration] = useState(1);
  const [selectedDiscountRate, setSelectedDiscountRate] = useState(0);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  // State notifikasi toast di pojok kanan atas
  const [toastMessage, setToastMessage] = useState("");
  const toastTimerRef = useRef(null);

  // Bersihkan timer toast ketika komponen dibongkar
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Menampilkan toast pemberitahuan singkat
  function showToast(message) {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToastMessage(message);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage("");
    }, 3200);
  }

  // Menghitung tanggal estimasi berakhir berdasarkan tanggal check-in dan durasi bulan
  const estimatedEndDate = useMemo(() => {
    if (!checkInDate) return "-";
    const start = new Date(`${checkInDate}T00:00:00`);
    if (Number.isNaN(start.getTime())) return "-";
    const end = new Date(start);
    end.setMonth(end.getMonth() + selectedDuration);
    return end.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }, [checkInDate, selectedDuration]);

  // Perhitungan rincian harga sewa dan diskon paket durasi
  const grossRoomTotal = selectedUnit.price * selectedDuration;
  const discountAmount = Math.round(grossRoomTotal * selectedDiscountRate);
  const grandTotal = grossRoomTotal - discountAmount;

  // Menangani klik tombol "Lanjut ke Pembayaran" (Buat transaksi MongoDB + Midtrans Snap)
  async function handleProceedToPayment() {
    setIsProcessingPayment(true);
    try {
      const res = await api.createTransaction({
        room_id: selectedUnit.id || selectedUnit.room_number || selectedUnit.code,
        start_date: checkInDate,
        period_months: selectedDuration,
        payment_method: "midtrans",
        description: `Sewa ${selectedUnit.code || selectedUnit.title} (${selectedDuration} Bulan)`,
      });

      const snapToken = res.data?.snap_token;
      const txId = res.data?.transaction?.id;
      const orderId = res.data?.transaction?.order_id;
      const redirectUrl = res.data?.redirect_url;

      if (!snapToken) {
        if (redirectUrl) {
          window.open(redirectUrl, "_blank", "noopener,noreferrer");
        } else if (txId) {
          await api.cancelTransaction(txId).catch(() => {});
        }
        showToast(
          res.data?.snap_error ||
            "Gagal menyiapkan pembayaran Midtrans. Transaksi tidak disimpan."
        );
        return;
      }

      let settledOrPending = false;
      await openMidtransSnap(snapToken, {
        onSuccess: async () => {
          settledOrPending = true;
          if (orderId) await api.checkMidtransStatus(orderId).catch(() => {});
          showToast("Pembayaran berhasil dikonfirmasi! Mengalihkan ke Riwayat Tagihan...");
          setTimeout(() => onNavigate?.("tagihan"), 1000);
        },
        onPending: async () => {
          settledOrPending = true;
          if (orderId) await api.checkMidtransStatus(orderId).catch(() => {});
          showToast("Menunggu penyelesaian pembayaran. Cek status di menu Tagihan.");
          setTimeout(() => onNavigate?.("tagihan"), 1000);
        },
        onError: async () => {
          settledOrPending = true;
          if (txId) await api.cancelTransaction(txId).catch(() => {});
          showToast("Pembayaran gagal diproses. Transaksi tidak disimpan.");
        },
        onClose: async () => {
          if (settledOrPending) return;
          if (orderId) {
            const check = await api.checkMidtransStatus(orderId).catch(() => null);
            if (!check?.synced || check?.deleted) {
              if (txId && !check?.deleted) {
                await api.cancelTransaction(txId).catch(() => {});
              }
              showToast("Pembayaran dibatalkan. Transaksi tidak disimpan.");
              return;
            }
          }
          showToast("Menunggu penyelesaian pembayaran. Cek status di menu Tagihan.");
          setTimeout(() => onNavigate?.("tagihan"), 800);
        },
      });
    } catch (err) {
      showToast(err.message || "Gagal membuat pemesanan.");
    } finally {
      setIsProcessingPayment(false);
    }
  }

  return (
    <div className="min-h-screen bg-surface font-jakarta text-on-surface antialiased flex flex-col justify-between">
      {/* Bilah Navigasi Utama (Aktif pada Kamar & Fasilitas) */}
      <Navbar onNavigate={onNavigate} activePage="katalog" />

      {/* ====================================================================
          NOTIFIKASI TOAST POJOK KANAN ATAS
          ==================================================================== */}
      {toastMessage && (
        <div
          role="status"
          className="fixed top-24 right-6 z-50 flex items-center gap-space-sm bg-inverse-surface text-inverse-on-surface px-space-md py-space-sm rounded-xl shadow-xl transition-all duration-300"
        >
          <Icon className="text-secondary-fixed text-[20px]">check_circle</Icon>
          <span className="font-label-md text-label-md">{toastMessage}</span>
        </div>
      )}

      {/* Konten Utama Detail Pemesanan */}
      <main className="w-full flex-1 pt-20 bg-surface">
        <div className="w-full max-w-7xl mx-auto px-margin md:px-margin-desktop py-space-lg">
          {/* ================================================================
              BREADCRUMB & TOMBOL KEMBALI KE KATALOG
              ================================================================ */}
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center justify-between gap-2 text-on-surface-variant font-label-md text-label-md mb-space-sm"
          >
            <div className="flex items-center gap-space-xs">
              <button
                type="button"
                onClick={onBackToCatalog}
                className="hover:text-primary transition-colors"
              >
                Katalog Kamar &amp; Fasilitas
              </button>
              <Icon className="text-sm">chevron_right</Icon>
              <span className="text-primary font-bold">
                Detail Pemesanan ({selectedUnit.code})
              </span>
            </div>

            <button
              type="button"
              onClick={onBackToCatalog}
              className="inline-flex items-center gap-1.5 text-primary hover:underline font-label-md text-label-md"
            >
              <Icon className="text-[18px]">arrow_back</Icon>
              Kembali ke Katalog
            </button>
          </nav>

          {/* Header Judul Halaman */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-space-sm mb-space-lg">
            <div>
              <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">
                Ringkasan Pemesanan &amp; Pembayaran Unit Kamar
              </h1>
            </div>
          </div>

          {/* ================================================================
              AREA KERJA 2 KOLOM: KIRI (DETAIL UNIT & PERIODE) | KANAN (BAYAR)
              ================================================================ */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-desktop items-start">
            {/* KOLOM KIRI: Kartu Unit Terpilih & Konfigurasi Periode Sewa (7 Kolom) */}
            <div className="lg:col-span-7 flex flex-col gap-space-xl">
              {/* Kartu Detail Unit Kamar Terpilih */}
              <div className="bg-surface-container-lowest rounded-2xl p-space-lg shadow-sm flex flex-col md:flex-row gap-space-lg relative overflow-hidden group">
                {/* Foto Unit Kamar */}
                <div className="w-full md:w-5/12 h-52 relative rounded-xl overflow-hidden flex-shrink-0 bg-surface-container">
                  <img
                    src={selectedUnit.image}
                    alt={selectedUnit.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 left-3 bg-surface-container-lowest/90 backdrop-blur-sm px-2.5 py-1 rounded-full flex items-center gap-1.5 shadow-sm">
                    <span className="w-2 h-2 rounded-full bg-secondary" />
                    <span className="font-label-sm text-label-sm text-on-surface font-bold">
                      Unit Terpilih
                    </span>
                  </div>
                  <div className="absolute bottom-3 left-3 right-3 bg-surface-container-lowest/80 backdrop-blur-md px-2 py-1 rounded-lg text-center font-label-sm text-label-sm text-on-surface font-semibold">
                    {selectedUnit.floorDetail}
                  </div>
                </div>

                {/* Informasi Spesifikasi & Fasilitas Kamar */}
                <div className="flex flex-col justify-between flex-grow">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-label-sm text-label-sm text-primary font-bold tracking-wide uppercase">
                          {selectedUnit.category}
                        </span>
                        <h2 className="font-headline-md text-headline-md text-on-surface">
                          {selectedUnit.title}
                        </h2>
                      </div>
                      <span className="font-label-md text-label-md bg-surface-container text-primary font-bold px-2 py-1 rounded-lg shrink-0">
                        {selectedUnit.dimension.replace("Dimensi: ", "")}
                      </span>
                    </div>

                    <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                      {selectedUnit.locationDesc}
                    </p>

                    {/* Daftar Fasilitas Termasuk */}
                    <div className="flex flex-wrap gap-1.5 mt-space-md">
                      {selectedUnit.detailFacilities.map((facility) => (
                        <span
                          key={facility.label}
                          className="inline-flex items-center gap-1 bg-surface-container-low text-on-surface px-2.5 py-1 rounded-md font-label-sm text-label-sm"
                        >
                          <Icon className="text-[16px] text-primary">
                            {facility.icon}
                          </Icon>
                          {facility.label}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Ringkasan Harga Dasar per Bulan */}
                  <div className="mt-space-md pt-space-sm flex items-center justify-between bg-surface-container-low/70 px-space-md py-space-xs rounded-xl">
                    <span className="font-body-sm text-body-sm text-on-surface-variant">
                      Biaya Dasar Kamar
                    </span>
                    <span className="font-headline-sm text-headline-sm text-primary font-bold">
                      {formatIDR(selectedUnit.price)}
                      <span className="font-body-sm text-body-sm text-on-surface-variant font-normal">
                        {" "}
                        /bln
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Kartu Konfigurasi Periode & Durasi Sewa */}
              <div className="bg-surface-container-lowest rounded-2xl p-space-lg shadow-sm">
                <div className="flex items-center gap-space-xs mb-space-md">
                  <Icon className="text-primary text-[22px]">
                    calendar_month
                  </Icon>
                  <h3 className="font-headline-sm text-headline-sm text-on-surface">
                    Periode &amp; Durasi Sewa
                  </h3>
                </div>

                {/* Input Tanggal Check-in & Estimasi Tanggal Berakhir */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md mb-space-lg">
                  <div>
                    <label
                      htmlFor="checkInDate"
                      className="block font-label-md text-label-md text-on-surface mb-1.5"
                    >
                      Tanggal Mulai Masuk (Check-in)
                    </label>
                    <input
                      id="checkInDate"
                      type="date"
                      value={checkInDate}
                      onChange={(e) => setCheckInDate(e.target.value)}
                      className="w-full h-11 px-space-md bg-surface-container-lowest text-on-surface rounded-xl shadow-inner font-body-md text-body-md border border-outline-variant/40 focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                    <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                      Kunci dapat diambil mulai pk 09:00 WIB.
                    </p>
                  </div>

                  <div>
                    <span className="block font-label-md text-label-md text-on-surface mb-1.5">
                      Estimasi Berakhir
                    </span>
                    <div className="w-full h-11 px-space-md bg-surface-container-low text-on-surface rounded-xl flex items-center font-body-md text-body-md font-semibold">
                      {estimatedEndDate}
                    </div>
                  </div>
                </div>

                {/* Pilihan Paket Durasi Sewa (1, 3, 6, 12 Bulan) */}
                <span className="block font-label-md text-label-md text-on-surface mb-2">
                  Pilih Paket Durasi Sewa
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-space-sm">
                  {DURATION_OPTIONS.map((option) => {
                    const isActive = selectedDuration === option.months;
                    return (
                      <button
                        key={option.months}
                        type="button"
                        onClick={() => {
                          setSelectedDuration(option.months);
                          setSelectedDiscountRate(option.discountRate);
                        }}
                        className={`flex flex-col p-space-sm rounded-xl text-left transition-all shadow-sm relative overflow-hidden ${
                          isActive
                            ? "bg-primary-fixed text-on-primary-fixed"
                            : "bg-surface-container-low text-on-surface hover:bg-surface-container"
                        }`}
                      >
                        {option.badge && (
                          <div className="absolute -top-1 right-0 bg-secondary px-1.5 py-0.5 rounded-bl-lg text-[9px] font-bold text-on-secondary uppercase">
                            {option.badge}
                          </div>
                        )}
                        <span className="font-label-lg text-label-lg font-bold">
                          {option.title}
                        </span>
                        <span
                          className={`font-body-sm text-body-sm ${
                            isActive ? "opacity-80" : "text-on-surface-variant"
                          }`}
                        >
                          {option.subtitle}
                        </span>
                        <span
                          className={`mt-2 font-label-sm text-label-sm ${
                            option.discountRate > 0
                              ? "text-secondary font-bold"
                              : isActive
                                ? "font-semibold"
                                : "text-on-surface-variant"
                          }`}
                        >
                          {option.footerLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* KOLOM KANAN: Rincian Pembayaran & Lakukan Pembayaran (5 Kolom) */}
            <div className="lg:col-span-5 flex flex-col gap-space-xl">
              {/* Kartu Rincian Pembayaran Dinamis */}
              <div className="bg-surface-container-lowest rounded-2xl p-space-lg shadow-sm">
                <div className="flex items-center justify-between pb-space-sm mb-space-md">
                  <div className="flex items-center gap-space-xs">
                    <Icon className="text-primary text-[22px]">
                      receipt_long
                    </Icon>
                    <h3 className="font-headline-sm text-headline-sm text-on-surface">
                      Rincian Pembayaran
                    </h3>
                  </div>
                </div>

                {/* Tabel Perhitungan Biaya Sewa */}
                <div className="space-y-space-sm font-body-md text-body-md text-on-surface-variant">
                  <div className="flex justify-between items-center py-1">
                    <div>
                      <span className="text-on-surface font-medium">
                        Sewa {selectedUnit.code}
                      </span>
                      <span className="block font-body-sm text-body-sm text-on-surface-variant">
                        ({selectedDuration} Bulan x{" "}
                        {formatIDR(selectedUnit.price)})
                      </span>
                    </div>
                    <span className="text-on-surface font-semibold">
                      {formatIDR(grossRoomTotal)}
                    </span>
                  </div>

                  {/* Baris Diskon Paket (Tampil Jika Ada Diskon) */}
                  {selectedDiscountRate > 0 && (
                    <div className="flex justify-between items-center py-1 text-secondary">
                      <span>
                        Diskon Paket Sewa ({selectedDiscountRate * 100}%)
                      </span>
                      <span className="font-semibold">
                        - {formatIDR(discountAmount)}
                      </span>
                    </div>
                  )}

                  {/* Total Akhir Pembayaran */}
                  <div className="pt-space-md mt-space-md bg-surface-container-low p-space-md rounded-xl">
                    <div className="flex justify-between items-center">
                      <div>
                        <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider block">
                          Total Pembayaran
                        </span>
                        <span className="font-body-sm text-body-sm text-on-surface-variant">
                          Lunas pada tagihan pertama
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="font-headline-lg text-headline-lg text-primary font-bold tracking-tight">
                          {formatIDR(grandTotal)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Kartu Kanal Pembayaran & Tombol Lanjut ke Pembayaran */}
              <div className="bg-surface-container-lowest rounded-2xl p-space-lg shadow-sm">
                <div className="flex items-center gap-space-xs mb-space-md">
                  <Icon className="text-primary text-[22px]">
                    shield_with_heart
                  </Icon>
                  <div>
                    <h3 className="font-headline-sm text-headline-sm text-on-surface">
                      Lakukan Pembayaran
                    </h3>
                  </div>
                </div>

                {/* Daftar Kanal Pembayaran yang Didukung */}
                <div className="mb-space-md">
                  <span className="block font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider mb-2 font-bold">
                    Kanal Pembayaran yang Didukung
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {PAYMENT_CHANNELS.map((channel) => (
                      <span
                        key={channel.label}
                        className="px-2.5 py-1 bg-surface-container rounded-lg font-label-sm text-label-sm font-semibold text-on-surface flex items-center gap-1.5"
                      >
                        <Icon className="text-primary text-[16px]">
                          {channel.icon}
                        </Icon>
                        {channel.label}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Tombol Aksi Gateway Pembayaran */}
                <div className="mt-space-lg pt-space-sm">
                  <button
                    type="button"
                    disabled={isProcessingPayment}
                    onClick={handleProceedToPayment}
                    className="w-full h-14 bg-primary hover:bg-primary-container text-on-primary font-headline-sm text-headline-sm font-bold rounded-xl shadow-lg hover:shadow-xl active:scale-[0.99] transition-all flex items-center justify-center gap-space-sm cursor-pointer disabled:opacity-75"
                  >
                    <span>
                      {isProcessingPayment
                        ? "Menyiapkan Pembayaran..."
                        : "Lanjut ke Pembayaran"}
                    </span>
                    <Icon
                      className={`text-[20px] ${
                        isProcessingPayment ? "animate-spin" : ""
                      }`}
                    >
                      {isProcessingPayment
                        ? "progress_activity"
                        : "arrow_forward"}
                    </Icon>
                  </button>
                  <p className="text-center font-body-sm text-body-sm text-on-surface-variant mt-3">
                    Dengan melanjutkan, Anda akan diarahkan ke server pembayaran
                    terenkripsi mitra kami.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer Utama Aplikasi */}
      <Footer onNavigate={onNavigate} />
    </div>
  );
}
