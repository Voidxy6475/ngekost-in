import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";
import Footer from "../components/Footer";
import Icon from "../components/Icon";
import Navbar from "../components/Navbar";

// ============================================================================
// DATA STATIS HALAMAN BERANDA
// ============================================================================

// Daftar pilihan unit kamar unggulan yang ditampilkan pada katalog beranda
const rooms = [
  {
    id: 1,
    name: "Deluxe Balcony Suite",
    property: "KostHub Cilandak Residence",
    rating: "4.9",
    size: "4x5m",
    floor: "Lantai 3 Selatan",
    description: "Balkon Pribadi",
    type: "campur",
    location: "jaksel",
    price: 2850000,
    available: 2,
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDQ4S88B2P5BhgyEI07AYpGDxWwljo2kK8bcfd_q6Wrr7g0KxxF4fv68sCWPgMx-Jq0O56R2lUO7c-U_ci4vtYm03gZOcgf8CgwHLT4K7Udqw8by_iSRzOXY4X0hA_lbJ2h_YJMR5OpErHQGPZfkoqgePSTQAVwEc-f_yVW187miQsoeFBIJUL642b9jmA6D771f9-IHX-PlMZzCyDt05UHHfOWi_20",
    facilities: ["AC Daikin", "Kamar Mandi Dalam", "Workstation"],
  },
  {
    id: 2,
    name: "Studio Executive Pantry",
    property: "KostHub Kuningan Executive",
    rating: "5.0",
    size: "5x5m",
    floor: "Lantai 2",
    description: "Studio Premium",
    type: "putri",
    location: "jaksel",
    price: 3600000,
    available: 1,
    image:
      "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?q=80&w=1200",
    facilities: ["Mini Pantry", 'Smart TV 43"', "Smart Door Lock"],
  },
  {
    id: 3,
    name: "Standard Cozy Single",
    property: "KostHub Margonda Depok",
    rating: "4.8",
    size: "3.5x4m",
    floor: "Lantai 1 Timur",
    description: "Dekat Akses Kampus",
    type: "putra",
    location: "depok",
    price: 1950000,
    available: 4,
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDsj9FctQ26lhaIN6YlHRCYgL6LfRRF5mXwAdu2rFY5TgYdR_8HevE8RHtHAD4ZYt9uUwiXFgphRF-wGh7EPl9MVEnNoQR73kpan_umSUhZEEgtTSIOfLgWI2lLXxac2v7dppixLANpZulc9-9bYSUihvL5pRYYwlJM01mjTvb0cz-SJVHJ-grt64ClbjxeslAXFYWm56jjuo5mKCvD57LX_zuDbbU3C3ZhErpR5NI",
    facilities: ["Springbed 120x200", "Wi-Fi Mesh 100Mbps", "Cleaning 2x/bln"],
  },
];

// Daftar fitur unggulan sistem pengelolaan KostHub
const features = [
  {
    icon: "qr_code_scanner",
    title: "Smart Billing QRIS",
    description:
      "Tagihan bulanan otomatis terkirim ke WhatsApp. Pembayaran instan via QRIS dan Virtual Account tanpa perlu konfirmasi manual.",
    footer: "Verifikasi 3 Detik",
  },
  {
    icon: "event_available",
    title: "Anti-Double Booking",
    description:
      "Kalender okupansi tersinkronisasi real-time. Menjamin ketersediaan unit yang dipesan tanpa tumpang tindih.",
    footer: "Kalender Terintegrasi",
  },
  {
    icon: "home_repair_service",
    title: "Tiket Servis Digital",
    description:
      "AC bocor atau keran rusak? Cukup unggah foto di aplikasi. Status pengerjaan teknisi dan estimasi perbaikan dapat dilacak.",
    footer: "SLA Perbaikan < 24 Jam",
  },
  {
    icon: "chair",
    title: "Full Furnished Estetik",
    description:
      "Unit kamar dilengkapi furnitur modern, kasur berkualitas, meja kerja ergonomis, dan fasilitas penunjang lainnya.",
    footer: "Tinggal Bawa Koper",
  },
];

