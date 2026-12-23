import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../../services/api";
import Icon from "../../components/Icon";
import NavbarAdmin from "../../components/NavbarAdmin";

// ============================================================================
// DATA AWAL TIKET LAPORAN KERUSAKAN
// ============================================================================
const INITIAL_TICKETS = [
  {
    id: "#TK-882",
    time: "Hari ini, 09:15 WIB",
    reporter: "Dimas S.",
    initials: "DS",
    avatarClass: "bg-surface-container text-primary",
    unit: "Unit A01 (Lantai 1)",
    phone: "+62 812-3342-9901",
    isInventory: false,
    title: "AC Bocor & Kurang Dingin",
    description:
      "AC menetes deras dari indoor unit sejak tadi malam dan udara hanya berhembus kipas biasa.",
    status: "Dalam Pengerjaan", // "Belum Ditugaskan" | "Baru Masuk" | "Ditugaskan" | "Dalam Pengerjaan" | "Selesai"
    technician: {
      id: "tech-joko",
      name: "Pak Joko",
      initials: "PJ",
      specialty: "Spesialis HVAC",
      avatarClass: "bg-primary-fixed text-on-primary-fixed",
    },
  },
  {
    id: "#TK-883",
    time: "Hari ini, 10:40 WIB",
    reporter: "Rian K.",
    initials: "RK",
    avatarClass: "bg-surface-container text-tertiary",
    unit: "Unit C03 (Lantai 2)",
    phone: "+62 821-9988-1209",
    isInventory: false,
    title: "Kran Wastafel Patah",
    description:
      "Tuas kran putar patah di drat leher, air sementara dimatikan dari stop kran bawah.",
    status: "Belum Ditugaskan",
    technician: null,
  },
  {
    id: "#TK-880",
    time: "Kemarin, 14:20 WIB",
    reporter: "Area Dapur Bersama",
    initials: "KP",
    avatarClass: "bg-secondary-container text-on-secondary-container",
    unit: "Fasilitas Komunal LT. 1",
    phone: "Tiket Inventaris",
    isInventory: true,
    title: "Kompor Induksi Error E2",
    description:
      "Kompor mati mendadak saat dipakai memasak air dan panel berbunyi bip terus menerus.",
    status: "Selesai",
    technician: {
      id: "tech-supardi",
      name: "Pak Supardi",
      initials: "SP",
      specialty: "Mekanik Elektrikal",
      avatarClass: "bg-secondary-container text-on-secondary-container",
    },
  },
];

// ============================================================================
// DATA AWAL KONTAK TIM TEKNISI & VENDOR
// ============================================================================
const INITIAL_TECHNICIANS = [
  {
    id: "tech-joko",
    name: "Pak Joko Santoso",
    shortName: "Pak Joko",
    initials: "PJ",
    avatarClass: "bg-primary-fixed text-on-primary-fixed",
    specialty: "Spesialis AC, Kulkas & Kelistrikan (HVAC)",
    shortSpecialty: "Spesialis HVAC",
    partnership: "Teknisi Perorangan / Mitra Langganan",
    phoneDisplay: "0812-8765-4321",
    waNumber: "6281287654321",
    location: "Jakarta Selatan",
  },
  {
    id: "tech-supardi",
    name: "Pak Supardi Rohman",
    shortName: "Pak Supardi",
    initials: "SR",
    avatarClass: "bg-secondary-container text-on-secondary-container",
    specialty: "Ahli Sanitasi, Pompa Air & Pipa Gedung",
    shortSpecialty: "Ahli Sanitasi & Pipa",
    partnership: "Teknisi Perorangan / Mitra Langganan",
    phoneDisplay: "0857-1234-9870",
    waNumber: "6285712349870",
    location: "Jakarta Selatan",
  },
  {
    id: "tech-hendra",
    name: "Mas Hendra Kurniawan",
    shortName: "Mas Hendra",
    initials: "HK",
    avatarClass: "bg-surface-container-high text-tertiary",
    specialty: "Tukang Kayu, Kunci Digital & Pintu/Jendela",
    shortSpecialty: "Pertukangan & Kunci",
    partnership: "Teknisi Perorangan / Mitra Langganan",
    phoneDisplay: "0813-9012-3456",
    waNumber: "6281390123456",
    location: "Jakarta Selatan",
  },
  {
    id: "tech-asep",
    name: "Kang Asep Hidayat",
    shortName: "Kang Asep",
    initials: "AH",
    avatarClass: "bg-surface-container text-primary",
    specialty: "Cat Dinding, Waterproofing & Atap Bocor",
    shortSpecialty: "Cat & Struktur",
    partnership: "Teknisi Perorangan / Mitra Langganan",
    phoneDisplay: "0821-4567-8901",
    waNumber: "6282145678901",
    location: "Jakarta Selatan",
  },
];

// Pilihan opsi dropdown untuk tambah teknisi baru
const PARTNERSHIP_OPTIONS = [
  "Teknisi Perorangan / Mitra Langganan",
  "Vendor / Badan Usaha Resmi (CV/PT)",
  "Staf Maintenance Internal Kost",
];

