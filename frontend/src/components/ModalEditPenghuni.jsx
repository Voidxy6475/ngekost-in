import { useEffect, useState } from "react";
import Icon from "./Icon";

// Pilihan hubungan keluarga yang tersedia untuk kontak darurat
const EMERGENCY_RELATIONS = [
  { value: "Ibu Kandung", label: "Ibu Kandung" },
  { value: "Ayah Kandung", label: "Ayah Kandung" },
  { value: "Suami/Istri", label: "Suami / Istri" },
  { value: "Saudara Kandung", label: "Kakak / Adik Kandung" },
  { value: "Kerabat / Wali", label: "Wali / Kerabat Terdekat" },
];

// Membersihkan nilai placeholder lama agar input benar-benar kosong saat belum diisi
function cleanField(value) {
  if (!value) return "";
  const trimmed = String(value).trim();
  if (trimmed === "-" || trimmed.toLowerCase() === "belum diisi") return "";
  return trimmed;
}

/**
 * Komponen ModalEditPenghuni
 * Jendela pop-up (modal) untuk memperbarui data pribadi, kontak aktif,
 * alamat asal KTP, dan informasi kontak darurat penghuni.
 */
export default function ModalEditPenghuni({ initialData, onClose, onSave }) {
  const cleanedNik = cleanField(initialData.nikFull);
  const isNikLocked = Boolean(cleanedNik && initialData.idCardStatus === "Verified");

  const [nik, setNik] = useState(cleanedNik);
  const [whatsappLocal, setWhatsappLocal] = useState(
    cleanField(initialData.whatsappLocal)
  );
  const [email, setEmail] = useState(cleanField(initialData.email));
  const [alamatKtp, setAlamatKtp] = useState(cleanField(initialData.alamatKtp));
  const [emergencyRelation, setEmergencyRelation] = useState(
    cleanField(initialData.emergencyRelation) || "Ibu Kandung"
  );
  const [emergencyName, setEmergencyName] = useState(
    cleanField(initialData.emergencyName)
  );
  const [emergencyPhone, setEmergencyPhone] = useState(
    cleanField(initialData.emergencyPhone)
  );
  const [isSaving, setIsSaving] = useState(false);

  // Tutup jendela modal otomatis saat pengguna menekan tombol Escape
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Escape" && !isSaving) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSaving, onClose]);

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSaving(true);
    try {
      await onSave({
        nik: nik.trim(),
        whatsappLocal: whatsappLocal.trim(),
        email: email.trim(),
        alamatKtp: alamatKtp.trim(),
        emergencyRelation,
        emergencyName: emergencyName.trim(),
        emergencyPhone: emergencyPhone.trim(),
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-4 bg-inverse-surface/60 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-edit-penghuni-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSaving) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-4xl bg-surface-container-lowest rounded-xl md:rounded-2xl shadow-2xl flex flex-col my-auto max-h-[92vh] overflow-hidden border border-outline-variant/30">
        {/* HEADER MODAL */}
        <div className="px-5 py-3.5 bg-surface-container-lowest border-b border-surface-container flex items-start justify-between gap-4 shrink-0">
          <div className="space-y-0.5">
            <h2
              id="modal-edit-penghuni-title"
              className="text-xl md:text-2xl text-on-surface font-bold tracking-tight"
            >
              Edit Data Pribadi &amp; Kontak Darurat
            </h2>
            <p className="text-xs md:text-sm text-on-surface-variant">
              Perbarui identitas kependudukan, kontak komunikasi aktif, dan
              nomor darurat keluarga penghuni.
            </p>
          </div>
          <button
            type="button"
            aria-label="Tutup jendela modal"
            disabled={isSaving}
            onClick={onClose}
            className="p-1.5 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors shrink-0 disabled:opacity-50"
          >
            <Icon className="text-2xl">close</Icon>
          </button>
        </div>

        {/* ISI FORM MODAL */}
        <form
          id="form-edit-penghuni"
          onSubmit={handleSubmit}
          className="px-5 py-4 overflow-y-auto space-y-4 text-sm"
        >
          {/* GRUP 1: Identitas Pokok & Kontak Pribadi */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between pb-1 border-b border-surface-container">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-primary" />
                <h3 className="font-label-lg font-bold text-on-surface">
                  1. Identitas Pokok &amp; Kontak Pribadi
                </h3>
              </div>
              <span className="text-xs text-on-surface-variant italic">
                * Wajib dilengkapi
              </span>
            </div>

            {/* Baris NIK */}
            <div className="space-y-1">
              <label
                className="text-xs font-semibold text-on-surface flex items-center gap-1"
                htmlFor="input-nik"
              >
                Nomor Induk Kependudukan (NIK)
                {isNikLocked && (
                  <span
                    className="material-symbols-outlined text-sm text-on-surface-variant"
                    title="NIK sudah terverifikasi dan terkunci"
                  >
                    lock
                  </span>
                )}
              </label>
              <div className="relative flex items-center">
                <Icon className="absolute left-3 text-on-surface-variant text-lg">
                  badge
                </Icon>
                <input
                  id="input-nik"
                  type="text"
                  inputMode="numeric"
                  maxLength={16}
                  readOnly={isNikLocked}
                  value={nik}
                  onChange={(e) => setNik(e.target.value.replace(/\D+/g, ""))}
                  placeholder="Masukkan 16 digit NIK sesuai KTP"
                  className={`w-full h-9 pl-9 pr-9 rounded-lg font-mono text-xs md:text-sm focus:outline-none border ${
                    isNikLocked
                      ? "bg-surface-container-low text-on-surface font-semibold cursor-not-allowed select-all border-surface-container"
                      : "bg-surface-container-lowest text-on-surface border-outline-variant/40 focus:border-primary"
                  }`}
                />
                {isNikLocked && (
                  <span
                    className="absolute right-3 material-symbols-outlined text-on-surface-variant text-base"
                    title="Bidang terkunci"
                  >
                    lock_clock
                  </span>
                )}
              </div>
            </div>

            {/* Baris 2 Kolom: No. WhatsApp & Email */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label
                  className="text-xs font-semibold text-on-surface block"
                  htmlFor="input-whatsapp"
                >
                  No. WhatsApp / Seluler{" "}
                  <span className="text-error font-bold">*</span>
                </label>
                <div className="flex rounded-lg overflow-hidden border border-outline-variant/40 bg-surface-container-lowest focus-within:border-primary">
                  <span className="inline-flex items-center px-2.5 bg-surface-container text-xs font-bold text-on-surface-variant select-none">
                    +62
                  </span>
                  <input
                    id="input-whatsapp"
                    type="tel"
                    required
                    value={whatsappLocal}
                    onChange={(e) => setWhatsappLocal(e.target.value)}
                    placeholder="Contoh: 812-3456-7890"
                    className="flex-1 h-9 px-2.5 bg-surface-container-lowest text-on-surface text-xs md:text-sm focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label
                  className="text-xs font-semibold text-on-surface block"
                  htmlFor="input-email"
                >
                  Email <span className="text-error font-bold">*</span>
                </label>
                <div className="relative flex items-center">
                  <Icon className="absolute left-3 text-on-surface-variant text-base">
                    alternate_email
                  </Icon>
                  <input
                    id="input-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Contoh: nama@email.com"
                    className="w-full h-9 pl-9 pr-3 rounded-lg border border-outline-variant/40 bg-surface-container-lowest text-on-surface text-xs md:text-sm focus:outline-none focus:border-primary"
                  />
                </div>
              </div>
            </div>

            {/* Baris Alamat Domisili Asal Sesuai KTP */}
            <div className="space-y-1">
              <label
                className="text-xs font-semibold text-on-surface block"
                htmlFor="input-alamat"
              >
                Alamat Domisili Asal Sesuai KTP{" "}
                <span className="text-error font-bold">*</span>
              </label>
              <div className="relative flex items-center">
                <Icon className="absolute left-3 text-on-surface-variant text-base">
                  home_pin
                </Icon>
                <input
                  id="input-alamat"
                  type="text"
                  required
                  value={alamatKtp}
                  onChange={(e) => setAlamatKtp(e.target.value)}
                  placeholder="Masukkan alamat lengkap sesuai KTP"
                  className="w-full h-9 pl-9 pr-3 rounded-lg border border-outline-variant/40 bg-surface-container-lowest text-on-surface text-xs md:text-sm focus:outline-none focus:border-primary"
                />
              </div>
            </div>
          </div>

          {/* GRUP 2: Kontak Darurat (Emergency Contact) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between pb-1 border-b border-surface-container">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-secondary" />
                <h3 className="font-label-lg font-bold text-on-surface">
                  2. Kontak Darurat (Emergency Contact)
                </h3>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Hubungan Keluarga */}
              <div className="space-y-1">
                <label
                  className="text-xs font-semibold text-on-surface block"
                  htmlFor="select-hubungan"
                >
                  Hubungan Keluarga{" "}
                  <span className="text-error font-bold">*</span>
                </label>
                <div className="relative flex items-center">
                  <Icon className="absolute left-3 text-on-surface-variant text-base">
                    diversity_1
                  </Icon>
                  <select
                    id="select-hubungan"
                    value={emergencyRelation}
                    onChange={(e) => setEmergencyRelation(e.target.value)}
                    className="w-full h-9 pl-9 pr-7 rounded-lg border border-outline-variant/40 bg-surface-container-lowest text-on-surface text-xs md:text-sm appearance-none focus:outline-none focus:border-primary cursor-pointer"
                  >
                    {EMERGENCY_RELATIONS.map((rel) => (
                      <option key={rel.value} value={rel.value}>
                        {rel.label}
                      </option>
                    ))}
                  </select>
                  <Icon className="absolute right-2 text-on-surface-variant pointer-events-none text-base">
                    expand_more
                  </Icon>
                </div>
              </div>

              {/* Nama Lengkap Kontak Darurat */}
              <div className="space-y-1">
                <label
                  className="text-xs font-semibold text-on-surface block"
                  htmlFor="input-nama-darurat"
                >
                  Nama Lengkap Kontak{" "}
                  <span className="text-error font-bold">*</span>
                </label>
                <div className="relative flex items-center">
                  <Icon className="absolute left-3 text-on-surface-variant text-base">
                    person
                  </Icon>
                  <input
                    id="input-nama-darurat"
                    type="text"
                    required
                    value={emergencyName}
                    onChange={(e) => setEmergencyName(e.target.value)}
                    placeholder="Contoh: Ibu Ratna"
                    className="w-full h-9 pl-9 pr-3 rounded-lg border border-outline-variant/40 bg-surface-container-lowest text-on-surface text-xs md:text-sm focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              {/* Nomor Telepon Darurat */}
              <div className="space-y-1">
                <label
                  className="text-xs font-semibold text-on-surface block"
                  htmlFor="input-telp-darurat"
                >
                  Nomor Telepon Darurat{" "}
                  <span className="text-error font-bold">*</span>
                </label>
                <div className="relative flex items-center">
                  <Icon className="absolute left-3 text-on-surface-variant text-base">
                    call
                  </Icon>
                  <input
                    id="input-telp-darurat"
                    type="tel"
                    required
                    value={emergencyPhone}
                    onChange={(e) => setEmergencyPhone(e.target.value)}
                    placeholder="Contoh: +62 813-xxxx-xxxx"
                    className="w-full h-9 pl-9 pr-3 rounded-lg border border-outline-variant/40 bg-surface-container-lowest text-on-surface text-xs md:text-sm focus:outline-none focus:border-primary"
                  />
                </div>
              </div>
            </div>
          </div>
        </form>

        {/* FOOTER MODAL */}
        <div className="px-5 py-3 bg-surface-container-low border-t border-surface-container flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-1.5 text-on-surface-variant text-xs">
            <Icon className="text-secondary text-lg">encrypted</Icon>
            <span>
              Enkripsi Data Pribadi{" "}
              <strong className="text-on-surface font-semibold">AES-256</strong>{" "}
              Terlindungi
            </span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              disabled={isSaving}
              onClick={onClose}
              className="w-full sm:w-auto px-4 py-2 rounded-lg bg-surface-container text-on-surface hover:bg-surface-container-high text-xs md:text-sm font-semibold transition-colors shadow-sm disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              form="form-edit-penghuni"
              disabled={isSaving}
              className="w-full sm:w-auto px-5 py-2 rounded-lg bg-primary text-on-primary hover:bg-primary-container text-xs md:text-sm font-semibold flex items-center justify-center gap-1.5 shadow-md transition-all active:scale-95 disabled:opacity-70"
            >
              <Icon className={`text-base ${isSaving ? "animate-spin" : ""}`}>
                {isSaving ? "progress_activity" : "check_circle"}
              </Icon>
              <span>{isSaving ? "Menyimpan..." : "Simpan Perubahan"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