// Daftar fasilitas komunal utama yang tersedia di properti KostHub
const amenities = [
  {
    icon: "kitchen",
    title: "Dapur Bersama Lengkap & Higienis",
    description:
      "Dilengkapi kompor induksi ganda, microwave, dispenser air RO, kulkas komunal, dan exhaust filter modern.",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuAxS4G4JI69QOzBOCbD0UH_SOIg7DtlwPSQnj3kvgEFO6unvkWzZ8xx8mGgsbLVCKWjjPFMiP-K8CpkARjzhdb_r8mcsez_IeP9zJwmJWB-NTTFequNmgsOCZekYbZwa0TUCBFjRG7hhJIiHJSTcaZl8grOvaxA1101aZYxHbGzYNso2W9kgkjSPa-DVujlqQI4ODtIkztij0AtB-jv1prKrQAaAerlN0ZQMc1z5j8",
    size: "large",
  },
  {
    icon: "laptop_mac",
    title: "Co-Working Lounge",
    description:
      "Meja komunal luas, colokan listrik setiap kursi, quiet room untuk Zoom call, serta free coffee machine.",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDlnuFdn14JYoXxuVuvkwubeZgM25iy3UA8B1rfSMbzmFZ_mkt75uWEL5nFY1byJCdm1ipM5Jq-QvXQd9LVCQNICg2JNDthOeg-9suZ40D5yYUoyPIc17qZcTlXGrylkCnaLDt-gabw8-4W9LL9L-18HqdfIZiC0Pd2KPoXm9xwlm819Pl8GzJ5z8dLw3DETkqQsdvurTSinpFr4LXzsarns8VTo4umjhP5EOHEFoU",
    size: "small",
  },
];

// Daftar testimoni dari penghuni maupun pemilik kost mitra KostHub
const testimonials = [
  {
    initials: "DH",
    name: "Dimas Herlambang",
    role: "Penghuni di KostHub Kuningan (Software Engineer)",
    quote:
      "Paling juara fitur lapor kerusakannya! Kemarin AC kamar sempat kurang dingin pas tengah malam, bikin tiket di web, jam 9 pagi teknisi KostHub sudah datang dan selesai diservis. Tidak perlu repot cari kontak tukang.",
  },
  {
    initials: "IW",
    name: "Ibu Indrawati",
    role: "Pemilik Kost Melati Residence Depok (18 Kamar)",
    quote:
      "Dulu saya pegang 18 kamar kost di Margonda pusing tiap tanggal 1 tagih satu-satu lewat WA. Sejak pakai KostHub, tagihan QRIS terkirim otomatis, uang langsung masuk rekening tanpa rekap buku kas.",
  },
  {
    initials: "SA",
    name: "Siti Anindya",
    role: "Penghuni di KostHub Cilandak (Product Designer)",
    quote:
      "Kosan terbersih dan paling aman yang pernah saya sewa selama kuliah di Jakarta. Akses fingerprint bikin tenang pulang lembur dari kantor magang, dan dapurnya benar-benar lengkap.",
  },
];

// ============================================================================
// KOMPONEN-KOMPONEN SEKSI HALAMAN BERANDA
// ============================================================================

/**
 * Seksi Hero
 * Menampilkan judul utama, ajakan bertindak (CTA), ringkasan statistik properti,
 * gambar kamar unggulan, serta widget form pencarian cepat berdasarkan filter.
 */
