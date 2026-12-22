import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../../services/api";
import Icon from "../../components/Icon";
import NavbarAdmin from "../../components/NavbarAdmin";

// ============================================================================
// DATA AWAL KAMAR
// ============================================================================
const INITIAL_ROOMS = [
  {
    id: "A01",
    code: "A01",
    floor: "Lantai 1",
    type: "Eksekutif",
    status: "maintenance",
    tenant: null,
    price: 2100000,
    size: "4x5 m",
    facilities: ["AC", "Kamar Mandi Dalam", "Lemari", "Meja Belajar"],
    note: "Servis AC (Tiket #402)",
  },
  {
    id: "A02",
    code: "A02",
    floor: "Lantai 1",
    type: "Eksekutif",
    status: "occupied",
    tenant: "Andi Wijaya",
    price: 2100000,
    size: "4x5 m",
    facilities: ["AC", "Kamar Mandi Dalam", "Lemari", "Meja Belajar"],
    note: "",
  },
  {
    id: "A03",
    code: "A03",
    floor: "Lantai 1",
    type: "Eksekutif",
    status: "occupied",
    tenant: "Rina Kusuma",
    price: 2100000,
    size: "4x5 m",
    facilities: ["AC", "Kamar Mandi Dalam", "Lemari", "Meja Belajar"],
    note: "",
  },
  {
    id: "A04",
    code: "A04",
    floor: "Lantai 1",
    type: "Eksekutif",
    status: "occupied",
    tenant: "Fajar Sidiq",
    price: 2100000,
    size: "4x5 m",
    facilities: ["AC", "Kamar Mandi Dalam", "Lemari", "Meja Belajar"],
    note: "",
  },
  {
    id: "A05",
    code: "A05",
    floor: "Lantai 1",
    type: "Eksekutif",
    status: "available",
    tenant: null,
    price: 2100000,
    size: "4x5 m",
    facilities: ["AC", "Kamar Mandi Dalam", "Lemari", "Meja Belajar"],
    note: "",
  },
  {
    id: "A06",
    code: "A06",
    floor: "Lantai 1",
    type: "Eksekutif",
    status: "occupied",
    tenant: "Taufik H.",
    price: 2100000,
    size: "4x5 m",
    facilities: ["AC", "Kamar Mandi Dalam", "Lemari", "Meja Belajar"],
    note: "",
  },
  {
    id: "A07",
    code: "A07",
    floor: "Lantai 1",
    type: "Eksekutif",
    status: "occupied",
    tenant: "Lestari Anisa",
    price: 2100000,
    size: "4x5 m",
    facilities: ["AC", "Kamar Mandi Dalam", "Lemari", "Meja Belajar"],
    note: "",
  },
  {
    id: "A08",
    code: "A08",
    floor: "Lantai 1",
    type: "Eksekutif",
    status: "occupied",
    tenant: "Panji Saputra",
    price: 2100000,
    size: "4x5 m",
    facilities: ["AC", "Kamar Mandi Dalam", "Lemari", "Meja Belajar"],
    note: "",
  },
  {
    id: "B01",
    code: "B01",
    floor: "Lantai 2",
    type: "Deluxe AC Queen",
    status: "occupied",
    tenant: "Hendra Gunawan",
    price: 1850000,
    size: "3x4 m",
    facilities: ["AC", "Kamar Mandi Dalam", "Lemari"],
    note: "",
  },
  {
    id: "B02",
    code: "B02",
    floor: "Lantai 2",
    type: "Deluxe AC Queen",
    status: "occupied",
    tenant: "Siti Sarah",
    price: 1850000,
    size: "3x4 m",
    facilities: ["AC", "Kamar Mandi Dalam", "Lemari"],
    note: "",
  },
  {
    id: "B03",
    code: "B03",
    floor: "Lantai 2",
    type: "Deluxe AC Queen",
    status: "occupied",
    tenant: "Maya Putri",
    price: 1850000,
    size: "3x4 m",
    facilities: ["AC", "Kamar Mandi Dalam", "Lemari"],
    note: "",
  },
  {
    id: "B04",
    code: "B04",
    floor: "Lantai 2",
    type: "Deluxe AC Queen",
    status: "occupied",
    tenant: "Dimas Aditya",
    price: 1850000,
    size: "3x4 m",
    facilities: ["AC", "Kamar Mandi Dalam", "Lemari"],
    note: "",
  },
  {
    id: "B05",
    code: "B05",
    floor: "Lantai 2",
    type: "Deluxe AC Queen",
    status: "occupied",
    tenant: "Eko Prabowo",
    price: 1850000,
    size: "3x4 m",
    facilities: ["AC", "Kamar Mandi Dalam", "Lemari"],
    note: "",
  },
  {
    id: "B06",
    code: "B06",
    floor: "Lantai 2",
    type: "Deluxe AC Queen",
    status: "available",
    tenant: null,
    price: 1850000,
    size: "3x4 m",
    facilities: ["AC", "Kamar Mandi Dalam", "Lemari"],
    note: "",
  },
  {
    id: "B07",
    code: "B07",
    floor: "Lantai 2",
    type: "Deluxe AC Queen",
    status: "occupied",
    tenant: "Bayu Segara",
    price: 1850000,
    size: "3x4 m",
    facilities: ["AC", "Kamar Mandi Dalam", "Lemari"],
    note: "",
  },
  {
    id: "B08",
    code: "B08",
    floor: "Lantai 2",
    type: "Deluxe AC Queen",
    status: "occupied",
    tenant: "Vina Melati",
    price: 1850000,
    size: "3x4 m",
    facilities: ["AC", "Kamar Mandi Dalam", "Lemari"],
    note: "",
  },
  {
    id: "C01",
    code: "C01",
    floor: "Lantai 3",
    type: "Standar & Balkon View",
    status: "occupied",
    tenant: "Budi Santoso",
    price: 1650000,
    size: "3x3 m",
    facilities: ["Fan", "Kamar Mandi Luar", "Meja Belajar"],
    note: "",
  },
  {
    id: "C02",
    code: "C02",
    floor: "Lantai 3",
    type: "Standar & Balkon View",
    status: "occupied",
    tenant: "Nadia Z.",
    price: 1650000,
    size: "3x3 m",
    facilities: ["Fan", "Kamar Mandi Luar", "Meja Belajar"],
    note: "",
  },
  {
    id: "C03",
    code: "C03",
    floor: "Lantai 3",
    type: "Standar & Balkon View",
    status: "available",
    tenant: null,
    price: 1650000,
    size: "3x3 m",
    facilities: ["Fan", "Kamar Mandi Luar", "Meja Belajar"],
    note: "",
  },
  {
    id: "C04",
    code: "C04",
    floor: "Lantai 3",
    type: "Standar & Balkon View",
    status: "occupied",
    tenant: "Reza Kurnia",
    price: 1650000,
    size: "3x3 m",
    facilities: ["Fan", "Kamar Mandi Luar", "Meja Belajar"],
    note: "",
  },
  {
    id: "C05",
    code: "C05",
    floor: "Lantai 3",
    type: "Standar & Balkon View",
    status: "available",
    tenant: null,
    price: 1650000,
    size: "3x3 m",
    facilities: ["Fan", "Kamar Mandi Luar", "Meja Belajar"],
    note: "",
  },
  {
    id: "C06",
    code: "C06",
    floor: "Lantai 3",
    type: "Standar & Balkon View",
    status: "occupied",
    tenant: "Farhan Alif",
    price: 1650000,
    size: "3x3 m",
    facilities: ["Fan", "Kamar Mandi Luar", "Meja Belajar"],
    note: "",
  },
  {
    id: "C07",
    code: "C07",
    floor: "Lantai 3",
    type: "Standar & Balkon View",
    status: "occupied",
    tenant: "Dewi Lestari",
    price: 1650000,
    size: "3x3 m",
    facilities: ["Fan", "Kamar Mandi Luar", "Meja Belajar"],
    note: "",
  },
  {
    id: "C08",
    code: "C08",
    floor: "Lantai 3",
    type: "Standar & Balkon View",
    status: "occupied",
    tenant: "Gilang R.",
    price: 1650000,
    size: "3x3 m",
    facilities: ["Fan", "Kamar Mandi Luar", "Meja Belajar"],
    note: "",
  },
];