const SPECIALTY_OPTIONS = [
  "AC, Pendingin & HVAC",
  "Plumbing, Sanitasi & Saluran Air",
  "Kelistrikan & Stop Kontak",
  "Pertukangan Kayu & Kunci Pintu",
  "Pengecatan & Struktur Bangunan",
  "Lainnya / Teknisi Serbaguna",
];

const WORK_STATUS_OPTIONS = [
  "Baru Masuk",
  "Ditugaskan",
  "Dalam Pengerjaan",
  "Selesai",
];

// Basis angka historis di luar 3 tiket teratas agar KPI konsisten dengan ringkasan bulanan
const HISTORICAL_METRICS = {
  total: 15,
  actionNeeded: 2,
  inProgress: 3,
  completed: 10,
};

// Membentuk inisial 2 huruf dari nama lengkap teknisi
function getInitials(fullName) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "TK";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// Menormalisasi input nomor WhatsApp ke format wa.me (62...) dan format tampilan
function normalizeWhatsappPhone(rawInput) {
  const digits = rawInput.replace(/\D/g, "");
  const cleanLocal = digits.startsWith("62")
    ? digits.slice(2)
    : digits.startsWith("0")
      ? digits.slice(1)
      : digits;

  return {
    waNumber: `62${cleanLocal}`,
    phoneDisplay: `0${cleanLocal}`,
  };
}