function Hero({ onSearch, onNavigate }) {
  const { isAuthenticated, isAdmin } = useAuth();
  // State lokal untuk filter pencarian kamar sebelum dikirim ke daftar kamar
  const [location, setLocation] = useState("all");
  const [type, setType] = useState("all");
  const [budget, setBudget] = useState("all");

  // Menangani pengiriman form pencarian dan menggulir halus ke seksi katalog kamar
  function handleSubmit(event) {
    event.preventDefault();
    onSearch({ location, type, budget });
    document.getElementById("kamar")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <section
      id="beranda"
      className="bg-gradient-to-b from-[#eff4ff] via-[#f8f9ff] to-[#f8f9ff] pb-20 pt-32"
    >
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        {/* Lencana status ekosistem */}
        <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-[#d5e3fc]/60 px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#00685f]">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#006c49]" />
          Ekosistem Kost Terpadu #1 di Indonesia
        </div>

        {/* Grid 2 kolom: Konten teks kiri & visual kartu kamar kanan */}
        <div className="mb-16 grid items-center gap-12 lg:grid-cols-2">
          {/* Kolom Kiri: Headline, Deskripsi, Tombol CTA, dan Statistik */}
          <div>
            <h1 className="text-4xl font-bold leading-tight tracking-tight text-[#0d1c2e] md:text-5xl">
              Solusi Cerdas Pengelolaan &amp; Hunian Kost{" "}
              <span className="font-serif italic text-[#00685f]">
                Masa Kini.
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-8 text-slate-600">
              Satu atap untuk kenyamanan sewa tanpa ribet bagi anak kost, serta
              transparansi penuh pembukuan dan okupansi otomatis bagi pemilik
              hunian kos modern.
            </p>

            {/* Tombol CTA Utama */}
            <div className="mt-8 flex flex-wrap gap-4">
              <a
                href="#search-widget"
                className="flex items-center gap-2 rounded-xl bg-[#00685f] px-7 py-4 font-semibold text-white shadow-lg shadow-[#00685f]/20 transition hover:bg-[#008378]"
              >
                <Icon>search</Icon>
                Cari Kamar Sekarang
              </a>
              <a
                href={isAuthenticated ? "#portal-penghuni" : "#login"}
                onClick={(e) => {
                  e.preventDefault();
                  if (isAuthenticated) {
                    onNavigate?.(isAdmin ? "admin-dashboard" : "profil");
                  } else {
                    onNavigate?.("login");
                  }
                }}
                className="flex items-center gap-2 rounded-xl bg-white px-7 py-4 font-semibold text-slate-800 shadow-sm transition hover:bg-slate-100"
              >
                <Icon className="text-[#006577]">key</Icon>
                {isAuthenticated ? "Buka Portal Penghuni" : "Masuk Portal Penghuni"}
              </a>
            </div>

            {/* Kartu Mini Statistik Platform */}
            <div className="mt-10 grid max-w-lg grid-cols-3 gap-3">
              {[
                { icon: "apartment", value: "98%", label: "Rata-rata Okupansi" },
                { icon: "videocam", value: "24/7", label: "CCTV & Smart Gate" },
                { icon: "wifi", value: "300M", label: "Wifi Dedicated" },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl bg-white p-4 shadow-sm"
                >
                  <Icon className="text-xl text-[#00685f]">{stat.icon}</Icon>
                  <p className="mt-1 text-lg font-bold text-[#00685f]">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Kolom Kanan: Foto Kamar Hero + Kartu Overlay Harga & Okupansi */}
          <div className="relative mx-auto w-full max-w-lg">
            <div className="relative h-[480px] overflow-hidden rounded-[2rem] bg-slate-200 shadow-2xl">
              <img
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuAR6osdcnCsdm_4ym8VbVDfBA6E1NUXF5Dlhbezlft8kI4mrNFnwEZwy7hNGXuqbltw6px_zthlRq0zSmC8pbLvM8_1vPwQtMzZy6cEivod7O-pwJ5zlzL29IZOm9VVxk-iYArFZr8rMAnX6TbS7BpuJwvab-10Wsml8ZJ4Jc5oqvFbBbuPSU6HDO3M4Gp_3lxpvJA5uOanRaIrAAOr1-KwvP1J3eAwDz3dx88Q89U"
                alt="Interior kamar kost modern"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />

              {/* Kartu Informasi Unit Siap Huni */}
              <div className="absolute bottom-6 left-5 right-5 flex items-center justify-between gap-3 rounded-2xl bg-white/90 p-4 shadow-lg backdrop-blur-md">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#6cf8bb] text-[#00685f]">
                    <Icon>verified</Icon>
                  </div>
                  <div>
                    <p className="font-bold text-slate-900">Unit Siap Huni</p>
                    <p className="text-xs text-slate-500">
                      Inspeksi higienis &amp; terverifikasi
                    </p>
                  </div>
                </div>
                <p className="whitespace-nowrap font-bold text-[#00685f]">
                  Rp 2.4jt
                  <span className="text-xs font-normal text-slate-500">
                    /bln
                  </span>
                </p>
              </div>
            </div>

            {/* Lencana Mengambang Jumlah Kamar Aktif */}
            <div className="absolute -left-3 top-5 hidden items-center gap-3 rounded-2xl bg-white px-5 py-3 shadow-xl sm:flex md:-left-6">
              <span className="h-3 w-3 animate-ping rounded-full bg-[#006c49]" />
              <p className="text-sm font-bold text-slate-800">
                1,420+ Kamar Aktif Tersewa
              </p>
            </div>
          </div>
        </div>

        {/* Widget Pencarian Cepat (Lokasi, Tipe Penghuni, dan Rentang Budget) */}
        <form
          id="search-widget"
          onSubmit={handleSubmit}
          className="grid grid-cols-1 items-center gap-4 rounded-3xl bg-white p-5 shadow-xl md:grid-cols-2 lg:grid-cols-4"
        >
          {/* Filter Lokasi */}
          <div className="flex items-center gap-3 rounded-2xl bg-[#eff4ff] p-4">
            <Icon className="text-2xl text-[#00685f]">location_on</Icon>
            <div className="w-full">
              <label
                htmlFor="filter-location"
                className="mb-1 block text-xs font-bold text-slate-500"
              >
                Lokasi / Area Kost
              </label>
              <select
                id="filter-location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full bg-transparent text-sm font-semibold outline-none"
              >
                <option value="all">Semua Lokasi</option>
                <option value="jaksel">Jakarta Selatan</option>
                <option value="jakbar">Jakarta Barat</option>
                <option value="depok">Depok</option>
                <option value="bandung">Bandung</option>
                <option value="jogja">Yogyakarta</option>
              </select>
            </div>
          </div>

          {/* Filter Tipe Penghuni */}
          <div className="flex items-center gap-3 rounded-2xl bg-[#eff4ff] p-4">
            <Icon className="text-2xl text-[#00685f]">wc</Icon>
            <div className="w-full">
              <label
                htmlFor="filter-type"
                className="mb-1 block text-xs font-bold text-slate-500"
              >
                Tipe Penghuni
              </label>
              <select
                id="filter-type"
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full bg-transparent text-sm font-semibold outline-none"
              >
                <option value="all">Semua Tipe</option>
                <option value="putra">Khusus Putra</option>
                <option value="putri">Khusus Putri</option>
                <option value="campur">Campur</option>
              </select>
            </div>
          </div>

          {/* Filter Rentang Budget */}
          <div className="flex items-center gap-3 rounded-2xl bg-[#eff4ff] p-4">
            <Icon className="text-2xl text-[#00685f]">payments</Icon>
            <div className="w-full">
              <label
                htmlFor="filter-budget"
                className="mb-1 block text-xs font-bold text-slate-500"
              >
                Rentang Budget Bulanan
              </label>
              <select
                id="filter-budget"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="w-full bg-transparent text-sm font-semibold outline-none"
              >
                <option value="all">Semua Budget</option>
                <option value="1">Rp 1 - 2 Juta</option>
                <option value="2">Rp 2 - 3,5 Juta</option>
                <option value="3">Di atas Rp 3,5 Juta</option>
              </select>
            </div>
          </div>

          {/* Tombol Eksekusi Pencarian */}
          <button
            type="submit"
            className="flex min-h-[60px] items-center justify-center gap-2 rounded-2xl bg-[#00685f] px-5 font-bold text-white shadow-md transition hover:bg-[#008378]"
          >
            <Icon>tune</Icon>
            Telusuri Pilihan Kamar
          </button>
        </form>
      </div>
    </section>
  );
}

/**
 * Seksi Features
 * Menjelaskan keunggulan operasional platform KostHub dalam bentuk kartu 4 kolom.
 */
function Features() {
  return (
    <section id="layanan" className="bg-[#f8f9ff] py-20">
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        {/* Header Seksi Keunggulan */}
        <div className="mb-12 flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#00685f]">
              Standard Operasional Masa Depan
            </p>
            <h2 className="mt-2 text-3xl font-bold text-[#0d1c2e]">
              Mengapa Memilih KostHub?
            </h2>
          </div>
          <p className="max-w-md text-sm leading-7 text-slate-600">
            Integrasi teknologi pintar yang menghilangkan kerumitan pencatatan
            manual, miskomunikasi tagihan, dan perawatan fasilitas.
          </p>
        </div>

        {/* Grid 4 Kartu Fitur */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="group flex flex-col justify-between rounded-3xl bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
            >
              <div>
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e6eeff] text-[#00685f] transition group-hover:bg-[#00685f] group-hover:text-white">
                  <Icon className="text-2xl">{feature.icon}</Icon>
                </div>
                <h3 className="mb-3 text-lg font-bold text-slate-900">
                  {feature.title}
                </h3>
                <p className="text-sm leading-7 text-slate-600">
                  {feature.description}
                </p>
              </div>
              <div className="mt-6 flex items-center justify-between rounded-xl bg-[#eff4ff] px-3 py-3 text-xs font-bold text-[#00685f]">
                {feature.footer}
                <Icon className="text-lg">bolt</Icon>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * Komponen RoomCard
 * Menampilkan ringkasan satu unit kamar kost beserta fasilitas, harga, dan tombol aksi.
 */
function RoomCard({ room, onNavigate, onOrderUnit }) {
  const { isAuthenticated } = useAuth();

  function handleAction(e) {
    e.preventDefault();
    if (onOrderUnit) {
      onOrderUnit(room);
      return;
    }
    onNavigate?.(isAuthenticated ? "detail" : "login");
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
      {/* Gambar Kamar & Badge Ketersediaan / Tipe */}
      <div className="relative h-64 overflow-hidden">
        <img
          src={room.image}
          alt={room.name}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-2 text-xs font-bold text-[#006c49] shadow">
          <span className="mr-1 inline-block h-2 w-2 rounded-full bg-[#006c49]" />
          Tersedia {room.available} Kamar
        </span>
        <span className="absolute right-4 top-4 rounded-full bg-[#233144]/85 px-3 py-2 text-xs font-bold capitalize text-white">
          {room.type}
        </span>
      </div>

      {/* Detail Informasi Kamar */}
      <div className="flex flex-1 flex-col justify-between p-6">
        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <span className="text-xs font-bold text-[#006577]">
              {room.property}
            </span>
            <span className="flex items-center gap-1 text-sm font-bold text-slate-800">
              <Icon className="text-base text-amber-500">star</Icon>
              {room.rating}
            </span>
          </div>

          <h3 className="text-xl font-bold text-slate-900">{room.name}</h3>
          <p className="mt-2 text-xs leading-6 text-slate-500">
            Ukuran {room.size} • {room.floor} • {room.description}
          </p>

          {/* Daftar Fasilitas Kamar */}
          <div className="my-5 flex flex-wrap gap-2">
            {room.facilities.map((facility) => (
              <span
                key={facility}
                className="rounded-lg bg-[#eff4ff] px-3 py-2 text-xs font-medium text-slate-600"
              >
                {facility}
              </span>
            ))}
          </div>
        </div>

        {/* Footer Harga Bulanan & Tombol Lihat Detail */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-5">
          <div>
            <span className="block text-xs text-slate-500">Mulai dari</span>
            <span className="text-lg font-bold text-[#00685f]">
              Rp {room.price.toLocaleString("id-ID")}
              <span className="text-xs font-normal text-slate-500">/bln</span>
            </span>
          </div>
          <button
            type="button"
            onClick={handleAction}
            className="rounded-xl bg-[#00685f] px-4 py-3 text-xs font-bold text-white transition hover:bg-[#008378]"
          >
            {isAuthenticated ? "Pesan Sekarang" : "Lihat Detail"}
          </button>
        </div>
      </div>
    </article>
  );
}

/**
 * Seksi Rooms
 * Menyaring daftar kamar berdasarkan filter lokasi, tipe penghuni, dan budget.
 */
function Rooms({ filters, roomList, onNavigate, onOrderUnit }) {
  const filteredRooms = roomList.filter((room) => {
    const matchLocation =
      filters.location === "all" || room.location === filters.location;
    const matchType = filters.type === "all" || room.type === filters.type;

    let matchBudget = true;
    if (filters.budget === "1") {
      matchBudget = room.price >= 1000000 && room.price <= 2000000;
    } else if (filters.budget === "2") {
      matchBudget = room.price > 2000000 && room.price <= 3500000;
    } else if (filters.budget === "3") {
      matchBudget = room.price > 3500000;
    }

    return matchLocation && matchType && matchBudget;
  });

  return (
    <section id="kamar" className="bg-[#eff4ff] py-20">
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        {/* Header Katalog Kamar */}
        <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#006c49]">
              Ketersediaan Terbatas
            </p>
            <h2 className="mt-2 text-3xl font-bold text-[#0d1c2e]">
              Pilihan Unit Kamar Terfavorit
            </h2>
          </div>
          <a
            href="#katalog"
            onClick={(e) => {
              e.preventDefault();
              onNavigate?.("katalog");
            }}
            className="flex items-center gap-2 font-bold text-[#00685f] hover:underline"
          >
            Lihat Semua 84+ Unit di Katalog
            <Icon>arrow_forward</Icon>
          </a>
        </div>

        {/* Tampilkan Daftar Kamar atau Pesan Kosong Jika Tidak Cocok Filter */}
        {filteredRooms.length > 0 ? (
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {filteredRooms.map((room) => (
              <RoomCard
                key={room.id}
                room={room}
                onNavigate={onNavigate}
                onOrderUnit={onOrderUnit}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl bg-white px-6 py-16 text-center">
            <Icon className="text-5xl text-slate-300">search_off</Icon>
            <h3 className="mt-4 text-xl font-bold text-slate-800">
              Kamar tidak ditemukan
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Coba ubah lokasi, tipe penghuni, atau rentang budget.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * Seksi Amenities
 * Menampilkan fasilitas komunal co-living seperti dapur, co-working lounge, laundry, dan keamanan 24 jam.
 */
function Amenities() {
  return (
    <section className="bg-[#f8f9ff] py-20">
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        {/* Judul Seksi Fasilitas Bersama */}
        <div className="mx-auto mb-14 max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-[#00685f]">
            Kenyamanan Komunal
          </p>
          <h2 className="mt-2 text-3xl font-bold text-[#0d1c2e]">
            Fasilitas Bersama Rasa Co-Living Bintang Lima
          </h2>
          <p className="mt-4 text-sm leading-7 text-slate-600">
            Ruang interaksi dirancang higienis, tenang, dan mendukung
            produktivitas para profesional muda maupun mahasiswa.
          </p>
        </div>

        {/* Grid Bento Fasilitas */}
        <div className="grid gap-6 md:grid-cols-12">
          {/* Kartu Dapur Bersama & Co-Working Lounge */}
          {amenities.map((item, index) => (
            <div
              key={item.title}
              className={`group overflow-hidden rounded-3xl bg-white p-7 shadow-sm ${
                index === 0 ? "md:col-span-7" : "md:col-span-5"
              }`}
            >
              <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e6eeff] text-[#00685f]">
                <Icon className="text-2xl">{item.icon}</Icon>
              </div>
              <h3 className="text-xl font-bold text-slate-900">
                {item.title}
              </h3>
              <p className="mt-3 text-sm leading-7 text-slate-600">
                {item.description}
              </p>
              <div className="mt-7 h-52 overflow-hidden rounded-2xl bg-[#eff4ff]">
                <img
                  src={item.image}
                  alt={item.title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
              </div>
            </div>
          ))}

          {/* Kartu Smart Laundry System */}
          <div className="rounded-3xl bg-white p-7 shadow-sm md:col-span-5">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e6eeff] text-[#00685f]">
              <Icon className="text-2xl">local_laundry_service</Icon>
            </div>
            <h3 className="text-xl font-bold text-slate-900">
              Smart Laundry System
            </h3>
            <p className="mt-3 text-sm leading-7 text-slate-600">
              Mesin cuci dan dryer berkapasitas besar dengan notifikasi status
              cucian siap jemput langsung di smartphone.
            </p>
            <div className="mt-6 flex items-center gap-3 rounded-2xl bg-[#eff4ff] p-4">
              <Icon className="text-3xl text-[#006c49]">
                notifications_active
              </Icon>
              <p className="text-sm text-slate-700">
                <strong className="block">Smart Notifikasi:</strong>
                Mesin cuci unit 3 selesai siklus pengeringan.
              </p>
            </div>
          </div>

          {/* Kartu Akses Keamanan Biometrik 24 Jam */}
          <div className="rounded-3xl bg-white p-7 shadow-sm md:col-span-7">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e6eeff] text-[#00685f]">
              <Icon className="text-2xl">fingerprint</Icon>
            </div>
            <h3 className="text-xl font-bold text-slate-900">
              Akses Fingerprint &amp; Smart Card 24 Jam
            </h3>
            <p className="mt-3 text-sm leading-7 text-slate-600">
              Bebas jam malam tanpa rasa khawatir. Gerbang utama dilengkapi
              sensor biometrik dan diawasi CCTV cloud aktif.
            </p>
            <div className="mt-6 grid grid-cols-3 gap-3">
              {[
                ["badge", "Kartu RFID"],
                ["lock_person", "Fingerprint"],
                ["security", "Security 24 Jam"],
              ].map(([icon, label]) => (
                <div
                  key={label}
                  className="rounded-2xl bg-[#eff4ff] p-4 text-center"
                >
                  <Icon className="text-2xl text-[#00685f]">{icon}</Icon>
                  <p className="mt-2 text-xs font-bold text-slate-700">
                    {label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Seksi Testimonials
 * Menampilkan ulasan nyata dari penghuni maupun pemilik properti KostHub.
 */
function Testimonials() {
  return (
    <section className="bg-[#eff4ff] py-20">
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        {/* Header Seksi Testimoni */}
        <div className="mb-12 flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#006577]">
              Cerita Dari Komunitas
            </p>
            <h2 className="mt-2 text-3xl font-bold text-[#0d1c2e]">
              Apa Kata Penghuni &amp; Pemilik Kost?
            </h2>
          </div>
          <p className="font-bold text-slate-600">
            ⭐ 99% Kepuasan Pelanggan
          </p>
        </div>

        {/* Grid 3 Kartu Testimoni */}
        <div className="grid gap-6 md:grid-cols-3">
          {testimonials.map((item) => (
            <article
              key={item.name}
              className="flex flex-col justify-between rounded-3xl bg-white p-7 shadow-sm"
            >
              <div>
                <div className="mb-5 text-lg tracking-widest text-amber-500">
                  ★★★★★
                </div>
                <p className="text-sm italic leading-7 text-slate-600">
                  &ldquo;{item.quote}&rdquo;
                </p>
              </div>
              <div className="mt-7 flex items-center gap-3 rounded-2xl bg-[#eff4ff] p-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#6cf8bb]/50 font-bold text-[#00685f]">
                  {item.initials}
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {item.name}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    {item.role}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// KOMPONEN UTAMA HALAMAN BERANDA
// ============================================================================

/**
 * HalamanBeranda
 * Merangkai Navbar, seluruh seksi konten beranda, dan Footer dalam satu halaman.
 */
export default function HalamanBeranda({ onNavigate, onOrderUnit }) {
  // State filter pencarian kamar (lokasi, tipe penghuni, rentang budget)
  const [filters, setFilters] = useState({
    location: "all",
    type: "all",
    budget: "all",
  });
  const [roomList, setRoomList] = useState(rooms);

  useEffect(() => {
    let active = true;
    api
      .getRooms({ status: "available" })
      .then((res) => {
        if (!active || !Array.isArray(res.data) || res.data.length === 0) return;
        const featured = res.data.filter((r) => r.is_catalog_featured);
        const source = (featured.length >= 3 ? featured : res.data).slice(0, 6);
        setRoomList(
          source.map((r, idx) => ({
            ...r,
            id: r.id,
            room_number: r.room_number,
            code: r.code || `Kamar ${r.room_number}`,
            title: r.title || `Unit ${r.room_number} - ${r.type}`,
            name: r.title || `Unit ${r.room_number} - ${r.type}`,
            property: "NgeKost-In Cilandak Residence",
            category: r.category || `Tipe ${r.type || "Standard"}`,
            rating: idx % 2 === 0 ? "4.9" : "5.0",
            size: r.size || (r.dimension ? r.dimension.replace("Dimensi: ", "") : "3.5x4m"),
            dimension: r.dimension || "Dimensi: 3.5 x 4 m",
            floor: r.floor || "Lantai 1",
            floorDetail: r.floor_detail || `Kamar ${r.room_number} • ${r.floor || "Lantai 1"}`,
            description: r.category || "Unit Siap Huni",
            type: (r.gender_type || "campur").toLowerCase(),
            location: "jaksel",
            locationDesc:
              r.location_desc ||
              "Gedung Utama NgeKost-In Sentral, Cilandak Barat, Jakarta Selatan.",
            price: Number(r.price ?? r.pricing?.monthly ?? 0),
            available: 1,
            image: r.image || (Array.isArray(r.images) ? r.images[0] : "") || rooms[0].image,
            facilities: Array.isArray(r.facilities) ? r.facilities.slice(0, 3) : [],
            tags: Array.isArray(r.tags) ? r.tags : Array.isArray(r.facilities) ? r.facilities : [],
            detailFacilities: Array.isArray(r.detail_facilities) ? r.detail_facilities : [],
          }))
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#f8f9ff] font-jakarta text-[#0d1c2e]">
      {/* Bilah Navigasi Atas */}
      <Navbar onNavigate={onNavigate} activePage="beranda" />

      {/* Konten Utama Beranda */}
      <main>
        <Hero onSearch={setFilters} onNavigate={onNavigate} />
        <Features />
        <Rooms
          filters={filters}
          roomList={roomList}
          onNavigate={onNavigate}
          onOrderUnit={onOrderUnit}
        />
        <Amenities />
        <Testimonials />
      </main>

      {/* Bagian Footer */}
      <Footer onNavigate={onNavigate} />
    </div>
  );
}