// Semua pilihan fasilitas yang tersedia untuk kamar
const ALL_FACILITIES = [
  "AC",
  "Fan",
  "Kamar Mandi Dalam",
  "Kamar Mandi Luar",
  "Lemari",
  "Meja Belajar",
  "Kulkas Mini",
  "TV",
  "Balkon",
  "Water Heater",
];

// Label + warna badge status kamar
const STATUS_CONFIG = {
  occupied: {
    label: "Terisi",
    badgeClass:
      "bg-blue-50 text-blue-800 border border-blue-200",
    dotClass: "bg-blue-500",
  },
  available: {
    label: "Tersedia",
    badgeClass:
      "bg-emerald-50 text-emerald-800 border border-emerald-200",
    dotClass: "bg-emerald-500",
  },
  maintenance: {
    label: "Perbaikan",
    badgeClass:
      "bg-rose-50 text-rose-800 border border-rose-200",
    dotClass: "bg-rose-500",
  },
};

// Format harga ke rupiah
function formatRupiah(value) {
  return "Rp " + Number(value).toLocaleString("id-ID");
}

// ============================================================================
// MODAL TAMBAH KAMAR
// ============================================================================
function ModalTambahKamar({ onClose, onSave }) {
  const [form, setForm] = useState({
    code: "",
    floor: "Lantai 1",
    type: "",
    status: "available",
    price: "",
    size: "",
    facilities: [],
    note: "",
  });
  const [errors, setErrors] = useState({});

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: "" }));
  }

  function toggleFacility(fac) {
    setForm((prev) => ({
      ...prev,
      facilities: prev.facilities.includes(fac)
        ? prev.facilities.filter((f) => f !== fac)
        : [...prev.facilities, fac],
    }));
  }

  function validate() {
    const e = {};
    if (!form.code.trim()) e.code = "Nomor kamar wajib diisi.";
    if (!form.type.trim()) e.type = "Tipe kamar wajib diisi.";
    if (!form.price || isNaN(Number(form.price)) || Number(form.price) <= 0)
      e.price = "Harga sewa wajib diisi dengan angka valid.";
    if (!form.size.trim()) e.size = "Ukuran kamar wajib diisi.";
    return e;
  }

  function handleSubmit(e) {
    e.preventDefault();
    const e2 = validate();
    if (Object.keys(e2).length > 0) {
      setErrors(e2);
      return;
    }
    onSave({
      ...form,
      id: form.code.trim().toUpperCase(),
      code: form.code.trim().toUpperCase(),
      price: Number(form.price),
      tenant: null,
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-surface/40 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-surface-container-lowest w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-primary text-on-primary px-space-lg py-space-md flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Icon className="text-[22px]">add_circle</Icon>
            <span className="font-label-lg text-label-lg font-bold">
              Tambah Data Kamar Baru
            </span>
          </div>
          <button
            type="button"
            aria-label="Tutup form tambah kamar"
            onClick={onClose}
            className="text-on-primary hover:bg-on-primary/20 rounded-lg p-1 transition-colors"
          >
            <Icon className="text-[20px]">close</Icon>
          </button>
        </div>

        {/* Body Form */}
        <form
          onSubmit={handleSubmit}
          className="p-space-lg flex flex-col gap-4 overflow-y-auto"
        >
          {/* Nomor Kamar */}
          <div className="flex flex-col gap-1">
            <label className="font-label-sm text-label-sm text-on-surface-variant">
              Nomor / Kode Kamar <span className="text-error">*</span>
            </label>
            <input
              type="text"
              value={form.code}
              onChange={(e) => handleChange("code", e.target.value)}
              placeholder="Contoh: D01"
              className={`w-full bg-surface-container-low rounded-xl px-3 py-2.5 font-body-md text-body-md text-on-surface outline-none focus:ring-2 focus:ring-primary/40 transition-all ${
                errors.code ? "ring-2 ring-error" : ""
              }`}
            />
            {errors.code && (
              <span className="text-error font-body-sm text-body-sm">
                {errors.code}
              </span>
            )}
          </div>

          {/* Lantai & Tipe */}
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label className="font-label-sm text-label-sm text-on-surface-variant">
                Lantai
              </label>
              <select
                value={form.floor}
                onChange={(e) => handleChange("floor", e.target.value)}
                className="w-full bg-surface-container-low rounded-xl px-3 py-2.5 font-body-md text-body-md text-on-surface outline-none focus:ring-2 focus:ring-primary/40 transition-all"
              >
                <option>Lantai 1</option>
                <option>Lantai 2</option>
                <option>Lantai 3</option>
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="font-label-sm text-label-sm text-on-surface-variant">
                Tipe Kamar <span className="text-error">*</span>
              </label>
              <input
                type="text"
                value={form.type}
                onChange={(e) => handleChange("type", e.target.value)}
                placeholder="Contoh: Eksekutif"
                className={`w-full bg-surface-container-low rounded-xl px-3 py-2.5 font-body-md text-body-md text-on-surface outline-none focus:ring-2 focus:ring-primary/40 transition-all ${
                  errors.type ? "ring-2 ring-error" : ""
                }`}
              />
              {errors.type && (
                <span className="text-error font-body-sm text-body-sm">
                  {errors.type}
                </span>
              )}
            </div>
          </div>

          {/* Harga Sewa & Ukuran */}
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label className="font-label-sm text-label-sm text-on-surface-variant">
                Harga Sewa / Bln (Rp) <span className="text-error">*</span>
              </label>
              <input
                type="number"
                value={form.price}
                onChange={(e) => handleChange("price", e.target.value)}
                placeholder="Contoh: 2100000"
                min="0"
                className={`w-full bg-surface-container-low rounded-xl px-3 py-2.5 font-body-md text-body-md text-on-surface outline-none focus:ring-2 focus:ring-primary/40 transition-all ${
                  errors.price ? "ring-2 ring-error" : ""
                }`}
              />
              {errors.price && (
                <span className="text-error font-body-sm text-body-sm">
                  {errors.price}
                </span>
              )}
            </div>
            <div className="flex flex-col gap-1">
              <label className="font-label-sm text-label-sm text-on-surface-variant">
                Ukuran Kamar <span className="text-error">*</span>
              </label>
              <input
                type="text"
                value={form.size}
                onChange={(e) => handleChange("size", e.target.value)}
                placeholder="Contoh: 4x5 m"
                className={`w-full bg-surface-container-low rounded-xl px-3 py-2.5 font-body-md text-body-md text-on-surface outline-none focus:ring-2 focus:ring-primary/40 transition-all ${
                  errors.size ? "ring-2 ring-error" : ""
                }`}
              />
              {errors.size && (
                <span className="text-error font-body-sm text-body-sm">
                  {errors.size}
                </span>
              )}
            </div>
          </div>

          {/* Status */}
          <div className="flex flex-col gap-1">
            <label className="font-label-sm text-label-sm text-on-surface-variant">
              Status Kamar
            </label>
            <select
              value={form.status}
              onChange={(e) => handleChange("status", e.target.value)}
              className="w-full bg-surface-container-low rounded-xl px-3 py-2.5 font-body-md text-body-md text-on-surface outline-none focus:ring-2 focus:ring-primary/40 transition-all"
            >
              <option value="available">Tersedia</option>
              <option value="occupied">Terisi</option>
              <option value="maintenance">Perbaikan</option>
            </select>
          </div>

          {/* Fasilitas */}
          <div className="flex flex-col gap-2">
            <label className="font-label-sm text-label-sm text-on-surface-variant">
              Fasilitas Tersedia
            </label>
            <div className="flex flex-wrap gap-2">
              {ALL_FACILITIES.map((fac) => (
                <button
                  key={fac}
                  type="button"
                  onClick={() => toggleFacility(fac)}
                  className={`px-3 py-1.5 rounded-xl font-label-sm text-label-sm transition-all ${
                    form.facilities.includes(fac)
                      ? "bg-primary text-on-primary shadow-sm"
                      : "bg-surface-container text-on-surface-variant hover:bg-surface-container-high"
                  }`}
                >
                  {fac}
                </button>
              ))}
            </div>
          </div>

          {/* Catatan */}
          <div className="flex flex-col gap-1">
            <label className="font-label-sm text-label-sm text-on-surface-variant">
              Catatan (opsional)
            </label>
            <textarea
              value={form.note}
              onChange={(e) => handleChange("note", e.target.value)}
              placeholder="Contoh: Butuh pengecatan ulang"
              rows={2}
              className="w-full bg-surface-container-low rounded-xl px-3 py-2.5 font-body-md text-body-md text-on-surface outline-none focus:ring-2 focus:ring-primary/40 transition-all resize-none"
            />
          </div>

          {/* Tombol Aksi */}
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-surface-container text-on-surface font-label-md text-label-md hover:bg-surface-container-high transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-primary text-on-primary font-label-md text-label-md hover:opacity-95 transition-all active:scale-[0.98] flex items-center gap-2"
            >
              <Icon className="text-[18px]">save</Icon>
              Simpan Kamar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// MODAL EDIT KAMAR
// ============================================================================
function ModalEditKamar({ room, onClose, onSave }) {
  const [form, setForm] = useState({
    code: room.code,
    floor: room.floor,
    type: room.type,
    status: room.status,
    price: String(room.price),
    size: room.size,
    facilities: [...room.facilities],
    note: room.note || "",
  });
  const [errors, setErrors] = useState({});

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: "" }));
  }

  function toggleFacility(fac) {
    setForm((prev) => ({
      ...prev,
      facilities: prev.facilities.includes(fac)
        ? prev.facilities.filter((f) => f !== fac)
        : [...prev.facilities, fac],
    }));
  }

  function validate() {
    const e = {};
    if (!form.type.trim()) e.type = "Tipe kamar wajib diisi.";
    if (!form.price || isNaN(Number(form.price)) || Number(form.price) <= 0)
      e.price = "Harga sewa wajib diisi dengan angka valid.";
    if (!form.size.trim()) e.size = "Ukuran kamar wajib diisi.";
    return e;
  }

  function handleSubmit(e) {
    e.preventDefault();
    const e2 = validate();
    if (Object.keys(e2).length > 0) {
      setErrors(e2);
      return;
    }
    onSave({ ...room, ...form, price: Number(form.price) });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-surface/40 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-surface-container-lowest w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-secondary text-on-secondary px-space-lg py-space-md flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Icon className="text-[22px]">edit</Icon>
            <span className="font-label-lg text-label-lg font-bold">
              Edit Data Kamar — {room.code}
            </span>
          </div>
          <button
            type="button"
            aria-label="Tutup form edit kamar"
            onClick={onClose}
            className="text-on-secondary hover:bg-on-secondary/20 rounded-lg p-1 transition-colors"
          >
            <Icon className="text-[20px]">close</Icon>
          </button>
        </div>

        {/* Body Form */}
        <form
          onSubmit={handleSubmit}
          className="p-space-lg flex flex-col gap-4 overflow-y-auto"
        >
          {/* Nomor Kamar (readonly) */}
          <div className="flex flex-col gap-1">
            <label className="font-label-sm text-label-sm text-on-surface-variant">
              Nomor / Kode Kamar
            </label>
            <div className="w-full bg-surface-container rounded-xl px-3 py-2.5 font-body-md text-body-md text-on-surface-variant opacity-70">
              {form.code}
            </div>
          </div>

          {/* Lantai & Tipe */}
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label className="font-label-sm text-label-sm text-on-surface-variant">
                Lantai
              </label>
              <select
                value={form.floor}
                onChange={(e) => handleChange("floor", e.target.value)}
                className="w-full bg-surface-container-low rounded-xl px-3 py-2.5 font-body-md text-body-md text-on-surface outline-none focus:ring-2 focus:ring-secondary/40 transition-all"
              >
                <option>Lantai 1</option>
                <option>Lantai 2</option>
                <option>Lantai 3</option>
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="font-label-sm text-label-sm text-on-surface-variant">
                Tipe Kamar <span className="text-error">*</span>
              </label>
              <input
                type="text"
                value={form.type}
                onChange={(e) => handleChange("type", e.target.value)}
                className={`w-full bg-surface-container-low rounded-xl px-3 py-2.5 font-body-md text-body-md text-on-surface outline-none focus:ring-2 focus:ring-secondary/40 transition-all ${
                  errors.type ? "ring-2 ring-error" : ""
                }`}
              />
              {errors.type && (
                <span className="text-error font-body-sm text-body-sm">
                  {errors.type}
                </span>
              )}
            </div>
          </div>

          {/* Harga Sewa & Ukuran */}
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label className="font-label-sm text-label-sm text-on-surface-variant">
                Harga Sewa / Bln (Rp) <span className="text-error">*</span>
              </label>
              <input
                type="number"
                value={form.price}
                onChange={(e) => handleChange("price", e.target.value)}
                min="0"
                className={`w-full bg-surface-container-low rounded-xl px-3 py-2.5 font-body-md text-body-md text-on-surface outline-none focus:ring-2 focus:ring-secondary/40 transition-all ${
                  errors.price ? "ring-2 ring-error" : ""
                }`}
              />
              {errors.price && (
                <span className="text-error font-body-sm text-body-sm">
                  {errors.price}
                </span>
              )}
            </div>
            <div className="flex flex-col gap-1">
              <label className="font-label-sm text-label-sm text-on-surface-variant">
                Ukuran Kamar <span className="text-error">*</span>
              </label>
              <input
                type="text"
                value={form.size}
                onChange={(e) => handleChange("size", e.target.value)}
                className={`w-full bg-surface-container-low rounded-xl px-3 py-2.5 font-body-md text-body-md text-on-surface outline-none focus:ring-2 focus:ring-secondary/40 transition-all ${
                  errors.size ? "ring-2 ring-error" : ""
                }`}
              />
              {errors.size && (
                <span className="text-error font-body-sm text-body-sm">
                  {errors.size}
                </span>
              )}
            </div>
          </div>

          {/* Status */}
          <div className="flex flex-col gap-1">
            <label className="font-label-sm text-label-sm text-on-surface-variant">
              Status Kamar
            </label>
            <select
              value={form.status}
              onChange={(e) => handleChange("status", e.target.value)}
              className="w-full bg-surface-container-low rounded-xl px-3 py-2.5 font-body-md text-body-md text-on-surface outline-none focus:ring-2 focus:ring-secondary/40 transition-all"
            >
              <option value="available">Tersedia</option>
              <option value="occupied">Terisi</option>
              <option value="maintenance">Perbaikan</option>
            </select>
          </div>

          {/* Fasilitas */}
          <div className="flex flex-col gap-2">
            <label className="font-label-sm text-label-sm text-on-surface-variant">
              Fasilitas Tersedia
            </label>
            <div className="flex flex-wrap gap-2">
              {ALL_FACILITIES.map((fac) => (
                <button
                  key={fac}
                  type="button"
                  onClick={() => toggleFacility(fac)}
                  className={`px-3 py-1.5 rounded-xl font-label-sm text-label-sm transition-all ${
                    form.facilities.includes(fac)
                      ? "bg-secondary text-on-secondary shadow-sm"
                      : "bg-surface-container text-on-surface-variant hover:bg-surface-container-high"
                  }`}
                >
                  {fac}
                </button>
              ))}
            </div>
          </div>

          {/* Catatan */}
          <div className="flex flex-col gap-1">
            <label className="font-label-sm text-label-sm text-on-surface-variant">
              Catatan (opsional)
            </label>
            <textarea
              value={form.note}
              onChange={(e) => handleChange("note", e.target.value)}
              rows={2}
              className="w-full bg-surface-container-low rounded-xl px-3 py-2.5 font-body-md text-body-md text-on-surface outline-none focus:ring-2 focus:ring-secondary/40 transition-all resize-none"
            />
          </div>

          {/* Tombol Aksi */}
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-surface-container text-on-surface font-label-md text-label-md hover:bg-surface-container-high transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-secondary text-on-secondary font-label-md text-label-md hover:opacity-95 transition-all active:scale-[0.98] flex items-center gap-2"
            >
              <Icon className="text-[18px]">save</Icon>
              Simpan Perubahan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// MODAL HAPUS KAMAR
// ============================================================================
function ModalHapusKamar({ room, onClose, onConfirm }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-surface/40 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-surface-container-lowest w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-error text-on-error px-space-lg py-space-md flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Icon className="text-[22px]">delete_forever</Icon>
            <span className="font-label-lg text-label-lg font-bold">
              Hapus Data Kamar
            </span>
          </div>
          <button
            type="button"
            aria-label="Tutup dialog hapus kamar"
            onClick={onClose}
            className="text-on-error hover:bg-on-error/20 rounded-lg p-1 transition-colors"
          >
            <Icon className="text-[20px]">close</Icon>
          </button>
        </div>

        {/* Body */}
        <div className="p-space-lg flex flex-col gap-4">
          {/* Ikon peringatan */}
          <div className="flex flex-col items-center gap-3 py-2">
            <div className="w-16 h-16 rounded-full bg-error-container flex items-center justify-center">
              <Icon className="text-[36px] text-on-error-container">
                warning
              </Icon>
            </div>
            <div className="text-center">
              <p className="font-headline-sm text-headline-sm text-on-surface">
                Hapus Kamar {room.code}?
              </p>
              <p className="font-body-md text-body-md text-on-surface-variant mt-1">
                Tindakan ini akan menghapus seluruh data kamar{" "}
                <strong>{room.code}</strong> ({room.type} — {room.floor}){" "}
                secara permanen dan tidak dapat dibatalkan.
              </p>
            </div>
          </div>

          {/* Info kamar yang akan dihapus */}
          <div className="bg-error-container/30 rounded-xl p-3 flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <Icon className="text-[16px] text-error">meeting_room</Icon>
              <span className="font-label-md text-label-md text-on-surface">
                {room.code} — {room.type}
              </span>
            </div>
            <span className="font-body-sm text-body-sm text-on-surface-variant ml-6">
              {room.floor} • {formatRupiah(room.price)}/bln
            </span>
            {room.status === "occupied" && (
              <span className="ml-6 font-body-sm text-body-sm text-error font-semibold">
                ⚠ Kamar ini sedang dihuni oleh {room.tenant}
              </span>
            )}
          </div>

          {/* Tombol Aksi */}
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-surface-container text-on-surface font-label-md text-label-md hover:bg-surface-container-high transition-colors"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => onConfirm(room.id)}
              className="px-5 py-2 rounded-xl bg-error text-on-error font-label-md text-label-md hover:opacity-95 transition-all active:scale-[0.98] flex items-center gap-2"
            >
              <Icon className="text-[18px]">delete</Icon>
              Ya, Hapus Kamar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// HALAMAN UTAMA MANAJEMEN KAMAR
// ============================================================================
/**
 * HalamanManajemenKamar
 * Halaman Manajemen Data Kamar pada folder `src/pages/Admin Pages/`:
 * - Menggunakan komponen NavbarAdmin (sidebar & topbar admin)
 * - Menampilkan ringkasan KPI kamar (total, terisi, tersedia, perbaikan)
 * - Menampilkan tabel lengkap semua kamar dengan filter & pencarian
 * - Menyediakan popup Tambah, Edit, dan Hapus data kamar
 */
export default function HalamanManajemenKamar({ onNavigate }) {
  // ============================================================================
  // STATE
  // ============================================================================
  const [rooms, setRooms] = useState(INITIAL_ROOMS);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [floorFilter, setFloorFilter] = useState("all");

  // Modal state
  const [modalTambah, setModalTambah] = useState(false);
  const [modalEdit, setModalEdit] = useState(null); // room object | null
  const [modalHapus, setModalHapus] = useState(null); // room object | null

  // Toast notifikasi
  const [toast, setToast] = useState("");
  const toastTimerRef = useRef(null);

  function mapRoomFromApi(r) {
    return {
      id: r.id,
      _id: r.id,
      code: r.room_number || r.code,
      floor: r.floor || "Lantai 1",
      type: r.type || "Standard",
      status: r.ui_status || (r.status === "Penuh" ? "occupied" : r.status === "Maintenance" ? "maintenance" : "available"),
      tenant: r.current_tenant_name || r.tenant || null,
      price: Number(r.price ?? r.pricing?.monthly ?? 0),
      size: r.size || (r.dimension ? r.dimension.replace("Dimensi: ", "") : "3x4 m"),
      facilities: Array.isArray(r.facilities) ? r.facilities : [],
      note: r.note || "",
    };
  }

  async function fetchRooms() {
    try {
      const res = await api.getRooms();
      if (Array.isArray(res.data)) {
        setRooms(res.data.map(mapRoomFromApi));
      }
    } catch (err) {
      showToast(err.message || "Gagal memuat data kamar.");
    }
  }

  useEffect(() => {
    fetchRooms();
  }, []);

  function showToast(message) {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(message);
    toastTimerRef.current = setTimeout(() => setToast(""), 3000);
  }

  // ============================================================================
  // FILTER & PENCARIAN
  // ============================================================================
  const filteredRooms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rooms.filter((room) => {
      const matchStatus =
        statusFilter === "all" || room.status === statusFilter;
      const matchFloor =
        floorFilter === "all" || room.floor === floorFilter;
      const matchSearch =
        !q ||
        room.code.toLowerCase().includes(q) ||
        room.type.toLowerCase().includes(q) ||
        (room.tenant || "").toLowerCase().includes(q) ||
        room.floor.toLowerCase().includes(q);
      return matchStatus && matchFloor && matchSearch;
    });
  }, [rooms, statusFilter, floorFilter, searchQuery]);

  // ============================================================================
  // METRIK KPI
  // ============================================================================
  const kpi = useMemo(() => {
    const total = rooms.length;
    const occupied = rooms.filter((r) => r.status === "occupied").length;
    const available = rooms.filter((r) => r.status === "available").length;
    const maintenance = rooms.filter((r) => r.status === "maintenance").length;
    return { total, occupied, available, maintenance };
  }, [rooms]);

  // ============================================================================
  // HANDLER CRUD KE MONGODB
  // ============================================================================
  async function handleTambahSave(newRoom) {
    try {
      const res = await api.createRoom({
        room_number: newRoom.code,
        floor: newRoom.floor,
        type: newRoom.type,
        status: newRoom.status,
        tenant: newRoom.tenant,
        price: Number(newRoom.price),
        size: newRoom.size,
        facilities: newRoom.facilities,
        note: newRoom.note,
      });
      setRooms((prev) => [...prev, mapRoomFromApi(res.data)]);
      setModalTambah(false);
      showToast(res.message || `Kamar ${newRoom.code} berhasil ditambahkan.`);
    } catch (err) {
      showToast(err.message || "Gagal menambahkan kamar.");
    }
  }

  async function handleEditSave(updatedRoom) {
    try {
      const res = await api.updateRoom(updatedRoom.id, {
        room_number: updatedRoom.code,
        floor: updatedRoom.floor,
        type: updatedRoom.type,
        status: updatedRoom.status,
        tenant: updatedRoom.tenant,
        price: Number(updatedRoom.price),
        size: updatedRoom.size,
        facilities: updatedRoom.facilities,
        note: updatedRoom.note,
      });
      const mapped = mapRoomFromApi(res.data);
      setRooms((prev) => prev.map((r) => (r.id === updatedRoom.id ? mapped : r)));
      setModalEdit(null);
      showToast(res.message || `Data kamar ${updatedRoom.code} berhasil diperbarui.`);
    } catch (err) {
      showToast(err.message || "Gagal memperbarui kamar.");
    }
  }

  async function handleHapusConfirm(roomId) {
    try {
      const res = await api.deleteRoom(roomId);
      setRooms((prev) => prev.filter((r) => r.id !== roomId));
      setModalHapus(null);
      showToast(res.message || "Kamar berhasil dihapus dari MongoDB.");
    } catch (err) {
      showToast(err.message || "Gagal menghapus kamar.");
    }
  }

  // ============================================================================
  // RENDER
  // ============================================================================
  return (
    <NavbarAdmin
      activePage="admin-kamar"
      onNavigate={onNavigate}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
    >
      <div className="flex flex-col w-full">
        <div className="px-margin md:px-space-xl py-space-lg flex flex-col gap-space-lg pb-12">

          {/* ================================================================
              HEADER HALAMAN & TOMBOL TAMBAH KAMAR
              ================================================================ */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-space-md">
            <div className="flex flex-col gap-1">
              <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">
                Manajemen Data Kamar
              </h1>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Kelola seluruh unit kamar kost: tambah, perbarui, dan hapus
                data secara terpusat.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setModalTambah(true)}
              className="inline-flex items-center gap-2 px-space-md py-2.5 rounded-xl bg-primary text-on-primary font-label-lg text-label-lg shadow-sm hover:opacity-95 transition-all active:scale-[0.98] shrink-0"
            >
              <Icon className="text-[20px]">add</Icon>
              <span>Tambah Kamar Baru</span>
            </button>
          </div>

          {/* ================================================================
              KARTU KPI RINGKASAN KAMAR (4 KARTU)
              ================================================================ */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-gutter-desktop">
            {/* Total Kamar */}
            <div className="p-space-md rounded-2xl bg-surface-container-lowest shadow-sm flex items-center justify-between">
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
                  Total Kamar
                </span>
                <span className="font-display-lg text-display-lg text-on-surface mt-1">
                  {kpi.total}
                </span>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-surface-container flex items-center justify-center text-primary">
                <Icon className="text-[26px]">meeting_room</Icon>
              </div>
            </div>

            {/* Terisi */}
            <div className="p-space-md rounded-2xl bg-surface-container-lowest shadow-sm flex items-center justify-between">
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
                  Terisi
                </span>
                <span className="font-display-lg text-display-lg text-blue-700 mt-1">
                  {kpi.occupied}
                </span>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600">
                <Icon className="text-[26px]">person</Icon>
              </div>
            </div>

            {/* Tersedia */}
            <div className="p-space-md rounded-2xl bg-surface-container-lowest shadow-sm flex items-center justify-between">
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
                  Tersedia
                </span>
                <span className="font-display-lg text-display-lg text-emerald-700 mt-1">
                  {kpi.available}
                </span>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                <Icon className="text-[26px]">check_circle</Icon>
              </div>
            </div>

            {/* Perbaikan */}
            <div className="p-space-md rounded-2xl bg-surface-container-lowest shadow-sm flex items-center justify-between">
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm text-error uppercase tracking-wider font-bold">
                  Perbaikan
                </span>
                <span className="font-display-lg text-display-lg text-error mt-1">
                  {kpi.maintenance}
                </span>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-error-container flex items-center justify-center text-on-error-container">
                <Icon className="text-[26px]">build</Icon>
              </div>
            </div>
          </div>

          {/* ================================================================
              BAR FILTER & PENCARIAN
              ================================================================ */}
          <div className="bg-surface-container-lowest p-space-md rounded-2xl shadow-sm flex flex-col gap-space-md">
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-space-md">

              {/* Filter Status */}
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { key: "all", label: `Semua (${rooms.length})` },
                  { key: "occupied", label: `Terisi (${kpi.occupied})` },
                  { key: "available", label: `Tersedia (${kpi.available})` },
                  { key: "maintenance", label: `Perbaikan (${kpi.maintenance})` },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setStatusFilter(item.key)}
                    className={`px-4 py-2 rounded-xl font-label-sm text-label-sm whitespace-nowrap transition-colors ${
                      statusFilter === item.key
                        ? "bg-secondary-container text-on-secondary-container shadow-sm"
                        : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {/* Filter Lantai + Pencarian */}
              <div className="flex items-center gap-2 shrink-0">
                <select
                  value={floorFilter}
                  onChange={(e) => setFloorFilter(e.target.value)}
                  className="bg-surface-container-low rounded-xl px-3 py-2 font-label-sm text-label-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30 transition-all"
                >
                  <option value="all">Semua Lantai</option>
                  <option value="Lantai 1">Lantai 1</option>
                  <option value="Lantai 2">Lantai 2</option>
                  <option value="Lantai 3">Lantai 3</option>
                </select>

                <div className="flex items-center gap-2 bg-surface-container-low px-3 py-2 rounded-xl w-full sm:w-72">
                  <Icon className="text-[20px] text-outline">search</Icon>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari no. kamar, tipe, penghuni..."
                    className="bg-transparent border-none text-body-sm font-body-sm focus:outline-none w-full text-on-surface placeholder:text-outline"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* ================================================================
              TABEL DATA KAMAR
              ================================================================ */}
          <div className="bg-surface-container-lowest rounded-2xl shadow-sm overflow-hidden flex flex-col">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider">
                    <th className="py-3.5 px-space-md font-semibold">
                      No. Kamar
                    </th>
                    <th className="py-3.5 px-space-md font-semibold">
                      Lantai &amp; Tipe
                    </th>
                    <th className="py-3.5 px-space-md font-semibold">
                      Status
                    </th>
                    <th className="py-3.5 px-space-md font-semibold">
                      Penghuni
                    </th>
                    <th className="py-3.5 px-space-md font-semibold">
                      Harga Sewa
                    </th>
                    <th className="py-3.5 px-space-md font-semibold">
                      Ukuran
                    </th>
                    <th className="py-3.5 px-space-md font-semibold">
                      Fasilitas
                    </th>
                    <th className="py-3.5 px-space-md font-semibold text-center">
                      Tindakan
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-container-low/60">
                  {filteredRooms.length > 0 ? (
                    filteredRooms.map((room) => {
                      const cfg = STATUS_CONFIG[room.status];
                      return (
                        <tr
                          key={room.id}
                          className="hover:bg-surface-container-low/60 transition-colors"
                        >
                          {/* No. Kamar */}
                          <td className="py-4 px-space-md">
                            <div className="flex items-center gap-2">
                              <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
                                <span className="font-label-lg text-label-lg text-primary font-bold">
                                  {room.code}
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* Lantai & Tipe */}
                          <td className="py-4 px-space-md">
                            <div className="flex flex-col">
                              <span className="font-label-lg text-label-lg text-on-surface">
                                {room.type}
                              </span>
                              <span className="font-body-sm text-body-sm text-on-surface-variant">
                                {room.floor}
                              </span>
                            </div>
                          </td>

                          {/* Status */}
                          <td className="py-4 px-space-md">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-label-sm text-label-sm ${cfg.badgeClass}`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${cfg.dotClass}`}
                              />
                              {cfg.label}
                            </span>
                            {room.status === "maintenance" && room.note && (
                              <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5 max-w-[160px] truncate">
                                {room.note}
                              </p>
                            )}
                          </td>

                          {/* Penghuni */}
                          <td className="py-4 px-space-md">
                            {room.tenant ? (
                              <span className="font-body-md text-body-md text-on-surface">
                                {room.tenant}
                              </span>
                            ) : (
                              <span className="font-body-md text-body-md text-on-surface-variant opacity-60 italic">
                                —
                              </span>
                            )}
                          </td>

                          {/* Harga Sewa */}
                          <td className="py-4 px-space-md">
                            <span className="font-label-md text-label-md text-on-surface font-semibold">
                              {formatRupiah(room.price)}
                            </span>
                            <span className="font-body-sm text-body-sm text-on-surface-variant">
                              /bln
                            </span>
                          </td>

                          {/* Ukuran */}
                          <td className="py-4 px-space-md">
                            <span className="font-body-md text-body-md text-on-surface">
                              {room.size}
                            </span>
                          </td>

                          {/* Fasilitas */}
                          <td className="py-4 px-space-md max-w-[200px]">
                            <div className="flex flex-wrap gap-1">
                              {room.facilities.slice(0, 3).map((fac) => (
                                <span
                                  key={fac}
                                  className="px-2 py-0.5 rounded-lg bg-surface-container font-label-sm text-label-sm text-on-surface-variant text-[11px]"
                                >
                                  {fac}
                                </span>
                              ))}
                              {room.facilities.length > 3 && (
                                <span className="px-2 py-0.5 rounded-lg bg-surface-container-high font-label-sm text-label-sm text-on-surface-variant text-[11px]">
                                  +{room.facilities.length - 3}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Tindakan */}
                          <td className="py-4 px-space-md">
                            <div className="flex items-center justify-center gap-1">
                              {/* Tombol Edit */}
                              <button
                                type="button"
                                title="Edit Data Kamar"
                                onClick={() => setModalEdit(room)}
                                className="p-2 rounded-lg text-on-surface-variant hover:bg-secondary-container/50 hover:text-secondary transition-all"
                              >
                                <Icon className="text-[20px]">edit</Icon>
                              </button>

                              {/* Tombol Hapus */}
                              <button
                                type="button"
                                title="Hapus Data Kamar"
                                onClick={() => setModalHapus(room)}
                                className="p-2 rounded-lg text-on-surface-variant hover:bg-error-container/60 hover:text-error transition-all"
                              >
                                <Icon className="text-[20px]">delete</Icon>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td
                        colSpan={8}
                        className="py-10 text-center font-body-md text-body-md text-on-surface-variant"
                      >
                        Tidak ada data kamar yang sesuai dengan pencarian Anda.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer Tabel */}
            <div className="px-space-md py-3 bg-surface-container-low flex items-center justify-between">
              <span className="font-body-sm text-body-sm text-on-surface-variant">
                Menampilkan {filteredRooms.length} dari {rooms.length} unit kamar
              </span>
              <button
                type="button"
                onClick={() => setModalTambah(true)}
                className="inline-flex items-center gap-1.5 text-primary font-label-sm text-label-sm hover:underline"
              >
                <Icon className="text-[16px]">add</Icon>
                Tambah Kamar
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ======================================================================
          MODAL POPUP — TAMBAH KAMAR
          ====================================================================== */}
      {modalTambah && (
        <ModalTambahKamar
          onClose={() => setModalTambah(false)}
          onSave={handleTambahSave}
        />
      )}

      {/* ======================================================================
          MODAL POPUP — EDIT KAMAR
          ====================================================================== */}
      {modalEdit && (
        <ModalEditKamar
          room={modalEdit}
          onClose={() => setModalEdit(null)}
          onSave={handleEditSave}
        />
      )}

      {/* ======================================================================
          MODAL POPUP — HAPUS KAMAR
          ====================================================================== */}
      {modalHapus && (
        <ModalHapusKamar
          room={modalHapus}
          onClose={() => setModalHapus(null)}
          onConfirm={handleHapusConfirm}
        />
      )}

      {/* Toast Notifikasi */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-50 bg-inverse-surface text-inverse-on-surface px-space-md py-3 rounded-xl shadow-xl flex items-center gap-space-sm"
        >
          <Icon className="text-secondary-fixed text-[20px]">task_alt</Icon>
          <span className="font-body-sm text-body-sm">{toast}</span>
        </div>
      )}
    </NavbarAdmin>
  );
}