// ============================================================================
// POP UP 2: MODAL TAMBAH DATA TEKNISI / VENDOR BARU
// ============================================================================
function ModalTambahTeknisi({ onClose, onSave }) {
  const [form, setForm] = useState({
    name: "",
    phone: "",
    partnership: PARTNERSHIP_OPTIONS[0],
    specialty: SPECIALTY_OPTIONS[0],
    location: "",
  });
  const [errors, setErrors] = useState({});

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = {};

    if (!form.name.trim()) {
      nextErrors.name = "Nama lengkap teknisi atau vendor wajib diisi.";
    }
    const digits = form.phone.replace(/\D/g, "");
    if (!digits || digits.length < 8) {
      nextErrors.phone = "Nomor WhatsApp aktif minimal 8 digit angka.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const { waNumber, phoneDisplay } = normalizeWhatsappPhone(form.phone);
    const trimmedName = form.name.trim();

    onSave({
      id: `tech-${Date.now()}`,
      name: trimmedName,
      shortName: trimmedName,
      initials: getInitials(trimmedName),
      avatarClass: "bg-primary-fixed text-on-primary-fixed",
      specialty: form.specialty,
      shortSpecialty: form.specialty.split(",")[0].trim(),
      partnership: form.partnership,
      phoneDisplay,
      waNumber,
      location: form.location.trim() || "Area Operasional Kost",
    });
  }

  return (
    <div
      className="fixed inset-0 z-[60] bg-inverse-surface/40 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-tambah-teknisi-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-surface-container-lowest w-full max-w-2xl rounded-2xl shadow-xl overflow-hidden flex flex-col border border-surface-container-highest">
        {/* Header Modal */}
        <div className="p-space-lg bg-surface-container-low flex items-start justify-between border-b border-surface-container-highest">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-secondary-container/30 text-primary border border-secondary-container flex items-center justify-center shadow-sm shrink-0">
              <Icon className="text-[24px]">person_add</Icon>
            </div>
            <div>
              <h3
                id="modal-tambah-teknisi-title"
                className="font-headline-sm text-headline-sm text-on-surface"
              >
                Tambah Data Teknisi / Vendor Baru
              </h3>
              <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                Daftarkan kontak teknisi langganan atau vendor servis untuk
                penanganan cepat tiket perbaikan kost.
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Tutup form tambah data teknisi"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-surface-container-high text-on-surface-variant transition-colors cursor-pointer shrink-0"
          >
            <Icon className="text-[20px]">close</Icon>
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-col">
          <div className="p-space-lg flex flex-col gap-4 max-h-[70vh] overflow-y-auto bg-surface-container-lowest">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="font-label-sm text-label-sm text-on-surface block mb-1 font-semibold">
                  Nama Lengkap Teknisi / Vendor{" "}
                  <span className="text-error">*</span>
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => handleChange("name", e.target.value)}
                  placeholder="Misal: Pak Bambang Suroso / CV Sentosa"
                  className={`w-full h-10 px-3 rounded-xl bg-surface-container-low text-on-surface font-body-sm text-body-sm outline-none border focus:ring-2 focus:ring-primary/20 ${errors.name
                      ? "border-error ring-1 ring-error"
                      : "border-surface-container-highest"
                    }`}
                />
                {errors.name && (
                  <p className="font-body-sm text-body-sm text-error mt-1">
                    {errors.name}
                  </p>
                )}
              </div>

              <div>
                <label className="font-label-sm text-label-sm text-on-surface block mb-1 font-semibold">
                  Nomor WhatsApp Aktif <span className="text-error">*</span>
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-3 text-body-sm font-label-md text-on-surface-variant">
                    +62
                  </span>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => handleChange("phone", e.target.value)}
                    placeholder="812-9988-7766"
                    className={`w-full h-10 pl-11 pr-3 rounded-xl bg-surface-container-low text-on-surface font-body-sm text-body-sm outline-none border focus:ring-2 focus:ring-primary/20 ${errors.phone
                        ? "border-error ring-1 ring-error"
                        : "border-surface-container-highest"
                      }`}
                  />
                </div>
                {errors.phone && (
                  <p className="font-body-sm text-body-sm text-error mt-1">
                    {errors.phone}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="font-label-sm text-label-sm text-on-surface block mb-1 font-semibold">
                  Jenis Kemitraan
                </label>
                <select
                  value={form.partnership}
                  onChange={(e) => handleChange("partnership", e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-on-surface font-body-sm text-body-sm outline-none border border-surface-container-highest cursor-pointer"
                >
                  {PARTNERSHIP_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-label-sm text-label-sm text-on-surface block mb-1 font-semibold">
                  Kategori Spesialisasi <span className="text-error">*</span>
                </label>
                <select
                  value={form.specialty}
                  onChange={(e) => handleChange("specialty", e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-on-surface font-body-sm text-body-sm outline-none border border-surface-container-highest cursor-pointer"
                >
                  {SPECIALTY_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="font-label-sm text-label-sm text-on-surface block mb-1 font-semibold">
                Alamat / Lokasi Operasional
              </label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => handleChange("location", e.target.value)}
                placeholder="Contoh: Kebayoran Baru, Jakarta Selatan"
                className="w-full h-10 px-3 rounded-xl bg-surface-container-low text-on-surface font-body-sm text-body-sm outline-none border border-surface-container-highest focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          {/* Footer Modal */}
          <div className="p-space-lg bg-surface-container-low flex items-center justify-end gap-2.5 border-t border-surface-container-highest">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-surface-container text-on-surface font-label-md text-label-md hover:bg-surface-container-high transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-primary text-on-primary font-label-md text-label-md hover:bg-primary-container shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Icon className="text-[18px]">check</Icon>
              <span>Simpan &amp; Daftarkan Teknisi</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// POP UP 1: MODAL DAFTAR KONTAK TIM TEKNISI & VENDOR
// ============================================================================
function ModalKontakTeknisi({
  ticket,
  technicians,
  onClose,
  onAssign,
  onOpenAddTechnician,
}) {
  const [techSearch, setTechSearch] = useState("");

  const filteredTechnicians = useMemo(() => {
    const keyword = techSearch.trim().toLowerCase();
    if (!keyword) return technicians;

    return technicians.filter(
      (tech) =>
        tech.name.toLowerCase().includes(keyword) ||
        tech.specialty.toLowerCase().includes(keyword) ||
        tech.phoneDisplay.toLowerCase().includes(keyword) ||
        (tech.location || "").toLowerCase().includes(keyword)
    );
  }, [technicians, techSearch]);

  return (
    <div
      className="fixed inset-0 z-50 bg-inverse-surface/40 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-kontak-teknisi-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-surface-container-lowest w-full max-w-3xl rounded-2xl shadow-xl overflow-hidden flex flex-col border border-surface-container-highest">
        {/* Header Modal */}
        <div className="p-space-lg bg-surface-container-low flex items-start justify-between border-b border-surface-container-highest gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-secondary-container/30 text-primary border border-secondary-container flex items-center justify-center shadow-sm shrink-0">
              <Icon className="text-[24px]">engineering</Icon>
            </div>
            <div>
              <h3
                id="modal-kontak-teknisi-title"
                className="font-headline-sm text-headline-sm text-on-surface"
              >
                Daftar Kontak Tim Teknisi &amp; Vendor
              </h3>
              <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                {ticket
                  ? `Pilih teknisi untuk tiket ${ticket.id} (${ticket.title} — ${ticket.unit}) atau hubungi langsung via WhatsApp.`
                  : "Hubungi langsung teknisi bertugas via WhatsApp atau pantau status ketersediaan untuk penanganan tiket perbaikan kost."}
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Tutup daftar kontak teknisi"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-surface-container-high text-on-surface-variant transition-colors cursor-pointer shrink-0"
          >
            <Icon className="text-[20px]">close</Icon>
          </button>
        </div>

        {/* Bar Pencarian Teknisi */}
        <div className="p-space-md bg-surface-container-lowest border-b border-surface-container-highest flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 bg-surface-container-low px-3 py-2 rounded-xl border border-surface-container-highest w-full sm:w-96">
            <Icon className="text-outline text-[18px]">search</Icon>
            <input
              type="text"
              value={techSearch}
              onChange={(e) => setTechSearch(e.target.value)}
              placeholder="Cari teknisi atau spesialisasi (AC, Listrik, Pipa)..."
              className="bg-transparent border-none text-body-sm font-body-sm focus:outline-none w-full text-on-surface placeholder:text-outline"
            />
          </div>
          <span className="font-label-sm text-label-sm text-on-surface-variant">
            {filteredTechnicians.length} teknisi tersedia
          </span>
        </div>

        {/* Daftar Kartu Teknisi */}
        <div className="p-space-lg flex flex-col gap-3 max-h-[460px] overflow-y-auto bg-surface-container-low/20">
          {filteredTechnicians.length > 0 ? (
            filteredTechnicians.map((tech) => (
              <div
                key={tech.id}
                className="bg-surface-container-lowest p-4 rounded-xl border border-surface-container-highest shadow-sm hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${tech.avatarClass}`}
                  >
                    {tech.initials}
                  </div>
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-label-lg text-label-lg text-on-surface font-bold">
                        {tech.name}
                      </span>
                    </div>
                    <span className="font-body-sm text-body-sm text-primary font-medium mt-0.5">
                      {tech.specialty}
                    </span>
                    <div className="flex items-center gap-3 mt-1.5 text-on-surface-variant font-label-sm text-label-sm flex-wrap">
                      <span className="flex items-center gap-1">
                        <Icon className="text-[14px]">call</Icon>
                        {tech.phoneDisplay}
                      </span>
                      {tech.location && (
                        <>
                          <span>•</span>
                          <span>{tech.location}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onAssign(tech)}
                    className="px-3 py-1.5 rounded-lg bg-surface-container text-on-surface hover:bg-surface-container-high font-label-sm text-label-sm transition-colors cursor-pointer"
                  >
                    Tugaskan ke Tiket
                  </button>
                  <a
                    href={`https://wa.me/${tech.waNumber}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-1.5 rounded-lg bg-secondary text-on-secondary hover:opacity-90 font-label-sm text-label-sm flex items-center gap-1.5 shadow-sm transition-all"
                  >
                    <Icon className="text-[16px]">chat</Icon>
                    <span>Chat WhatsApp</span>
                  </a>
                </div>
              </div>
            ))
          ) : (
            <div className="py-10 text-center font-body-md text-body-md text-on-surface-variant">
              Tidak ditemukan teknisi dengan kata kunci tersebut.
            </div>
          )}
        </div>

        {/* Footer Modal */}
        <div className="p-space-lg bg-surface-container-low flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-surface-container-highest">
          <div className="text-on-surface-variant font-body-sm text-body-sm">
            Belum menemukan teknisi yang sesuai?
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenAddTechnician}
              className="px-4 py-2 rounded-xl border border-surface-container-highest bg-surface-container-lowest hover:bg-surface-container text-on-surface font-label-md text-label-md transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Icon className="text-[16px]">person_add</Icon>
              <span>Tambah kontak teknisi</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-surface-container text-on-surface font-label-md text-label-md hover:bg-surface-container-high transition-colors cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// HALAMAN UTAMA LAPORAN KERUSAKAN & MANAJEMEN SERVIS ADMIN
// ============================================================================
/**
 * HalamanLaporanKerusakanAdmin
 * Halaman Rekapitulasi Laporan Kerusakan & Manajemen Servis pada `src/pages/Admin Pages/`:
 * - Menggunakan NavbarAdmin (sidebar & topbar admin)
 * - Menampilkan 4 kartu ringkasan KPI tiket perbaikan
 * - Menampilkan tabel daftar antrean servis & perbaikan dengan perubahan status real-time
 * - Menyediakan pop up Daftar Kontak Teknisi (saat tombol "Tugaskan" diklik)
 * - Menyediakan pop up Tambah Data Teknisi (saat tombol "Tambah kontak teknisi" diklik)
 */
export default function HalamanLaporanKerusakanAdmin({ onNavigate }) {
  // ==========================================================================
  // STATE TIKET, TEKNISI, PENCARIAN & MODAL POPUP
  // ==========================================================================
  const [tickets, setTickets] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activePageNum, setActivePageNum] = useState(1);

  const [assigningTicket, setAssigningTicket] = useState(null);
  const [showAddTechnicianModal, setShowAddTechnicianModal] = useState(false);

  // State input biaya perbaikan per tiket (saat teknisi sudah ditugaskan)
  const [costDrafts, setCostDrafts] = useState({});
  const [savingCostId, setSavingCostId] = useState(null);

  const [toast, setToast] = useState("");
  const toastTimerRef = useRef(null);

  async function fetchMaintenanceAndTechs() {
    try {
      const [mRes, tRes] = await Promise.all([
        api.getMaintenance(),
        api.getTechnicians(),
      ]);
      if (Array.isArray(mRes.data)) {
        setTickets(
          mRes.data.map((r) => ({
            id: r.ticket_code || r.id,
            dbId: r.id,
            time: r.time_display || "",
            reporter: r.reporter_name || "Penghuni",
            initials: (r.reporter_name || "P").slice(0, 2).toUpperCase(),
            avatarClass: r.is_inventory
              ? "bg-secondary-container text-on-secondary-container"
              : "bg-surface-container text-primary",
            unit: r.location_label || (r.room_code ? `Unit ${r.room_code}` : "Fasilitas Umum"),
            phone: r.reporter_phone || "-",
            isInventory: Boolean(r.is_inventory),
            title: r.title,
            description: r.description,
            status: r.admin_status || "Belum Ditugaskan",
            technician: r.technician || null,
            photoUrl: r.photo_url || null,
            cost: r.cost || 0,
            technicianNotes: r.technician_notes || "",
          }))
        );
      }
      if (Array.isArray(tRes.data)) {
        setTechnicians(tRes.data);
      }
    } catch (err) {
      showToast(err.message || "Gagal memuat data laporan perbaikan.");
    }
  }

  useEffect(() => {
    fetchMaintenanceAndTechs();
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  function showToast(message) {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast(message);
    toastTimerRef.current = setTimeout(() => {
      setToast("");
    }, 3400);
  }

  // Filter daftar tiket berdasarkan kotak pencarian pada NavbarAdmin
  const filteredTickets = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return tickets;

    return tickets.filter(
      (ticket) =>
        ticket.id.toLowerCase().includes(query) ||
        ticket.reporter.toLowerCase().includes(query) ||
        ticket.unit.toLowerCase().includes(query) ||
        ticket.title.toLowerCase().includes(query) ||
        ticket.description.toLowerCase().includes(query) ||
        (ticket.technician?.name || "").toLowerCase().includes(query)
    );
  }, [tickets, searchQuery]);

  const ITEMS_PER_PAGE = 10;
  const totalPages = Math.max(1, Math.ceil(filteredTickets.length / ITEMS_PER_PAGE));
  const safePage = Math.min(activePageNum, totalPages);
  const paginatedTickets = filteredTickets.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );
  const pageStart = filteredTickets.length === 0 ? 0 : (safePage - 1) * ITEMS_PER_PAGE + 1;
  const pageEnd = Math.min(safePage * ITEMS_PER_PAGE, filteredTickets.length);

  useEffect(() => {
    setActivePageNum(1);
  }, [searchQuery]);

  // Hitung metrik KPI secara dinamis langsung dari tiket MongoDB
  const metrics = useMemo(() => {
    let actionNeeded = 0;
    let inProgress = 0;
    let completed = 0;

    tickets.forEach((ticket) => {
      if (
        ticket.status === "Belum Ditugaskan" ||
        ticket.status === "Baru Masuk"
      ) {
        actionNeeded += 1;
      } else if (ticket.status === "Selesai") {
        completed += 1;
      } else {
        inProgress += 1;
      }
    });

    return {
      total: tickets.length,
      actionNeeded,
      inProgress,
      completed,
    };
  }, [tickets]);

  // Menyimpan biaya perbaikan tiket teknisi ke backend MongoDB
  async function handleSaveCost(ticket) {
    const raw = costDrafts[ticket.id];
    const parsed = Math.max(0, parseInt(String(raw ?? ticket.cost ?? 0).replace(/\D+/g, ""), 10) || 0);
    const dbId = ticket?.dbId || ticket.id;
    setSavingCostId(ticket.id);
    try {
      await api.updateMaintenance(dbId, { cost: parsed });
      setTickets((prev) =>
        prev.map((item) =>
          item.id === ticket.id ? { ...item, cost: parsed } : item
        )
      );
      setCostDrafts((prev) => {
        const next = { ...prev };
        delete next[ticket.id];
        return next;
      });
      showToast(
        `Biaya perbaikan ${ticket.id} disimpan: Rp ${parsed.toLocaleString("id-ID")}.`
      );
    } catch (err) {
      showToast(err.message || "Gagal menyimpan biaya perbaikan.");
    } finally {
      setSavingCostId(null);
    }
  }

  // Mengubah status pengerjaan langsung di MongoDB
  async function handleStatusChange(ticketId, nextStatus) {
    const target = tickets.find((t) => t.id === ticketId);
    const dbId = target?.dbId || ticketId;
    try {
      await api.updateMaintenance(dbId, { admin_status: nextStatus });
      setTickets((prev) =>
        prev.map((ticket) =>
          ticket.id === ticketId ? { ...ticket, status: nextStatus } : ticket
        )
      );
      showToast(`Status tiket ${ticketId} diperbarui menjadi "${nextStatus}".`);
    } catch (err) {
      showToast(err.message || "Gagal memperbarui status tiket.");
    }
  }

  // Menugaskan teknisi di MongoDB
  async function handleAssignTechnician(tech) {
    if (!assigningTicket) return;
    const targetTicketId = assigningTicket.id;
    const dbId = assigningTicket.dbId || targetTicketId;
    try {
      const res = await api.updateMaintenance(dbId, {
        technician_id: tech.id,
        admin_status:
          assigningTicket.status === "Belum Ditugaskan" ||
          assigningTicket.status === "Baru Masuk"
            ? "Ditugaskan"
            : assigningTicket.status,
      });
      setTickets((prev) =>
        prev.map((ticket) =>
          ticket.id === targetTicketId
            ? {
                ...ticket,
                status: res.data?.admin_status || "Ditugaskan",
                technician: res.data?.technician || {
                  id: tech.id,
                  name: tech.shortName || tech.name,
                  initials: tech.initials,
                  specialty: tech.shortSpecialty || tech.specialty,
                  avatarClass: tech.avatarClass,
                },
              }
            : ticket
        )
      );
      setAssigningTicket(null);
      showToast(`${tech.name} berhasil ditugaskan ke tiket ${targetTicketId}.`);
    } catch (err) {
      showToast(err.message || "Gagal menugaskan teknisi.");
    }
  }

  // Menyimpan data teknisi baru ke MongoDB
  async function handleSaveNewTechnician(newTechnician) {
    try {
      const res = await api.createTechnician({
        name: newTechnician.name,
        specialty: newTechnician.specialty,
        partnership: newTechnician.partnership,
        phone_display: newTechnician.phoneDisplay,
        location: newTechnician.location,
      });
      setTechnicians((prev) => [res.data, ...prev]);
      setShowAddTechnicianModal(false);
      showToast(`Berhasil menambahkan teknisi "${newTechnician.name}".`);
    } catch (err) {
      showToast(err.message || "Gagal menyimpan teknisi baru.");
    }
  }

  return (
    <NavbarAdmin
      activePage="admin-perbaikan"
      onNavigate={onNavigate}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
    >
      <div className="flex flex-col w-full">
        <div className="p-space-md lg:p-space-xl flex flex-col gap-space-xl max-w-[1600px] mx-auto w-full pb-space-xl">
          {/* ================================================================
              HEADER HALAMAN & TOMBOL CETAK LAPORAN
              ================================================================ */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-space-lg">
            <div className="flex flex-col gap-1 max-w-2xl">
              <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">
                Rekapitulasi Laporan Kerusakan &amp; Manajemen Servis
              </h1>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Kendali tiket terpusat untuk perbaikan inventaris, monitoring
                teknisi gedung, verifikasi suku cadang, dan audit notifikasi
                WhatsApp penghuni.
              </p>
            </div>

            <div className="flex items-center flex-wrap gap-space-sm shrink-0">
              <button
                type="button"
                onClick={() => {
                  window.print();
                  showToast("Menyiapkan dokumen laporan pemeliharaan untuk dicetak.");
                }}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-container-lowest text-on-surface shadow-sm hover:bg-surface-container-high transition-all font-label-lg text-label-lg cursor-pointer"
              >
                <Icon className="text-[20px] text-on-surface-variant">
                  print
                </Icon>
                <span>Cetak Laporan Pemeliharaan</span>
              </button>
            </div>
          </div>

          {/* ================================================================
              KARTU METRIK RINGKASAN KPI (4 KARTU)
              ================================================================ */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-md md:grid-cols-4">
            {/* Stat 1: Total Tiket Masuk */}
            <div className="bg-surface-container-lowest rounded-2xl p-space-lg shadow-sm flex flex-col justify-between relative overflow-hidden group hover:shadow-md transition-all">
              <div className="flex items-start justify-between">
                <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                  Total Tiket Masuk
                </span>
                <div className="w-9 h-9 rounded-xl bg-surface-container flex items-center justify-center text-primary">
                  <Icon className="text-[20px]">confirmation_number</Icon>
                </div>
              </div>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="font-display-lg text-display-lg text-on-surface">
                  {metrics.total}
                </span>
                <span className="font-label-sm text-label-sm text-on-surface-variant">
                  Tiket total
                </span>
              </div>
            </div>

            {/* Stat 2: Butuh Tindakan */}
            <div className="bg-surface-container-lowest rounded-2xl p-space-lg shadow-sm flex flex-col justify-between relative overflow-hidden group hover:shadow-md transition-all">
              <div className="flex items-start justify-between">
                <span className="font-label-md text-label-md text-error uppercase tracking-wider">
                  Butuh tindakan
                </span>
                <div className="w-9 h-9 rounded-xl bg-error-container flex items-center justify-center text-error">
                  <Icon className="text-[20px]">warning</Icon>
                </div>
              </div>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="font-display-lg text-display-lg text-error">
                  {metrics.actionNeeded}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-error-container text-on-error-container font-label-sm text-label-sm">
                  Laporan
                </span>
              </div>
            </div>

            {/* Stat 3: Sedang Dikerjakan */}
            <div className="bg-surface-container-lowest rounded-2xl p-space-lg shadow-sm flex flex-col justify-between relative overflow-hidden group hover:shadow-md transition-all">
              <div className="flex items-start justify-between">
                <span className="font-label-md text-label-md text-tertiary uppercase tracking-wider">
                  Sedang Dikerjakan
                </span>
                <div className="w-9 h-9 rounded-xl bg-surface-container-high flex items-center justify-center text-tertiary">
                  <Icon className="text-[20px]">engineering</Icon>
                </div>
              </div>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="font-display-lg text-display-lg text-tertiary">
                  {metrics.inProgress}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-surface-container-high text-tertiary font-label-sm text-label-sm">
                  On-Site
                </span>
              </div>
            </div>

            {/* Stat 4: Selesai Bulan Ini */}
            <div className="bg-surface-container-lowest rounded-2xl p-space-lg shadow-sm flex flex-col justify-between relative overflow-hidden group hover:shadow-md transition-all">
              <div className="flex items-start justify-between">
                <span className="font-label-md text-label-md text-secondary uppercase tracking-wider">
                  Selesai Bulan Ini
                </span>
                <div className="w-9 h-9 rounded-xl bg-secondary-container text-on-secondary-container flex items-center justify-center">
                  <Icon className="text-[20px]">task_alt</Icon>
                </div>
              </div>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="font-display-lg text-display-lg text-secondary">
                  {metrics.completed}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label-sm text-label-sm">
                  Laporan
                </span>
              </div>
            </div>
          </div>

          {/* ================================================================
              TABEL UTAMA: DAFTAR ANTREAN SERVIS & PERBAIKAN
              ================================================================ */}
          <div className="bg-surface-container-lowest rounded-2xl shadow-sm overflow-hidden flex flex-col">
            <div className="p-space-lg bg-surface-container-low flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary text-on-primary flex items-center justify-center shadow-sm shrink-0">
                  <Icon className="text-[22px]">handyman</Icon>
                </div>
                <div>
                  <h2 className="font-headline-sm text-headline-sm text-on-surface">
                    Daftar Antrean Servis &amp; Perbaikan
                  </h2>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    Daftar keluhan penghuni, penugasan staf teknisi, bukti foto
                    lapangan, serta catatan riil anggaran suku cadang.
                  </p>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto w-full">
              <table className="w-full text-left border-collapse min-w-[960px]">
                <thead>
                  <tr className="bg-surface-container-low/60 text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider">
                    <th className="py-3.5 px-4 w-[14%]">
                      No. Tiket &amp; Waktu
                    </th>
                    <th className="py-3.5 px-4 w-[19%]">
                      Penghuni &amp; Kamar
                    </th>
                    <th className="py-3.5 px-4 w-[24%]">Deskripsi Masalah</th>
                    <th className="py-3.5 px-4 w-[14%]">Status Pengerjaan</th>
                    <th className="py-3.5 px-4 w-[14%]">Teknisi Ditugaskan</th>
                    <th className="py-3.5 px-4 w-[15%]">Biaya Teknisi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-container-low/60 text-on-surface font-body-md text-body-md">
                  {paginatedTickets.length > 0 ? (
                    paginatedTickets.map((ticket, index) => (
                      <tr
                        key={ticket.id}
                        className={`hover:bg-surface-container-low/50 transition-colors group ${index % 2 === 1 ? "bg-surface-container-low/20" : ""
                          }`}
                      >
                        {/* Kolom 1: No. Tiket & Waktu */}
                        <td className="py-3.5 px-4 align-top">
                          <div className="flex flex-col">
                            <span className="font-label-md text-label-md text-primary font-bold">
                              {ticket.id}
                            </span>
                            <span className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                              {ticket.time}
                            </span>
                          </div>
                        </td>

                        {/* Kolom 2: Penghuni & Kamar */}
                        <td className="py-3.5 px-4 align-top">
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${ticket.avatarClass}`}
                            >
                              {ticket.initials}
                            </div>
                            <div className="flex flex-col min-w-0">
                              <span className="font-label-md text-label-md text-on-surface font-semibold truncate">
                                {ticket.reporter}
                              </span>
                              <span
                                className={`font-body-sm text-body-sm font-medium ${ticket.isInventory
                                    ? "text-on-surface-variant"
                                    : "text-primary"
                                  }`}
                              >
                                {ticket.unit}
                              </span>
                              <span
                                className={`font-label-sm text-label-sm ${ticket.isInventory
                                    ? "text-secondary font-medium"
                                    : "text-on-surface-variant"
                                  }`}
                              >
                                {ticket.phone}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Kolom 3: Deskripsi Masalah */}
                        <td className="py-3.5 px-4 align-top">
                          <p className="font-label-md text-label-md text-on-surface font-semibold">
                            {ticket.title}
                          </p>
                          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1 leading-snug">
                            {ticket.description}
                          </p>
                        </td>

                        {/* Kolom 4: Status Pengerjaan */}
                        <td className="py-3.5 px-4 align-top">
                          {ticket.status === "Belum Ditugaskan" ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-error-container text-on-error-container font-label-sm text-label-sm font-bold">
                              <span className="w-2 h-2 rounded-full bg-error" />
                              Belum Ditugaskan
                            </span>
                          ) : ticket.status === "Selesai" ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-secondary-container text-on-secondary-container font-label-sm text-label-sm font-bold">
                              <Icon className="text-[16px]">check_circle</Icon>
                              Selesai
                            </span>
                          ) : (
                            <select
                              aria-label={`Status pengerjaan ${ticket.id}`}
                              value={ticket.status}
                              onChange={(e) =>
                                handleStatusChange(ticket.id, e.target.value)
                              }
                              className="bg-surface-container text-tertiary font-label-sm text-label-sm rounded-lg px-2.5 py-1.5 outline-none font-semibold cursor-pointer border-0 shadow-sm"
                            >
                              {WORK_STATUS_OPTIONS.map((statusOption) => (
                                <option key={statusOption} value={statusOption}>
                                  {statusOption}
                                </option>
                              ))}
                            </select>
                          )}
                        </td>

                        {/* Kolom 5: Teknisi Ditugaskan */}
                        <td className="py-3.5 px-4 align-top">
                          {ticket.technician ? (
                            <div className="flex items-center gap-2">
                              <div
                                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${ticket.technician.avatarClass}`}
                              >
                                {ticket.technician.initials}
                              </div>
                              <div className="flex flex-col min-w-0">
                                <span className="font-label-md text-label-md text-on-surface truncate">
                                  {ticket.technician.name}
                                </span>
                                <span className="font-body-sm text-body-sm text-on-surface-variant truncate">
                                  {ticket.technician.specialty}
                                </span>
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setAssigningTicket(ticket)}
                              className="px-3 py-1.5 rounded-lg bg-primary text-on-primary hover:bg-primary-container font-label-sm text-label-sm shadow-sm flex items-center gap-1 transition-all cursor-pointer"
                            >
                              <Icon className="text-[16px]">person_add</Icon>
                              <span>Tugaskan</span>
                            </button>
                          )}
                        </td>

                        {/* Kolom 6: Biaya Teknisi (muncul setelah teknisi ditugaskan) */}
                        <td className="py-3.5 px-4 align-top">
                          {ticket.technician ? (
                            <div className="flex flex-col gap-1.5">
                              <div className="flex items-center gap-1.5">
                                <div className="relative flex items-center flex-1 min-w-[110px]">
                                  <span className="absolute left-2 text-[11px] font-semibold text-on-surface-variant">
                                    Rp
                                  </span>
                                  <input
                                    type="number"
                                    min="0"
                                    step="1000"
                                    aria-label={`Biaya perbaikan ${ticket.id}`}
                                    placeholder="0"
                                    value={
                                      costDrafts[ticket.id] !== undefined
                                        ? costDrafts[ticket.id]
                                        : ticket.cost > 0
                                        ? String(ticket.cost)
                                        : ""
                                    }
                                    onChange={(e) =>
                                      setCostDrafts((prev) => ({
                                        ...prev,
                                        [ticket.id]: e.target.value,
                                      }))
                                    }
                                    className="w-full h-8 pl-7 pr-2 rounded-lg border border-outline-variant/50 bg-surface-container-lowest text-xs font-semibold text-on-surface focus:outline-none focus:border-primary"
                                  />
                                </div>
                                <button
                                  type="button"
                                  disabled={savingCostId === ticket.id}
                                  onClick={() => handleSaveCost(ticket)}
                                  className="h-8 px-2.5 rounded-lg bg-secondary text-on-secondary hover:bg-primary text-[11px] font-bold transition-colors disabled:opacity-50 shrink-0 cursor-pointer"
                                >
                                  {savingCostId === ticket.id ? "..." : "Simpan"}
                                </button>
                              </div>
                              {ticket.cost > 0 && (
                                <span className="text-[11px] font-semibold text-rose-700">
                                  Tersimpan: Rp {Number(ticket.cost).toLocaleString("id-ID")}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-on-surface-variant italic">
                              Tugaskan teknisi dulu
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-10 text-center font-body-md text-body-md text-on-surface-variant"
                      >
                        Tidak ada laporan kerusakan yang cocok dengan kata kunci
                        pencarian Anda.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer / Pagination (Maks. 10 data/halaman) */}
            <div className="px-space-lg py-space-md bg-surface-container-low flex flex-col sm:flex-row items-center justify-between gap-space-md">
              <span className="font-body-sm text-body-sm text-on-surface-variant">
                Menampilkan {pageStart}–{pageEnd} dari {filteredTickets.length}{" "}
                laporan servis pemeliharaan
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage === 1}
                  onClick={() =>
                    setActivePageNum((prev) => Math.max(1, prev - 1))
                  }
                  className="px-3 py-1.5 rounded-lg bg-surface-container text-on-surface-variant hover:bg-surface-container-high transition-colors font-label-sm text-label-sm disabled:opacity-40 cursor-pointer"
                >
                  Sebelumnya
                </button>
                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                  (num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setActivePageNum(num)}
                      className={`px-3 py-1.5 rounded-lg font-label-sm text-label-sm transition-colors cursor-pointer ${
                        safePage === num
                          ? "bg-primary text-on-primary font-bold"
                          : "bg-surface-container text-on-surface-variant hover:bg-surface-container-high"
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
                    setActivePageNum((prev) => Math.min(totalPages, prev + 1))
                  }
                  className="px-3 py-1.5 rounded-lg bg-surface-container text-on-surface-variant hover:bg-surface-container-high transition-colors font-label-sm text-label-sm disabled:opacity-40 cursor-pointer"
                >
                  Selanjutnya
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ====================================================================
          POP UP 1: DAFTAR KONTAK TEKNISI (SAAT BUTTON "TUGASKAN" DIKLIK)
          ==================================================================== */}
      {assigningTicket && (
        <ModalKontakTeknisi
          ticket={assigningTicket}
          technicians={technicians}
          onClose={() => setAssigningTicket(null)}
          onAssign={handleAssignTechnician}
          onOpenAddTechnician={() => setShowAddTechnicianModal(true)}
        />
      )}

      {/* ====================================================================
          POP UP 2: TAMBAH DATA TEKNISI (SAAT BUTTON "TAMBAH KONTAK TEKNISI" DIKLIK)
          ==================================================================== */}
      {showAddTechnicianModal && (
        <ModalTambahTeknisi
          onClose={() => setShowAddTechnicianModal(false)}
          onSave={handleSaveNewTechnician}
        />
      )}

      {/* Toast Notifikasi Ringkas */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-[70] bg-inverse-surface text-inverse-on-surface px-space-md py-3 rounded-xl shadow-xl flex items-center gap-space-sm max-w-md"
        >
          <Icon className="text-secondary-fixed text-[20px] shrink-0">
            task_alt
          </Icon>
          <span className="font-body-sm text-body-sm">{toast}</span>
        </div>
      )}
    </NavbarAdmin>
  );
}
