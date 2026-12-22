import { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";
import Footer from "../components/Footer";
import Icon from "../components/Icon";
import ModalEditPenghuni from "../components/ModalEditPenghuni";
import Navbar from "../components/Navbar";

// Data awal profil penghuni (dapat diperbarui melalui pop-up Edit Data Penghuni)
const INITIAL_PROFIL_DATA = {
  nama: "Dimas Setiawan",
  nikFull: "3174092508960002",
  nikMasked: "3174**********0002",
  whatsappLocal: "812-3490-8812",
  email: "dimas.setiawan@techcorp.co.id",
  alamatKtp: "Jl. Cempaka Putih Timur No. 14, Jakarta Pusat, DKI Jakarta",
  emergencyRelation: "Ibu Kandung",
  emergencyName: "Ny. Ratna Sulistyowati",
  emergencyPhone: "+62 813-8822-0941",
};

/**
 * HalamanProfilPenghuni
 * Halaman Portal Penghuni yang menampilkan ringkasan profil, informasi kamar & kontrak sewa,
 * data pribadi & kontak darurat, dokumen legalitas KTP, serta pop-up edit data penghuni.
 */
export default function HalamanProfilPenghuni({ onNavigate }) {
  // ==========================================================================
  // STATE HALAMAN PROFIL PENGHUNI
  // ==========================================================================

  const { updateUserLocally } = useAuth();
  const [profilData, setProfilData] = useState(INITIAL_PROFIL_DATA);
  const [activeRoom, setActiveRoom] = useState(null);
  const [activeLease, setActiveLease] = useState(null);

  useEffect(() => {
    let mounted = true;
    api
      .getProfile()
      .then((res) => {
        if (!mounted || !res.data?.user) return;
        const u = res.data.user;
        setProfilData({
          nama: u.name || INITIAL_PROFIL_DATA.nama,
          nikFull: u.nik || "-",
          nikMasked: u.nik_masked || "-",
          whatsappLocal: u.whatsapp_local || "",
          email: u.email || "",
          alamatKtp: u.address_ktp || "Belum diisi",
          emergencyRelation: u.emergency_relation || "Ibu Kandung",
          emergencyName: u.emergency_name || "Belum diisi",
          emergencyPhone: u.emergency_phone || u.emergency_contact || "-",
          memberCode: u.member_code || "KST-NEW",
          idCardUrl: u.id_card_url || null,
          idCardStatus: u.id_card_status || "Pending Review",
          avatarUrl: u.avatar_url || null,
        });
        setActiveRoom(res.data.room || null);
        setActiveLease(res.data.active_lease || null);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  // State untuk menampilkan/menyembunyikan nomor NIK secara utuh
  const [isNikRevealed, setIsNikRevealed] = useState(false);

  // State buka/tutup pop-up modal edit data penghuni
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // State nama dokumen KTP terbaru jika pengguna memilih file baru
  const [uploadedKtpName, setUploadedKtpName] = useState("");

  // State notifikasi toast di pojok kanan bawah
  const [toast, setToast] = useState(null);

  // Ref untuk input file KTP tersembunyi dan timer auto-tutup toast
  const ktpFileInputRef = useRef(null);
  const toastTimerRef = useRef(null);

  // Bersihkan timer toast saat komponen dibongkar agar tidak terjadi kebocoran memori
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // ==========================================================================
  // HANDLER INTERAKSI PENGGUNA
  // ==========================================================================

  // Menampilkan pesan toast sementara selama 3,2 detik
  function showToastMessage(title, description) {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ title, description });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3200);
  }

  // Menyimpan pembaruan data diri & kontak darurat ke MongoDB
  async function handleSaveProfil(updatedFields) {
    try {
      const res = await api.updateProfile({
        whatsapp_local: updatedFields.whatsappLocal,
        email: updatedFields.email,
        address_ktp: updatedFields.alamatKtp,
        emergency_relation: updatedFields.emergencyRelation,
        emergency_name: updatedFields.emergencyName,
        emergency_phone: updatedFields.emergencyPhone,
        emergency_contact: updatedFields.emergencyPhone,
      });
      setProfilData((prev) => ({
        ...prev,
        ...updatedFields,
      }));
      if (res.data) updateUserLocally(res.data);
      setIsEditModalOpen(false);
      showToastMessage(
        "Perubahan Berhasil Disimpan",
        `Data profil ${profilData.nama} telah disimpan ke database.`
      );
    } catch (err) {
      showToastMessage("Gagal Menyimpan Profil", err.message);
    }
  }

  // Mengunggah file KTP baru langsung ke backend Laravel
  async function handleKtpFileChange(event) {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) return;
    setUploadedKtpName(selectedFile.name);
    try {
      const fd = new FormData();
      fd.append("id_card", selectedFile);
      const res = await api.updateProfile(fd);
      if (res.data) {
        updateUserLocally(res.data);
        setProfilData((prev) => ({
          ...prev,
          idCardUrl: res.data.id_card_url,
          idCardStatus: res.data.id_card_status,
        }));
      }
      showToastMessage(
        "Dokumen KTP Berhasil Diunggah",
        `File "${selectedFile.name}" telah dikirim dan menunggu verifikasi admin.`
      );
    } catch (err) {
      showToastMessage("Gagal Mengunggah KTP", err.message);
    }
  }

  return (
    <div className="min-h-screen bg-surface font-jakarta text-on-surface antialiased flex flex-col justify-between">
      {/* Bilah Navigasi Utama (Sama dengan Halaman Beranda) */}
      <Navbar onNavigate={onNavigate} activePage="profil" />

      {/* Konten Utama Halaman Profil Penghuni */}
      <main className="w-full flex-1 pt-20 bg-surface">
        <div className="flex flex-col w-full">
          <div className="w-full max-w-7xl mx-auto px-margin md:px-margin-desktop py-space-xl">
            {/* ==============================================================
                HEADER HALAMAN & BREADCRUMB
                ============================================================== */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-space-md mb-space-xl">
              <div>
                <div className="flex items-center gap-space-xs text-on-surface-variant font-label-md text-label-md uppercase tracking-wider mb-space-xs">
                  <span>Portal Penghuni</span>
                  <Icon className="text-sm">chevron_right</Icon>
                  <span className="text-primary font-bold">Profil Saya</span>
                </div>
                <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">
                  Profil &amp; Dokumen Identitas Penghuni
                </h1>
                <p className="font-body-md text-body-md text-on-surface-variant mt-1">
                  Pusat verifikasi legalitas resmi, parameter kontrak sewa
                  aktif, dan manajemen akses unit kamar.
                </p>
              </div>
            </div>

            {/* Kontainer Utama 4 Seksi Profil */}
            <div className="flex flex-col gap-space-lg w-full max-w-5xl mx-auto">
              {/* ============================================================
                  SEKSI 1: RINGKASAN PROFIL PENGHUNI
                  ============================================================ */}
              <section className="bg-surface-container-lowest rounded-2xl p-space-lg shadow-sm relative overflow-hidden">
                <div className="absolute -top-16 -right-16 w-44 h-44 rounded-full bg-gradient-to-br from-primary-fixed/40 to-transparent blur-2xl pointer-events-none" />

                <div className="relative flex flex-col md:flex-row items-center md:items-start justify-between gap-space-lg">
                  {/* Profil Kiri: Avatar, Nama, Status & Lokasi Kamar */}
                  <div className="flex flex-col sm:flex-row items-center sm:items-start gap-space-md text-center sm:text-left">
                    <div className="relative shrink-0">
                      <img
                        className="w-24 h-24 md:w-28 md:h-28 rounded-full object-cover shadow-md shadow-primary/10"
                        alt="Foto profil penghuni Dimas Setiawan"
                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuDMSs9UN6yyzNXT9MAJSGcs3-yesMVk_tuUOFR3HFrc0LEZJcQMLssxIh01p1ow3UTMHYu2YvBcStS00zJx4Zrs4Eg61JJzXF_8p14E9oLD6cvq5Pua32MITwv1C5BVT5oCbeqRWh7KiHZLn_QxDwFusSPhPIpTRpjwJbCCpgNJc5pbVHyydnvJG7lduPCKrBAI5x8bn4n3kSBPP1Ljm1IBjCXOr6wEoWoeV4NZd7o"
                      />
                      <div
                        className="absolute bottom-0 right-0 p-1 bg-surface-container-lowest rounded-full shadow-sm"
                        title="Terverifikasi Resmi"
                      >
                        <span
                          className="material-symbols-outlined text-primary text-xl block"
                          style={{ fontVariationSettings: "'FILL' 1" }}
                        >
                          verified
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col items-center sm:items-start">
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1">
                        <h2 className="font-headline-sm text-headline-sm text-on-surface tracking-tight">
                          {profilData.nama}
                        </h2>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label-sm text-label-sm font-bold">
                          <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
                          Penghuni Aktif
                        </span>
                      </div>
                      <p className="font-body-sm text-body-sm text-on-surface-variant">
                        {profilData.email}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container-low text-on-surface font-label-sm text-label-sm">
                          <Icon className="text-sm text-primary">key</Icon>
                          {activeRoom ? `Kamar ${activeRoom.room_number}` : "Belum Ada Unit"}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container-low text-on-surface-variant font-label-sm text-label-sm">
                          <Icon className="text-sm">apartment</Icon>
                          {activeRoom ? `${activeRoom.floor} • ${activeRoom.type}` : "NgeKost-In"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Profil Kanan: Detail Cepat Tipe Kamar & ID Anggota */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-space-sm w-full md:w-auto">
                    <div className="bg-surface-container-low p-space-sm rounded-xl text-left">
                      <span className="text-on-surface-variant font-label-sm text-label-sm block">
                        Tipe Kamar
                      </span>
                      <span className="text-on-surface font-headline-sm text-headline-sm block mt-0.5">
                        Deluxe
                      </span>
                      <span className="text-on-surface-variant font-body-sm text-body-sm">
                        Balcony View
                      </span>
                    </div>
                    <div className="bg-surface-container-low p-space-sm rounded-xl text-left">
                      <span className="text-on-surface-variant font-label-sm text-label-sm block">
                        Mulai Menghuni
                      </span>
                      <span className="text-on-surface font-headline-sm text-headline-sm block mt-0.5">
                        15 Jul 2024
                      </span>
                      <span className="text-on-surface-variant font-body-sm text-body-sm">
                        Aktif Berjalan
                      </span>
                    </div>
                    <div className="bg-surface-container-low p-space-sm rounded-xl text-left col-span-2 sm:col-span-1">
                      <span className="text-on-surface-variant font-label-sm text-label-sm block">
                        ID Anggota Kost
                      </span>
                      <span className="text-primary font-headline-sm text-headline-sm font-mono block mt-0.5">
                        KST-2024-089
                      </span>
                      <span className="text-on-surface-variant font-body-sm text-body-sm">
                        Terdaftar Resmi
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              {/* ============================================================
                  SEKSI 2: INFORMASI KAMAR & MASA SEWA BERJALAN
                  ============================================================ */}
              <section className="bg-surface-container-lowest rounded-2xl p-space-lg shadow-sm relative overflow-hidden">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm mb-space-md">
                  <div>
                    <h3 className="font-headline-sm text-headline-sm text-on-surface mt-0.5">
                      Informasi Kamar &amp; Masa Sewa Berjalan
                    </h3>
                  </div>
                  <span className="self-start sm:self-auto px-3 py-1 rounded-full bg-surface-container text-on-surface-variant font-label-sm text-label-sm font-mono">
                    No. Kontrak: {activeLease?.contract_number || "Belum Aktif"}
                  </span>
                </div>

                {/* Banner Periode Kontrak & Progres Masa Tinggal */}
                <div className="bg-surface-container-low rounded-xl p-space-md sm:p-space-lg">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-space-md items-center">
                    <div>
                      <span className="text-on-surface-variant font-label-sm text-label-sm block">
                        Tanggal Mulai Sewa
                      </span>
                      <span className="text-on-surface font-headline-sm text-headline-sm block mt-1">
                        15 Juli 2024
                      </span>
                      <span className="text-on-surface-variant font-body-sm text-body-sm">
                        Pukul 12.00 WIB
                      </span>
                    </div>
                    <div className="text-left md:text-center">
                      <span className="text-on-surface-variant font-label-sm text-label-sm block">
                        Durasi Kontrak
                      </span>
                      <span className="text-primary font-headline-sm text-headline-sm block mt-1">
                        12 Bulan (1 Tahun)
                      </span>
                      <span className="text-on-surface-variant font-body-sm text-body-sm">
                        Siklus Tahunan
                      </span>
                    </div>
                    <div className="text-left md:text-right">
                      <span className="text-on-surface-variant font-label-sm text-label-sm block">
                        Batas Akhir Sewa
                      </span>
                      <span className="text-on-surface font-headline-sm text-headline-sm block mt-1">
                        15 Juli 2025
                      </span>
                      <span className="text-secondary font-label-sm text-label-sm font-bold bg-secondary-container/50 px-2 py-0.5 rounded-full inline-block mt-0.5">
                        Tersisa 48 Hari
                      </span>
                    </div>
                  </div>

                  {/* Bilah Progres Masa Tinggal */}
                  <div className="mt-space-lg pt-space-xs">
                    <div className="flex items-center justify-between text-body-sm font-label-sm mb-1.5">
                      <span className="text-on-surface-variant">
                        Progres Masa Tinggal
                      </span>
                      <span className="text-primary font-bold">
                        86.8% Terpenuhi (317 dari 365 Hari)
                      </span>
                    </div>
                    <div className="w-full h-3.5 bg-surface-container-highest rounded-full overflow-hidden p-0.5 shadow-inner">
                      <div
                        className="h-full bg-gradient-to-r from-primary to-secondary rounded-full transition-all duration-1000 ease-out"
                        style={{ width: "86.8%" }}
                      />
                    </div>
                    <div className="flex justify-between items-center text-xs text-on-surface-variant mt-2 font-mono">
                      <span>15 Jul 2024</span>
                      <span className="text-on-surface font-semibold">
                        Hari ini: Berjalan Normal
                      </span>
                      <span>15 Jul 2025</span>
                    </div>
                  </div>
                </div>

                {/* Tombol Ajukan Perpanjangan Sewa */}
                <div className="mt-space-lg flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-space-sm">
                  <button
                    type="button"
                    onClick={async () => {
                      if (!activeRoom) {
                        onNavigate?.("katalog");
                        return;
                      }
                      try {
                        await api.createTransaction({
                          room_id: activeRoom.id,
                          start_date: new Date().toISOString().slice(0, 10),
                          period_months: 1,
                          payment_method: "midtrans",
                          is_renewal: true,
                          description: `Perpanjangan Sewa ${activeRoom.room_number} (1 Bulan)`,
                        });
                        showToastMessage(
                          "Tagihan Perpanjangan Dibuat",
                          "Silakan lanjutkan pembayaran pada halaman Tagihan."
                        );
                        setTimeout(() => onNavigate?.("tagihan"), 900);
                      } catch (err) {
                        showToastMessage("Gagal Membuat Tagihan", err.message);
                      }
                    }}
                    className="px-space-lg py-3 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-lg text-label-lg flex items-center justify-center gap-2 transition-all shadow-md shadow-primary/20"
                  >
                    <Icon className="text-xl">update</Icon>
                    Ajukan Perpanjangan Sewa
                  </button>
                </div>
              </section>

              {/* ============================================================
                  SEKSI 3: DATA PRIBADI & KONTAK DARURAT
                  ============================================================ */}
              <section className="bg-surface-container-lowest rounded-2xl p-space-lg shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm mb-space-md">
                  <div>
                    <h3 className="font-headline-sm text-headline-sm text-on-surface mt-0.5">
                      Data Pribadi &amp; Kontak Darurat
                    </h3>
                  </div>

                  {/* Tombol untuk membuka pop-up Edit Data Penghuni */}
                  <button
                    type="button"
                    onClick={() => setIsEditModalOpen(true)}
                    className="self-start sm:self-auto px-space-md py-2 rounded-xl bg-surface-container-low hover:bg-surface-container text-primary font-label-md text-label-md flex items-center gap-1.5 transition-colors shrink-0"
                  >
                    <Icon className="text-base">edit</Icon>
                    Perbarui Data Diri
                  </button>
                </div>

                {/* Grid 2 Kolom: Identitas Penghuni & Kontak Darurat */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md">
                  {/* Kolom Kiri: NIK, WhatsApp, dan Email */}
                  <div className="space-y-space-sm">
                    <span className="text-xs font-bold text-on-surface-variant uppercase tracking-wider block">
                      Identitas Penghuni
                    </span>

                    {/* Kartu NIK dengan Toggle Masking */}
                    <div className="bg-surface-container-low p-space-sm rounded-xl">
                      <span className="text-on-surface-variant font-label-sm text-label-sm block">
                        Nomor Induk Kependudukan (NIK)
                      </span>
                      <div className="flex items-center justify-between mt-1">
                        <span className="font-label-lg text-label-lg text-on-surface font-mono tracking-widest">
                          {isNikRevealed
                            ? profilData.nikFull
                            : profilData.nikMasked}
                        </span>
                        <button
                          type="button"
                          aria-label="Tampilkan atau sembunyikan NIK"
                          onClick={() => setIsNikRevealed(!isNikRevealed)}
                          className="text-primary hover:text-on-surface p-1 rounded transition-colors text-xs flex items-center gap-1"
                        >
                          <Icon className="text-base">
                            {isNikRevealed ? "visibility" : "visibility_off"}
                          </Icon>
                        </button>
                      </div>
                    </div>

                    {/* Kartu Nomor WhatsApp */}
                    <div className="bg-surface-container-low p-space-sm rounded-xl">
                      <span className="text-on-surface-variant font-label-sm text-label-sm block">
                        No. WhatsApp / Telepon Seluler
                      </span>
                      <div className="flex items-center justify-between mt-1">
                        <span className="font-label-lg text-label-lg text-on-surface font-mono">
                          +62 {profilData.whatsappLocal}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-secondary-container/50 text-on-secondary-container text-xs font-semibold">
                          Tersambung
                        </span>
                      </div>
                    </div>

                    {/* Kartu Alamat Email */}
                    <div className="bg-surface-container-low p-space-sm rounded-xl">
                      <span className="text-on-surface-variant font-label-sm text-label-sm block">
                        Alamat Email
                      </span>
                      <span className="font-label-lg text-label-lg text-on-surface block mt-1">
                        {profilData.email}
                      </span>
                    </div>
                  </div>

                  {/* Kolom Kanan: Kontak Darurat & Alamat Asal KTP */}
                  <div className="space-y-space-sm">
                    <span className="text-xs font-bold text-on-surface-variant uppercase tracking-wider block">
                      Informasi Darurat &amp; Domisili
                    </span>

                    {/* Kartu Kontak Darurat */}
                    <div className="bg-surface-container-low p-space-sm rounded-xl">
                      <span className="text-on-surface-variant font-label-sm text-label-sm block">
                        Kontak Darurat
                      </span>
                      <div className="mt-1 flex items-center justify-between flex-wrap gap-1">
                        <span className="font-label-lg text-label-lg text-on-surface font-semibold">
                          {profilData.emergencyName}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-surface-container text-on-surface-variant text-xs font-medium">
                          {profilData.emergencyRelation}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-1.5 text-primary font-mono text-sm font-semibold">
                        <Icon className="text-base">call</Icon>
                        {profilData.emergencyPhone}
                      </div>
                    </div>

                    {/* Kartu Alamat Asal KTP */}
                    <div className="bg-surface-container-low p-space-sm rounded-xl">
                      <span className="text-on-surface-variant font-label-sm text-label-sm block">
                        Alamat Asal KTP
                      </span>
                      <span className="font-body-md text-body-md text-on-surface block mt-1">
                        {profilData.alamatKtp}
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              {/* ============================================================
                  SEKSI 4: DOKUMEN LEGALITAS & VERIFIKASI IDENTITAS
                  ============================================================ */}
              <section className="bg-surface-container-lowest rounded-2xl p-space-lg shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm mb-space-md">
                  <div>
                    <h3 className="font-headline-sm text-headline-sm text-on-surface mt-0.5">
                      Dokumen Legalitas &amp; Identitas
                    </h3>
                    <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                      Status validasi dokumen resmi penghuni yang tersimpan di
                      sistem.
                    </p>
                  </div>
                </div>

                {/* Kartu Status KTP Elektronik & Tombol Unggah Ulang */}
                <div className="bg-surface-container-low rounded-xl p-space-md flex flex-col sm:flex-row sm:items-center justify-between gap-space-md">
                  <div className="flex items-center gap-space-md">
                    <div className="w-10 h-10 rounded-xl bg-surface-container-lowest text-primary flex items-center justify-center shrink-0 shadow-sm">
                      <Icon className="text-2xl">badge</Icon>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-label-lg text-label-lg text-on-surface font-semibold">
                          KTP Elektronik Terverifikasi
                        </h4>
                      </div>
                      <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                        {uploadedKtpName
                          ? `File baru dipilih: ${uploadedKtpName} (Menunggu verifikasi admin)`
                          : "Telah divalidasi oleh Dukcapil & Manajemen KostHub pada 14 Juli 2024"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-space-sm flex-wrap self-start sm:self-auto">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container font-label-sm text-label-sm font-bold">
                      <span
                        className="material-symbols-outlined text-base"
                        style={{ fontVariationSettings: "'FILL' 1" }}
                      >
                        verified
                      </span>
                      Terverifikasi
                    </span>

                    <button
                      type="button"
                      onClick={() => ktpFileInputRef.current?.click()}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-sm text-label-sm shadow-sm transition-all cursor-pointer"
                    >
                      <Icon className="text-base">upload_file</Icon>
                      Unggah KTP Baru
                    </button>

                    <input
                      ref={ktpFileInputRef}
                      type="file"
                      accept="image/*,.pdf"
                      onChange={handleKtpFileChange}
                      className="hidden"
                    />
                  </div>
                </div>
              </section>
            </div>
          </div>
        </div>
      </main>

      {/* Footer Utama (Sama dengan Halaman Beranda) */}
      <Footer onNavigate={onNavigate} />

      {/* ====================================================================
          POP-UP MODAL EDIT DATA PENGHUNI
          ==================================================================== */}
      {isEditModalOpen && (
        <ModalEditPenghuni
          initialData={profilData}
          onClose={() => setIsEditModalOpen(false)}
          onSave={handleSaveProfil}
        />
      )}

      {/* ====================================================================
          NOTIFIKASI TOAST SIMULASI PENYIMPANAN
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
