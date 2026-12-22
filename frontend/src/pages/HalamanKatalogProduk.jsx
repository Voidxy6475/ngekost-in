import { useEffect, useMemo, useRef, useState } from "react";
import CardKatalogProduk from "../components/CardKatalogProduk";
import Footer from "../components/Footer";
import Icon from "../components/Icon";
import Navbar from "../components/Navbar";
import { CATALOG_UNITS } from "../data/katalogData";
import { api } from "../services/api";

/**
 * HalamanKatalogProduk
 * Menampilkan daftar unit kamar KostHub secara lengkap beserta fitur:
 * - Pengurutan unit (Rekomendasi, Harga Terendah, Harga Tertinggi, Ukuran Terluas)
 * - Kartu produk modular via komponen CardKatalogProduk
 * - Navigasi ke Halaman Detail Pemesanan saat tombol "Pesan Sekarang" diklik
 * - Modal Komparasi Tipe Kamar & Fasilitas Komunal Gedung
 * - Modal Jadwal Survey Unit / Survey Virtual
 */
export default function HalamanKatalogProduk({ onNavigate, onOrderUnit }) {
  // ==========================================================================
  // STATE HALAMAN KATALOG PRODUK
  // ==========================================================================

  // State kriteria pengurutan, pagination & daftar kamar dari MongoDB
  const [sortBy, setSortBy] = useState("recommended");
  const [currentPage, setCurrentPage] = useState(1);
  const [units, setUnits] = useState([]);
  const [loadingUnits, setLoadingUnits] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .getRooms()
      .then((res) => {
        if (!active || !Array.isArray(res.data) || res.data.length === 0) return;
        const list = res.data.map((r) => ({
          ...r,
          code: r.code || `Kamar ${r.room_number}`,
          floorDetail: r.floor_detail || `${r.code} • ${r.floor}`,
          locationDesc: r.location_desc || "Gedung Utama NgeKost-In Sentral, Cilandak Barat, Jakarta Selatan.",
          sizeSqm: r.size_sqm ?? 12,
          type: r.gender_type || r.type || "Campur",
          tags: Array.isArray(r.tags) ? r.tags : Array.isArray(r.facilities) ? r.facilities : [],
          detailFacilities: Array.isArray(r.detail_facilities) ? r.detail_facilities : [],
          image: r.image || (Array.isArray(r.images) ? r.images[0] : "") || CATALOG_UNITS[0].image,
        }));
        setUnits(list);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingUnits(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // State modal komparasi fasilitas kamar & gedung
  const [isComparisonOpen, setIsComparisonOpen] = useState(false);
  const [comparisonTab, setComparisonTab] = useState("kamar");

  // State modal penjadwalan survey unit (kosong berarti tertutup)
  const [surveyUnitName, setSurveyUnitName] = useState("");
  const [surveyMode, setSurveyMode] = useState("fisik");
  const [surveyDate, setSurveyDate] = useState("");
  const [surveyTime, setSurveyTime] = useState("Pagi (10:00 - 12:00)");
  const [surveyWa, setSurveyWa] = useState("");

  // State notifikasi toast sementara
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  // Bersihkan timer toast saat komponen dibongkar
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Menampilkan notifikasi toast di pojok kanan bawah
  function showToastMessage(title, description) {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ title, description });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3200);
  }

  // Menghasilkan daftar unit kamar yang telah diurutkan sesuai pilihan pengguna
  const sortedUnits = useMemo(() => {
    const list = [...units];
    if (sortBy === "price-asc") {
      return list.sort((a, b) => a.price - b.price);
    }
    if (sortBy === "price-desc") {
      return list.sort((a, b) => b.price - a.price);
    }
    if (sortBy === "size-desc") {
      return list.sort((a, b) => b.sizeSqm - a.sizeSqm);
    }
    return list;
  }, [units, sortBy]);

  // Membuka modal survey dan mereset input tanggal/WA
  function handleOpenSurvey(unitTitle) {
    setSurveyUnitName(unitTitle);
    setSurveyMode("fisik");
    setSurveyDate("");
    setSurveyWa("");
  }

  // Menangani pengajuan jadwal survey unit ke MongoDB
  async function handleSurveySubmit(event) {
    event.preventDefault();
    const targetUnit = surveyUnitName;
    try {
      const res = await api.createSurvey({
        type: "survey",
        room_title: targetUnit,
        mode: surveyMode,
        date: surveyDate,
        time_slot: surveyTime,
        whatsapp: surveyWa,
      });
      setSurveyUnitName("");
      showToastMessage("Jadwal Survey Diajukan", res.message);
    } catch (err) {
      showToastMessage("Gagal Mengajukan Survey", err.message);
    }
  }

  // Menangani klik tombol Waiting List pada kamar yang masih terisi
  async function handleWaitingList(unit) {
    const wa = window.prompt(
      `Masukkan nomor WhatsApp Anda untuk antrean waiting list ${unit.title}:`,
      "0812"
    );
    if (!wa) return;
    try {
      const res = await api.createSurvey({
        type: "waiting_list",
        room_id: unit.id,
        room_title: unit.title,
        whatsapp: wa.trim(),
      });
      showToastMessage("Terdaftar di Waiting List", res.message);
    } catch (err) {
      showToastMessage("Gagal Mendaftar Waiting List", err.message);
    }
  }

  return (
    <div className="min-h-screen bg-surface font-jakarta text-on-surface antialiased flex flex-col justify-between">
      {/* Bilah Navigasi Utama */}
      <Navbar onNavigate={onNavigate} activePage="katalog" />

      {/* Konten Utama Katalog Produk */}
      <main className="w-full flex-1 pt-20 bg-surface">
        <div className="flex flex-col w-full">
          {/* ================================================================
              HEADER KATALOG DENGAN EFEK CAHAYA AMBIEN
              ================================================================ */}
          <div className="relative w-full overflow-hidden">
            <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[700px] h-72 bg-gradient-to-r from-primary/10 via-secondary-container/20 to-tertiary-fixed/30 blur-3xl pointer-events-none rounded-full" />

            <div className="max-w-7xl mx-auto px-margin md:px-margin-desktop pt-8 pb-6 relative">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary-container/40 text-on-secondary-container font-label-sm text-label-sm tracking-wide uppercase">
                    <span className="w-2 h-2 rounded-full bg-secondary animate-pulse" />
                    Katalog Real-Time 2025
                  </div>
                  <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">
                    Eksplorasi Kamar &amp; Fasilitas KostHub
                  </h1>
                  <p className="font-body-lg text-body-lg text-on-surface-variant max-w-2xl">
                    Temukan kamar idaman dengan fasilitas terlengkap dan sistem
                    booking transparan, tanpa perantara, dan verifikasi fisik
                    100%.
                  </p>
                </div>

                {/* Tombol Akses Cepat Matriks Komparasi */}
                <button
                  type="button"
                  onClick={() => setIsComparisonOpen(true)}
                  className="self-start md:self-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-container-lowest text-primary font-label-md text-label-md shadow-sm hover:bg-surface-container transition-colors"
                >
                  <Icon className="text-[20px]">compare</Icon>
                  <span>Bandingkan Tipe &amp; Fasilitas</span>
                </button>
              </div>
            </div>
          </div>

          {/* ================================================================
              GRID KATALOG KAMAR (SEMUA UNIT + PAGINATION 8 DATA/HALAMAN)
              ================================================================ */}
          <section
            id="katalog-grid"
            className="max-w-7xl mx-auto w-full px-margin md:px-margin-desktop mb-16"
          >
            {/* Baris Judul & Kontrol Urutkan */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="font-headline-sm text-headline-sm text-on-surface">
                  Pilihan Kamar NgeKost-In
                </h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  {(() => {
                    const perPage = 8;
                    const start = sortedUnits.length === 0 ? 0 : (Math.min(currentPage, Math.max(1, Math.ceil(sortedUnits.length / perPage))) - 1) * perPage + 1;
                    const end = Math.min(Math.min(currentPage, Math.max(1, Math.ceil(sortedUnits.length / perPage))) * perPage, sortedUnits.length);
                    return `Menampilkan ${start}–${end} dari ${sortedUnits.length} unit kamar`;
                  })()}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <label
                  htmlFor="catalog-sort"
                  className="font-label-sm text-label-sm text-on-surface-variant"
                >
                  Urutkan:
                </label>
                <select
                  id="catalog-sort"
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="bg-surface-container-lowest text-on-surface font-label-sm text-label-sm px-3 py-1.5 rounded-lg shadow-sm outline-none cursor-pointer"
                >
                  <option value="recommended">Rekomendasi Terbaik</option>
                  <option value="price-asc">Harga Terendah</option>
                  <option value="price-desc">Harga Tertinggi</option>
                  <option value="size-desc">Ukuran Terluas</option>
                </select>
              </div>
            </div>

            {/* Grid Kartu Unit Kamar */}
            {loadingUnits ? (
              <div className="flex items-center justify-center py-20 text-primary">
                <Icon className="text-4xl animate-spin mr-2">progress_activity</Icon>
                <span className="font-label-lg text-label-lg">
                  Memuat daftar kamar...
                </span>
              </div>
            ) : (() => {
              const ITEMS_PER_PAGE = 8;
              const totalPages = Math.max(1, Math.ceil(sortedUnits.length / ITEMS_PER_PAGE));
              const safePage = Math.min(currentPage, totalPages);
              const paginatedUnits = sortedUnits.slice(
                (safePage - 1) * ITEMS_PER_PAGE,
                safePage * ITEMS_PER_PAGE
              );

              function goToPage(pageNum) {
                setCurrentPage(pageNum);
                document
                  .getElementById("katalog-grid")
                  ?.scrollIntoView({ behavior: "smooth", block: "start" });
              }

              return (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {paginatedUnits.map((unit) => (
                      <CardKatalogProduk
                        key={unit.id}
                        unit={unit}
                        onOrder={onOrderUnit}
                        onWaitingList={handleWaitingList}
                        onSurvey={handleOpenSurvey}
                      />
                    ))}
                  </div>

                  {totalPages > 1 && (
                    <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 bg-surface-container-lowest rounded-2xl px-5 py-3.5 shadow-sm">
                      <span className="font-body-sm text-body-sm text-on-surface-variant">
                        Halaman{" "}
                        <strong className="text-on-surface">{safePage}</strong>{" "}
                        dari{" "}
                        <strong className="text-on-surface">{totalPages}</strong>{" "}
                        ({sortedUnits.length} unit)
                      </span>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={safePage === 1}
                          onClick={() => goToPage(Math.max(1, safePage - 1))}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface-container-low text-on-surface font-label-sm text-label-sm hover:bg-surface-container disabled:opacity-40 transition-colors"
                        >
                          <Icon className="text-[18px]">chevron_left</Icon>
                          Sebelumnya
                        </button>

                        {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                          (num) => (
                            <button
                              key={num}
                              type="button"
                              onClick={() => goToPage(num)}
                              className={`w-9 h-9 rounded-lg font-label-sm text-label-sm font-bold transition-colors ${
                                safePage === num
                                  ? "bg-primary text-on-primary shadow-sm"
                                  : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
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
                            goToPage(Math.min(totalPages, safePage + 1))
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface-container-low text-on-surface font-label-sm text-label-sm hover:bg-surface-container disabled:opacity-40 transition-colors"
                        >
                          Selanjutnya
                          <Icon className="text-[18px]">chevron_right</Icon>
                        </button>
                      </div>
                    </div>
                  )}
                </>
              );
            })()}
          </section>
        </div>
      </main>

      {/* Footer Utama Aplikasi */}
      <Footer onNavigate={onNavigate} />

      {/* ====================================================================
          MODAL 1: KOMPARASI FASILITAS KAMAR & FASILITAS UMUM GEDUNG
          ==================================================================== */}
      {isComparisonOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-surface/40 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsComparisonOpen(false);
          }}
        >
          <div className="bg-surface-container-lowest w-full max-w-4xl max-h-[90vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden">
            {/* Header Modal Komparasi */}
            <div className="px-6 py-5 bg-surface-container-low flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Icon className="text-primary text-2xl">compare</Icon>
                <div>
                  <h3 className="font-headline-sm text-headline-sm text-on-surface">
                    Matriks Komparasi Tipe Kamar &amp; Gedung
                  </h3>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    Bandingkan rincian fasilitas eksklusif kamar dan benefit
                    komunal KostHub
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup matriks komparasi"
                onClick={() => setIsComparisonOpen(false)}
                className="w-9 h-9 rounded-full bg-surface-container hover:bg-surface-container-high flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
              >
                <Icon className="text-xl">close</Icon>
              </button>
            </div>

            {/* Tab Switcher Modal Komparasi */}
            <div className="flex bg-surface-container-low px-6">
              <button
                type="button"
                onClick={() => setComparisonTab("kamar")}
                className={`py-3 px-4 font-label-md text-label-md transition-all flex items-center gap-2 cursor-pointer ${
                  comparisonTab === "kamar"
                    ? "text-primary font-bold border-b-2 border-primary"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <Icon className="text-sm">meeting_room</Icon>
                Komparasi Tipe Kamar
              </button>
              <button
                type="button"
                onClick={() => setComparisonTab("gedung")}
                className={`py-3 px-4 font-label-md text-label-md transition-all flex items-center gap-2 cursor-pointer ${
                  comparisonTab === "gedung"
                    ? "text-primary font-bold border-b-2 border-primary"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <Icon className="text-sm">apartment</Icon>
                Fasilitas Komunal Gedung
              </button>
            </div>

            {/* Isi Matriks Komparasi */}
            <div className="p-6 overflow-y-auto flex-1">
              {comparisonTab === "kamar" ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left font-body-sm text-body-sm">
                    <thead>
                      <tr className="bg-surface-container-low text-on-surface font-label-sm text-label-sm">
                        <th className="p-3 rounded-l-xl">
                          Fasilitas / Spesifikasi
                        </th>
                        <th className="p-3 text-center">Standard (3x3m)</th>
                        <th className="p-3 text-center">Superior (3.5x4m)</th>
                        <th className="p-3 text-center bg-primary/5 text-primary">
                          Deluxe Balcony (4x4m)
                        </th>
                        <th className="p-3 text-center rounded-r-xl">
                          VIP Loft (5x5m)
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-container-low">
                      <tr>
                        <td className="p-3 font-medium text-on-surface">
                          Ukuran Kasur
                        </td>
                        <td className="p-3 text-center text-on-surface-variant">
                          Single (100x200)
                        </td>
                        <td className="p-3 text-center text-on-surface-variant">
                          Single Bed (120x200)
                        </td>
                        <td className="p-3 text-center bg-primary/5 text-primary font-semibold">
                          Queen (160x200)
                        </td>
                        <td className="p-3 text-center font-bold text-on-surface">
                          King Size (180x200)
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 font-medium text-on-surface">
                          Kamar Mandi Dalam
                        </td>
                        <td className="p-3 text-center">
                          <Icon className="text-secondary text-lg">check</Icon>
                        </td>
                        <td className="p-3 text-center">
                          <Icon className="text-secondary text-lg">check</Icon>
                        </td>
                        <td className="p-3 text-center bg-primary/5 text-secondary">
                          <Icon className="text-lg">check</Icon>
                        </td>
                        <td className="p-3 text-center">
                          <Icon className="text-secondary text-lg">check</Icon>
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 font-medium text-on-surface">
                          Water Heater
                        </td>
                        <td className="p-3 text-center text-outline">-</td>
                        <td className="p-3 text-center">
                          <Icon className="text-secondary text-lg">check</Icon>
                        </td>
                        <td className="p-3 text-center bg-primary/5 text-secondary">
                          <Icon className="text-lg">check</Icon>
                        </td>
                        <td className="p-3 text-center">
                          <Icon className="text-secondary text-lg">check</Icon>
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 font-medium text-on-surface">
                          Balkon Pribadi
                        </td>
                        <td className="p-3 text-center text-outline">-</td>
                        <td className="p-3 text-center text-outline">-</td>
                        <td className="p-3 text-center bg-primary/5 text-secondary">
                          <Icon className="text-lg">check</Icon>
                        </td>
                        <td className="p-3 text-center">
                          <Icon className="text-secondary text-lg">check</Icon>
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 font-medium text-on-surface">
                          Smart TV Privat
                        </td>
                        <td className="p-3 text-center text-outline">-</td>
                        <td className="p-3 text-center text-outline">-</td>
                        <td className="p-3 text-center bg-primary/5 text-outline">
                          Opsional
                        </td>
                        <td className="p-3 text-center">
                          <Icon className="text-secondary text-lg">check</Icon>{" "}
                          (43&quot; 4K)
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 font-medium text-on-surface">
                          Kulkas Mini &amp; Pantry Sink
                        </td>
                        <td className="p-3 text-center text-outline">-</td>
                        <td className="p-3 text-center text-outline">-</td>
                        <td className="p-3 text-center bg-primary/5 text-outline">
                          -
                        </td>
                        <td className="p-3 text-center">
                          <Icon className="text-secondary text-lg">check</Icon>
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 font-medium text-on-surface">
                          Estimasi Biaya / Bulan
                        </td>
                        <td className="p-3 text-center font-bold text-on-surface">
                          Rp 1,4 - 1,5 Jt
                        </td>
                        <td className="p-3 text-center font-bold text-on-surface">
                          Rp 1,6 - 1,7 Jt
                        </td>
                        <td className="p-3 text-center bg-primary/5 font-bold text-primary">
                          Rp 1,85 - 2,2 Jt
                        </td>
                        <td className="p-3 text-center font-bold text-on-surface">
                          Rp 2,8 - 3,2 Jt
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-surface-container-low p-4 rounded-xl flex items-start gap-3">
                    <Icon className="text-primary text-xl">kitchen</Icon>
                    <div>
                      <h5 className="font-label-md text-label-md text-on-surface font-bold">
                        Dapur Bersama Lengkap
                      </h5>
                      <p className="font-body-sm text-body-sm text-on-surface-variant">
                        LPG disediakan pengelola gratis, microwave, alat masak
                        higienis, dispenser dingin &amp; panas.
                      </p>
                    </div>
                  </div>
                  <div className="bg-surface-container-low p-4 rounded-xl flex items-start gap-3">
                    <Icon className="text-primary text-xl">garage_home</Icon>
                    <div>
                      <h5 className="font-label-md text-label-md text-on-surface font-bold">
                        Parkiran Kanopi Berlapis
                      </h5>
                      <p className="font-body-sm text-body-sm text-on-surface-variant">
                        Kapasitas 40 motor + 8 slot mobil dengan pengamanan
                        portal elektrik &amp; CCTV 24 jam.
                      </p>
                    </div>
                  </div>
                  <div className="bg-surface-container-low p-4 rounded-xl flex items-start gap-3">
                    <Icon className="text-primary text-xl">
                      local_laundry_service
                    </Icon>
                    <div>
                      <h5 className="font-label-md text-label-md text-on-surface font-bold">
                        Area Cuci &amp; Jemur Rooftop
                      </h5>
                      <p className="font-body-sm text-body-sm text-on-surface-variant">
                        Mesin cuci otomatis koin/app, setrika komunal, serta
                        area jemur terlindung hujan.
                      </p>
                    </div>
                  </div>
                  <div className="bg-surface-container-low p-4 rounded-xl flex items-start gap-3">
                    <Icon className="text-primary text-xl">desk</Icon>
                    <div>
                      <h5 className="font-label-md text-label-md text-on-surface font-bold">
                        Co-Working &amp; Ruang Tamu
                      </h5>
                      <p className="font-body-sm text-body-sm text-on-surface-variant">
                        Area santai ber-AC dengan colokan listrik berlimpah,
                        nyaman untuk WFH atau menerima tamu.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Modal Komparasi */}
            <div className="px-6 py-4 bg-surface-container-low flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsComparisonOpen(false)}
                className="px-5 py-2.5 rounded-xl bg-surface-container-lowest text-on-surface font-label-md text-label-md hover:bg-surface-container-high transition-colors"
              >
                Tutup Matriks
              </button>
              <button
                type="button"
                onClick={() => setIsComparisonOpen(false)}
                className="px-5 py-2.5 rounded-xl bg-primary text-on-primary font-label-md text-label-md hover:bg-primary-container transition-colors shadow-sm"
              >
                Terapkan ke Pencarian
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL 2: JADWAL SURVEY VIRTUAL / FISIK
          ==================================================================== */}
      {surveyUnitName && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-surface/40 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSurveyUnitName("");
          }}
        >
          <div className="bg-surface-container-lowest w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden">
            {/* Header Modal Survey */}
            <div className="px-6 py-5 bg-surface-container-low flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Icon className="text-primary text-2xl">calendar_month</Icon>
                <h3 className="font-headline-sm text-headline-sm text-on-surface">
                  Jadwalkan Survey Kamar
                </h3>
              </div>
              <button
                type="button"
                aria-label="Tutup modal survey"
                onClick={() => setSurveyUnitName("")}
                className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                <Icon className="text-lg">close</Icon>
              </button>
            </div>

            {/* Form Jadwal Survey */}
            <form className="p-6 space-y-4" onSubmit={handleSurveySubmit}>
              <div>
                <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1">
                  Target Unit
                </label>
                <input
                  type="text"
                  readOnly
                  value={surveyUnitName}
                  className="w-full bg-surface-container-low text-on-surface font-bold font-body-md text-body-md px-3 py-2 rounded-xl outline-none"
                />
              </div>

              <div>
                <label className="block font-label-sm text-label-sm text-on-surface-variant mb-1">
                  Pilih Metode Survey
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setSurveyMode("fisik")}
                    className={`p-3 rounded-xl text-center font-label-md text-label-md transition-all ${
                      surveyMode === "fisik"
                        ? "bg-primary text-on-primary"
                        : "bg-surface-container-low text-on-surface"
                    }`}
                  >
                    Survey Langsung (Fisik)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSurveyMode("virtual")}
                    className={`p-3 rounded-xl text-center font-label-md text-label-md transition-all ${
                      surveyMode === "virtual"
                        ? "bg-primary text-on-primary"
                        : "bg-surface-container-low text-on-surface"
                    }`}
                  >
                    Video Call (Virtual 360°)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="survey-date"
                    className="block font-label-sm text-label-sm text-on-surface-variant mb-1"
                  >
                    Tanggal
                  </label>
                  <input
                    id="survey-date"
                    type="date"
                    required
                    value={surveyDate}
                    onChange={(e) => setSurveyDate(e.target.value)}
                    className="w-full bg-surface-container-low text-on-surface font-body-sm text-body-sm px-3 py-2 rounded-xl outline-none focus:bg-surface-container-lowest transition-all"
                  />
                </div>
                <div>
                  <label
                    htmlFor="survey-time"
                    className="block font-label-sm text-label-sm text-on-surface-variant mb-1"
                  >
                    Sesi Waktu
                  </label>
                  <select
                    id="survey-time"
                    value={surveyTime}
                    onChange={(e) => setSurveyTime(e.target.value)}
                    className="w-full bg-surface-container-low text-on-surface font-body-sm text-body-sm px-3 py-2 rounded-xl outline-none"
                  >
                    <option>Pagi (10:00 - 12:00)</option>
                    <option>Siang (13:00 - 15:00)</option>
                    <option>Sore (16:00 - 18:00)</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="survey-wa"
                  className="block font-label-sm text-label-sm text-on-surface-variant mb-1"
                >
                  Nomor WhatsApp Aktif
                </label>
                <input
                  id="survey-wa"
                  type="tel"
                  required
                  value={surveyWa}
                  onChange={(e) => setSurveyWa(e.target.value)}
                  placeholder="0812-xxxx-xxxx"
                  className="w-full bg-surface-container-low text-on-surface font-body-sm text-body-sm px-3 py-2 rounded-xl outline-none focus:bg-surface-container-lowest transition-all"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-primary text-on-primary font-label-lg text-label-lg hover:bg-primary-container transition-all shadow-md"
                >
                  Konfirmasi Jadwal Survey
                </button>
                <p className="text-center font-body-sm text-body-sm text-on-surface-variant mt-2">
                  Gratis tanpa pungutan biaya reservasi survei.
                </p>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ====================================================================
          NOTIFIKASI TOAST SIMULASI
          ==================================================================== */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-50 bg-inverse-surface text-inverse-on-surface px-space-md py-3 rounded-xl shadow-xl flex items-center gap-space-sm transition-all duration-300"
        >
          <Icon className="text-secondary-fixed text-xl">task_alt</Icon>
          <div className="flex flex-col">
            <span className="font-label-md text-label-md font-bold">
              {toast.title}
            </span>
            <span className="font-body-sm text-body-sm opacity-90">
              {toast.description}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
