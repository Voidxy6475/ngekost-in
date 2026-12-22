import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../services/api";
import Footer from "../components/Footer";
import Icon from "../components/Icon";
import Navbar from "../components/Navbar";

// Pilihan tingkat urgensi penanganan tiket
const URGENCY_LEVELS = [
  {
    value: "rendah",
    label: "Rendah",
    activeClass: "bg-surface-container-highest text-on-surface",
  },
  {
    value: "sedang",
    label: "Sedang",
    activeClass: "bg-tertiary-container text-on-tertiary-container",
  },
  {
    value: "mendesak",
    label: "Mendesak",
    activeClass: "bg-error text-on-error",
  },
];

// Memilih ikon Material Symbols yang sesuai berdasarkan nama fasilitas kamar
function getFacilityIcon(label) {
  const lower = String(label || "").toLowerCase();
  if (lower.includes("ac") || lower.includes("pendingin") || lower.includes("kipas")) {
    return "mode_fan";
  }
  if (
    lower.includes("km") ||
    lower.includes("kamar mandi") ||
    lower.includes("shower") ||
    lower.includes("heater") ||
    lower.includes("kran") ||
    lower.includes("wastafel") ||
    lower.includes("air")
  ) {
    return "water_damage";
  }
  if (lower.includes("wifi") || lower.includes("wi-fi") || lower.includes("internet")) {
    return "wifi";
  }
  if (lower.includes("token") || lower.includes("listrik") || lower.includes("lampu")) {
    return "bolt";
  }
  if (
    lower.includes("lock") ||
    lower.includes("kunci") ||
    lower.includes("pintu") ||
    lower.includes("card")
  ) {
    return "lock";
  }
  if (lower.includes("tv")) {
    return "tv";
  }
  if (lower.includes("kulkas") || lower.includes("pantry") || lower.includes("dapur")) {
    return "kitchen";
  }
  if (lower.includes("kasur") || lower.includes("bed") || lower.includes("lemari") || lower.includes("meja")) {
    return "bed";
  }
  if (lower.includes("balkon") || lower.includes("jendela") || lower.includes("view")) {
    return "balcony";
  }
  if (lower.includes("parkir")) {
    return "local_parking";
  }
  return "build";
}

function normalizeCategoryKey(label) {
  return String(label || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 50) || "fasilitas";
}

/**
 * HalamanLaporanKerusakan
 * Halaman Layanan Pelaporan Kerusakan Fasilitas & Tiket Komplain NgeKost-In.
 * - Terkunci otomatis jika user belum memilih/menyewa kamar.
 * - Kategori fasilitas dan lokasi kendala terintegrasi langsung dari data kamar user.
 */
export default function HalamanLaporanKerusakan({ onNavigate }) {
  const [activeRoom, setActiveRoom] = useState(null);
  const [isLoadingRoom, setIsLoadingRoom] = useState(true);

  const [category, setCategory] = useState("");
  const [location, setLocation] = useState("");
  const [urgency, setUrgency] = useState("sedang");
  const [description, setDescription] = useState("");
  const [visitSchedule, setVisitSchedule] = useState("pagi");
  const [evidencePhotos, setEvidencePhotos] = useState([]);
  const [completedTickets, setCompletedTickets] = useState([]);
  const [submittedTickets, setSubmittedTickets] = useState([]);
  const [photoFiles, setPhotoFiles] = useState([]);

  const [submitState, setSubmitState] = useState("idle"); // "idle" | "sending" | "sent"
  const [toast, setToast] = useState(null);

  const fileInputRef = useRef(null);
  const toastTimerRef = useRef(null);

  // Kategori fasilitas dibuat dinamis dari fasilitas kamar user
  const facilityCategories = useMemo(() => {
    if (!activeRoom) return [];
    const rawList = Array.isArray(activeRoom.facilities)
      ? activeRoom.facilities
      : Array.isArray(activeRoom.detail_facilities)
        ? activeRoom.detail_facilities.map((f) => f.label || f)
        : [];

    const mapped = rawList
      .map((item) => String(item || "").trim())
      .filter(Boolean)
      .map((label) => ({
        value: normalizeCategoryKey(label),
        icon: getFacilityIcon(label),
        label,
      }));

    // Tambahan opsi umum bila fasilitas tertentu belum tercantum di daftar kamar
    if (!mapped.some((m) => m.value === "lainnya")) {
      mapped.push({
        value: "lainnya",
        icon: "home_repair_service",
        label: "Lainnya / Umum",
      });
    }

    return mapped;
  }, [activeRoom]);

  // Opsi lokasi kendala dibuat dinamis dari kamar user + fasilitas bersama di lantai terkait
  const locationOptions = useMemo(() => {
    if (!activeRoom) return [];
    const roomLabel = `Unit ${activeRoom.room_number} (${activeRoom.floor})`;
    return [
      { value: roomLabel, label: `Kamar Saya: ${roomLabel}` },
      {
        value: `Fasilitas Bersama: Koridor ${activeRoom.floor}`,
        label: `Fasilitas Bersama: Koridor ${activeRoom.floor}`,
      },
      {
        value: "Fasilitas Bersama: Dapur Lantai 1",
        label: "Fasilitas Bersama: Dapur Lantai 1",
      },
      {
        value: "Fasilitas Bersama: Area Parkir",
        label: "Fasilitas Bersama: Area Parkir",
      },
      {
        value: "Fasilitas Bersama: Ruang Cuci & Jemur",
        label: "Fasilitas Bersama: Ruang Cuci & Jemur",
      },
    ];
  }, [activeRoom]);

  // Set default category & location saat data kamar berhasil dimuat
  useEffect(() => {
    if (facilityCategories.length > 0 && !category) {
      setCategory(facilityCategories[0].value);
    }
  }, [facilityCategories, category]);

  useEffect(() => {
    if (locationOptions.length > 0 && !location) {
      setLocation(locationOptions[0].value);
    }
  }, [locationOptions, location]);

  async function fetchTickets() {
    try {
      const res = await api.getMaintenance();
      const list = res.data || [];
      setSubmittedTickets(
        list
          .filter((r) => r.status !== "Selesai")
          .map((r) => ({
            id: (r.ticket_code || r.id || "").replace(/^#/, ""),
            icon: getFacilityIcon(r.title || r.category),
            title: `${r.title} (${(r.urgency || "sedang").toUpperCase()})`,
            detail: `${r.location_label || ""} • ${r.admin_status} • ${r.technician?.shortName || r.technician?.name || "Menunggu Teknisi"}`,
          }))
      );
      setCompletedTickets(
        list
          .filter((r) => r.status === "Selesai")
          .map((r) => ({
            id: (r.ticket_code || r.id || "").replace(/^#/, ""),
            icon: "task_alt",
            title: r.title,
            detail: `${r.location_label || ""} • ${r.time_display} • Teknisi: ${r.technician?.shortName || r.technician?.name || "-"}`,
            rating: r.rating || 5,
            ratingLabel: r.rating ? `Puas (${r.rating}.0)` : "Selesai",
          }))
      );
    } catch {
      // Ignore initial load error
    }
  }

  useEffect(() => {
    let mounted = true;
    setIsLoadingRoom(true);
    api
      .getProfile()
      .then((res) => {
        if (!mounted) return;
        const room = res.data?.room || null;
        setActiveRoom(room);
        if (room) {
          fetchTickets();
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setIsLoadingRoom(false);
      });

    return () => {
      mounted = false;
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  function showToastMessage(title, descriptionText) {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ title, description: descriptionText });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3400);
  }

  function handleFilesAdded(files) {
    if (!files || files.length === 0) return;
    const allowedExt = ["jpg", "jpeg", "png", "pdf"];
    const valid = Array.from(files).filter((file) => {
      const ext = file.name.split(".").pop()?.toLowerCase() || "";
      return allowedExt.includes(ext) && file.size <= 5 * 1024 * 1024;
    });
    if (valid.length === 0) {
      showToastMessage(
        "File Tidak Valid",
        "Hanya format JPG, PNG, atau PDF dengan ukuran maksimal 5MB."
      );
      return;
    }
    const newPhotos = valid.map((file, idx) => ({
      id: `${Date.now()}-${idx}`,
      name: file.name,
      file,
      src: URL.createObjectURL(file),
    }));
    setEvidencePhotos((prev) => [...prev, ...newPhotos]);
    setPhotoFiles((prev) => [...prev, ...valid]);
  }

  function handleRemovePhoto(photoId) {
    setEvidencePhotos((prev) => {
      const target = prev.find((i) => i.id === photoId);
      if (target?.file) {
        setPhotoFiles((files) => files.filter((f) => f !== target.file));
      }
      return prev.filter((item) => item.id !== photoId);
    });
  }

  async function handleSubmitTicket(event) {
    event.preventDefault();
    if (!activeRoom) return;

    if (description.trim().length < 20) {
      showToastMessage(
        "Deskripsi Terlalu Singkat",
        "Mohon jelaskan kendala minimal 20 karakter agar teknisi siap bertindak."
      );
      return;
    }

    setSubmitState("sending");
    try {
      const selectedCat = facilityCategories.find((c) => c.value === category);
      const label = selectedCat?.label || "Laporan Kerusakan Fasilitas";
      const fd = new FormData();
      fd.append("room_id", activeRoom.id);
      fd.append("category", selectedCat?.value || "lainnya");
      fd.append("urgency", urgency);
      fd.append("visit_schedule", visitSchedule);
      fd.append("title", label);
      fd.append("location_label", location || `Unit ${activeRoom.room_number} (${activeRoom.floor})`);
      fd.append("description", description.trim());
      photoFiles.forEach((f) => fd.append("photos[]", f));

      const res = await api.createMaintenance(fd);
      await fetchTickets();
      setDescription("");
      setEvidencePhotos([]);
      setPhotoFiles([]);
      setSubmitState("sent");
      showToastMessage(
        "Laporan Berhasil Dikirim",
        res.message || "Tiket telah diteruskan ke admin NgeKost-In."
      );
      setTimeout(() => setSubmitState("idle"), 1200);
    } catch (err) {
      setSubmitState("idle");
      showToastMessage("Gagal Mengirim Laporan", err.message);
    }
  }

  return (
    <div className="min-h-screen bg-surface font-jakarta text-on-surface antialiased flex flex-col justify-between">
      <Navbar onNavigate={onNavigate} activePage="layanan" />

      <main className="w-full flex-1 pt-20 bg-surface">
        <div className="flex flex-col w-full">
          <div className="w-full max-w-7xl mx-auto px-margin md:px-margin-desktop py-space-xl">
            {/* HEADER BANNER */}
            <div className="relative mb-space-xl overflow-hidden bg-gradient-to-r from-surface-container-low via-surface-container to-surface-container-low p-space-lg md:p-space-xl rounded-xl">
              <div className="absolute -right-16 -top-16 w-64 h-64 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
              <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-space-md">
                <div>
                  <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">
                    Lapor Kerusakan Fasilitas &amp; Tiket Komplain
                  </h1>
                  <p className="font-body-lg text-body-lg text-on-surface-variant mt-1 max-w-2xl">
                    Sampaikan kendala fasilitas kamar atau gedung, tim teknisi
                    siaga melayani 24/7 untuk memastikan kenyamanan hunian Anda.
                  </p>
                </div>

                <div className="flex items-center gap-space-sm bg-surface-container-lowest/80 backdrop-blur-sm p-space-sm rounded-xl shadow-sm self-start md:self-auto">
                  <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                    <Icon className="text-[28px]">support_agent</Icon>
                  </div>
                  <div>
                    <span className="font-label-sm text-label-sm text-on-surface-variant block">
                      Hotline Darurat Gedung
                    </span>
                    <span className="font-headline-sm text-headline-sm text-primary">
                      +62 811-9283-000
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {isLoadingRoom ? (
              <div className="flex items-center justify-center py-20 text-primary">
                <Icon className="text-4xl animate-spin mr-2">progress_activity</Icon>
                <span className="font-label-lg text-label-lg">
                  Memuat data layanan kamar...
                </span>
              </div>
            ) : !activeRoom ? (
              /* ==============================================================
                 HALAMAN TERKUNCI JIKA USER BELUM MEMILIH / MENYEWA KAMAR
                 ============================================================== */
              <div className="max-w-2xl mx-auto bg-surface-container-lowest rounded-2xl p-8 md:p-12 shadow-sm text-center flex flex-col items-center gap-4 border border-outline-variant/30">
                <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
                  <Icon className="text-4xl">lock</Icon>
                </div>
                <h2 className="font-headline-md text-headline-md text-on-surface">
                  Halaman Layanan Terkunci
                </h2>
                <p className="font-body-md text-body-md text-on-surface-variant max-w-md">
                  Anda belum memilih atau menyewa kamar. Silakan pilih dan
                  selesaikan pemesanan kamar terlebih dahulu agar kategori
                  fasilitas dan lokasi laporan terintegrasi dengan unit Anda.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
                  <button
                    type="button"
                    onClick={() => onNavigate?.("katalog")}
                    className="px-6 py-3 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-lg text-label-lg flex items-center gap-2 transition-all shadow-md shadow-primary/20"
                  >
                    <Icon className="text-xl">search</Icon>
                    Pilih &amp; Pesan Kamar
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate?.("profil")}
                    className="px-6 py-3 rounded-xl bg-surface-container-low hover:bg-surface-container text-on-surface font-label-lg text-label-lg flex items-center gap-2 transition-colors"
                  >
                    <Icon className="text-xl">person</Icon>
                    Cek Portal Penghuni
                  </button>
                </div>
              </div>
            ) : (
              /* ==============================================================
                 GRID UTAMA: KIRI FORM LAPORAN | KANAN RIWAYAT
                 ============================================================== */
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-desktop items-start">
                {/* KOLOM KIRI: FORM BUAT TIKET PERBAIKAN BARU */}
                <div className="lg:col-span-7 bg-surface-container-lowest rounded-xl p-space-lg md:p-space-xl shadow-sm flex flex-col gap-space-lg">
                  <div className="flex items-center justify-between pb-space-sm">
                    <div>
                      <h2 className="font-headline-sm text-headline-sm text-on-surface flex items-center gap-2">
                        <Icon className="text-primary text-[24px]">add_task</Icon>
                        Buat Tiket Perbaikan Baru
                      </h2>
                      <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                        Fasilitas &amp; lokasi otomatis disesuaikan dengan{" "}
                        <strong className="text-on-surface">
                          {activeRoom.title || `Unit ${activeRoom.room_number}`}
                        </strong>
                        .
                      </p>
                    </div>
                    <span className="font-label-sm text-label-sm px-2.5 py-1 rounded bg-secondary-container text-on-secondary-container font-bold shrink-0">
                      Unit {activeRoom.room_number}
                    </span>
                  </div>

                  <form
                    className="flex flex-col gap-space-lg"
                    onSubmit={handleSubmitTicket}
                  >
                    {/* 1. Kategori Fasilitas (Dinamis dari Kamar User) */}
                    <div>
                      <span className="font-label-lg text-label-lg text-on-surface block mb-space-xs">
                        Kategori Fasilitas <span className="text-error">*</span>
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {facilityCategories.map((item) => {
                          const isSelected = category === item.value;
                          return (
                            <button
                              key={item.value}
                              type="button"
                              onClick={() => setCategory(item.value)}
                              className={`flex flex-col items-center justify-center p-3 rounded-lg transition-all ${
                                isSelected
                                  ? "bg-primary text-on-primary shadow-sm"
                                  : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
                              }`}
                            >
                              <Icon className="text-[24px] mb-1">
                                {item.icon}
                              </Icon>
                              <span className="font-label-sm text-label-sm text-center">
                                {item.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 2. Lokasi Kendala (Dinamis dari Kamar User) & Tingkat Urgensi */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-md">
                      <div>
                        <label
                          htmlFor="ticket-location"
                          className="font-label-lg text-label-lg text-on-surface block mb-space-xs"
                        >
                          Lokasi Kendala <span className="text-error">*</span>
                        </label>
                        <div className="relative">
                          <select
                            id="ticket-location"
                            value={location}
                            onChange={(e) => setLocation(e.target.value)}
                            className="w-full h-11 bg-surface-container-low rounded-lg px-space-md font-body-md text-body-md text-on-surface appearance-none focus:outline-none focus:bg-surface-container transition-colors cursor-pointer pr-10"
                          >
                            {locationOptions.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                          <Icon className="absolute right-3 top-2.5 text-on-surface-variant pointer-events-none text-[20px]">
                            expand_more
                          </Icon>
                        </div>
                      </div>

                      <div>
                        <span className="font-label-lg text-label-lg text-on-surface block mb-space-xs">
                          Tingkat Urgensi <span className="text-error">*</span>
                        </span>
                        <div className="grid grid-cols-3 gap-2">
                          {URGENCY_LEVELS.map((level) => {
                            const isSelected = urgency === level.value;
                            return (
                              <button
                                key={level.value}
                                type="button"
                                onClick={() => setUrgency(level.value)}
                                className={`h-11 rounded-lg flex items-center justify-center font-label-sm text-label-sm transition-colors ${
                                  isSelected
                                    ? level.activeClass
                                    : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
                                }`}
                              >
                                {level.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* 3. Deskripsi Detail Masalah */}
                    <div>
                      <div className="flex items-center justify-between mb-space-xs">
                        <label
                          htmlFor="ticket-description"
                          className="font-label-lg text-label-lg text-on-surface"
                        >
                          Deskripsi Detail Masalah{" "}
                          <span className="text-error">*</span>
                        </label>
                        <span className="font-label-sm text-label-sm text-on-surface-variant">
                          {description.trim().length} / Min. 20 karakter
                        </span>
                      </div>
                      <textarea
                        id="ticket-description"
                        rows={4}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Jelaskan kendala secara spesifik. Contoh: AC tidak dingin dan mengeluarkan tetesan air di sudut kiri sejak semalam..."
                        className="w-full bg-surface-container-low rounded-lg p-space-md font-body-md text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:bg-surface-container transition-colors resize-none"
                      />
                    </div>

                    {/* 4. Unggah Foto Bukti Kerusakan */}
                    <div>
                      <span className="font-label-lg text-label-lg text-on-surface block mb-space-xs">
                        Unggah Foto Bukti Kerusakan
                      </span>
                      <div className="bg-surface-container-low rounded-xl p-space-md flex flex-col sm:flex-row items-center gap-space-md">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={(e) => {
                            e.preventDefault();
                            handleFilesAdded(e.dataTransfer.files);
                          }}
                          className="w-full sm:w-1/2 p-space-md rounded-lg bg-surface-container-lowest/80 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-surface-container transition-colors group"
                        >
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                            multiple
                            className="hidden"
                            onChange={(e) => handleFilesAdded(e.target.files)}
                          />
                          <Icon className="text-[36px] text-primary group-hover:scale-110 transition-transform mb-2">
                            add_photo_alternate
                          </Icon>
                          <p className="font-label-sm text-label-sm text-on-surface">
                            Pilih Foto atau Tarik ke Sini
                          </p>
                          <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                            Format JPG, PNG, PDF (Maks 5MB)
                          </p>
                        </button>

                        <div className="w-full sm:w-1/2 flex flex-wrap items-center gap-3">
                          {evidencePhotos.map((photo) => (
                            <div
                              key={photo.id}
                              className="relative w-20 h-20 rounded-lg overflow-hidden bg-surface-container shrink-0 group"
                            >
                              <img
                                src={photo.src}
                                alt={photo.name}
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                aria-label={`Hapus ${photo.name}`}
                                onClick={() => handleRemovePhoto(photo.id)}
                                className="absolute top-1 right-1 w-5 h-5 rounded-full bg-surface/80 backdrop-blur-sm flex items-center justify-center text-error cursor-pointer"
                              >
                                <Icon className="text-[14px]">close</Icon>
                              </button>
                              <div className="absolute bottom-0 inset-x-0 bg-inverse-surface/60 text-inverse-on-surface text-[10px] text-center py-0.5 font-label-sm truncate px-1">
                                {photo.name}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* 5. Opsi Waktu Kunjungan Teknisi */}
                    <div>
                      <span className="font-label-lg text-label-lg text-on-surface block mb-space-xs">
                        Ketersediaan Waktu Kunjungan Teknisi
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-sm">
                        <button
                          type="button"
                          onClick={() => setVisitSchedule("pagi")}
                          className={`p-space-md rounded-lg flex items-start gap-space-sm text-left transition-all ${
                            visitSchedule === "pagi"
                              ? "bg-surface-container shadow-sm ring-2 ring-primary/30"
                              : "bg-surface-container-low hover:bg-surface-container"
                          }`}
                        >
                          <div className="w-8 h-8 rounded-full bg-surface flex items-center justify-center text-primary mt-0.5">
                            <Icon className="text-[18px]">wb_sunny</Icon>
                          </div>
                          <div>
                            <span className="font-label-lg text-label-lg text-on-surface block">
                              Pagi Hari
                            </span>
                            <span className="font-body-sm text-body-sm text-on-surface-variant">
                              Pukul 09:00 - 12:00 WIB
                            </span>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => setVisitSchedule("siang")}
                          className={`p-space-md rounded-lg flex items-start gap-space-sm text-left transition-all ${
                            visitSchedule === "siang"
                              ? "bg-surface-container shadow-sm ring-2 ring-primary/30"
                              : "bg-surface-container-low hover:bg-surface-container"
                          }`}
                        >
                          <div className="w-8 h-8 rounded-full bg-surface flex items-center justify-center text-tertiary mt-0.5">
                            <Icon className="text-[18px]">wb_twilight</Icon>
                          </div>
                          <div>
                            <span className="font-label-lg text-label-lg text-on-surface block">
                              Siang Hari
                            </span>
                            <span className="font-body-sm text-body-sm text-on-surface-variant">
                              Pukul 13:00 - 17:00 WIB
                            </span>
                          </div>
                        </button>
                      </div>
                    </div>

                    {/* Tombol Submit Laporan */}
                    <div className="pt-space-sm flex flex-col sm:flex-row items-center justify-between gap-space-md">
                      <p className="font-body-sm text-body-sm text-on-surface-variant text-center sm:text-left">
                        Teknisi akan menghubungi via WhatsApp sebelum datang ke
                        kamar.
                      </p>
                      <button
                        type="submit"
                        disabled={submitState === "sending"}
                        className={`w-full sm:w-auto px-space-xl py-3 rounded-xl font-label-lg text-label-lg transition-all shadow-[0_4px_12px_rgba(0,108,73,0.25)] flex items-center justify-center gap-2 ${
                          submitState === "sent"
                            ? "bg-primary text-on-primary"
                            : "bg-secondary text-on-secondary hover:bg-on-secondary-container"
                        }`}
                      >
                        <Icon
                          className={`text-[20px] ${
                            submitState === "sending" ? "animate-spin" : ""
                          }`}
                        >
                          {submitState === "sending"
                            ? "refresh"
                            : submitState === "sent"
                              ? "check_circle"
                              : "send"}
                        </Icon>
                        <span>
                          {submitState === "sending"
                            ? "Mengirim Laporan..."
                            : submitState === "sent"
                              ? "Berhasil Terkirim!"
                              : "Kirim Laporan Kerusakan"}
                        </span>
                      </button>
                    </div>
                  </form>
                </div>

                {/* KOLOM KANAN: TIKET AKTIF & RIWAYAT SELESAI */}
                <div className="lg:col-span-5 flex flex-col gap-space-lg">
                  {submittedTickets.length > 0 && (
                    <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm border border-primary/20">
                      <div className="flex items-center justify-between pb-space-sm mb-space-sm">
                        <h3 className="font-headline-sm text-headline-sm text-on-surface flex items-center gap-2">
                          <Icon className="text-primary text-[22px]">
                            engineering
                          </Icon>
                          Tiket Aktif Terbaru
                        </h3>
                        <span className="font-label-sm text-label-sm px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed font-bold">
                          {submittedTickets.length} Diproses
                        </span>
                      </div>
                      <div className="flex flex-col gap-space-sm">
                        {submittedTickets.map((ticket) => (
                          <div
                            key={ticket.id}
                            className="p-space-md rounded-xl bg-surface-container-low flex items-start gap-3"
                          >
                            <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                              <Icon className="text-[20px]">{ticket.icon}</Icon>
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-label-sm text-label-sm font-bold text-on-surface">
                                  #{ticket.id}
                                </span>
                                <span className="font-label-sm text-label-sm text-primary font-bold">
                                  Terjadwal
                                </span>
                              </div>
                              <h4 className="font-label-md text-label-md text-on-surface truncate">
                                {ticket.title}
                              </h4>
                              <p className="font-body-sm text-body-sm text-on-surface-variant">
                                {ticket.detail}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Riwayat Tiket Selesai */}
                  <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm">
                    <div className="flex items-center justify-between pb-space-sm mb-space-sm">
                      <h3 className="font-headline-sm text-headline-sm text-on-surface flex items-center gap-2">
                        <Icon className="text-secondary text-[22px]">history</Icon>
                        Riwayat Tiket Selesai
                      </h3>
                      <span className="font-label-sm text-label-sm text-on-surface-variant">
                        {completedTickets.length} Tersimpan
                      </span>
                    </div>

                    {completedTickets.length === 0 ? (
                      <div className="py-8 text-center text-on-surface-variant text-sm">
                        Belum ada riwayat tiket perbaikan yang selesai.
                      </div>
                    ) : (
                      <div className="flex flex-col gap-space-sm">
                        {completedTickets.map((ticket) => (
                          <div
                            key={ticket.id}
                            className="p-space-md rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors flex items-center justify-between gap-space-md"
                          >
                            <div className="flex items-start gap-3 min-w-0">
                              <div className="w-10 h-10 rounded-lg bg-secondary/10 text-secondary flex items-center justify-center shrink-0">
                                <Icon className="text-[20px]">{ticket.icon}</Icon>
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="font-label-sm text-label-sm font-bold text-on-surface">
                                    #{ticket.id}
                                  </span>
                                  <span className="font-label-sm text-label-sm text-secondary font-bold flex items-center gap-0.5">
                                    <Icon className="text-[14px]">
                                      check_circle
                                    </Icon>
                                    Selesai
                                  </span>
                                </div>
                                <h4 className="font-label-md text-label-md text-on-surface truncate">
                                  {ticket.title}
                                </h4>
                                <p className="font-body-sm text-body-sm text-on-surface-variant">
                                  {ticket.detail}
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-col items-end gap-1 shrink-0">
                              <div className="flex text-amber-500">
                                {[1, 2, 3, 4, 5].map((starIndex) => (
                                  <span
                                    key={starIndex}
                                    className="material-symbols-outlined text-[16px]"
                                    style={
                                      starIndex <= ticket.rating
                                        ? { fontVariationSettings: "'FILL' 1" }
                                        : undefined
                                    }
                                  >
                                    star
                                  </span>
                                ))}
                              </div>
                              <span className="font-body-sm text-body-sm text-on-surface-variant text-[11px]">
                                {ticket.ratingLabel}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="mt-space-md pt-space-sm flex items-center justify-between font-body-sm text-body-sm text-on-surface-variant">
                      <span>
                        Rata-rata respons teknisi:{" "}
                        <strong className="text-on-surface">&lt; 18 menit</strong>
                      </span>
                    </div>
                  </div>

                  {/* Kartu Jaminan Kenyamanan Layanan */}
                  <div className="bg-gradient-to-br from-primary to-primary-container p-space-md rounded-xl text-on-primary shadow-sm flex items-center gap-space-md">
                    <div className="w-12 h-12 rounded-lg bg-surface/20 flex items-center justify-center shrink-0">
                      <Icon className="text-[28px]">verified_user</Icon>
                    </div>
                    <div>
                      <h4 className="font-label-lg text-label-lg">
                        Jaminan Kenyamanan NgeKost-In
                      </h4>
                      <p className="font-body-sm text-body-sm text-on-primary-container mt-0.5">
                        Setiap perbaikan bergaransi 30 hari. Bebas biaya tenaga
                        kerja dan suku cadang operasional normal.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer onNavigate={onNavigate} />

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
