import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { api, openMidtransSnap } from "../services/api";
import Footer from "../components/Footer";
import Icon from "../components/Icon";
import ModalEditPenghuni from "../components/ModalEditPenghuni";
import Navbar from "../components/Navbar";

// Helper format tanggal ke format lokal Indonesia (id-ID)
function formatDateID(isoString, options) {
  if (!isoString) return "-";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("id-ID", options);
}

// Helper mengambil inisial maksimal 2 huruf dari nama penghuni
function getInitials(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "P";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

// Memetakan objek user dari respons API ke struktur state profil di UI
function mapUserToProfil(u) {
  return {
    nama: u?.name || "",
    nikFull: u?.nik || "",
    nikMasked: u?.nik_masked || "",
    whatsappLocal: u?.whatsapp_local || "",
    email: u?.email || "",
    alamatKtp: u?.address_ktp || "",
    emergencyRelation: u?.emergency_relation || "Ibu Kandung",
    emergencyName: u?.emergency_name || "",
    emergencyPhone: u?.emergency_phone || u?.emergency_contact || "",
    memberCode: u?.member_code || "",
    idCardUrl: u?.id_card_url || null,
    idCardStatus: u?.id_card_status || "Pending Review",
    avatarUrl: u?.avatar_url || null,
  };
}

/**
 * HalamanProfilPenghuni
 * Halaman Portal Penghuni yang menampilkan seluruh data secara dinamis dari MongoDB
 * tanpa data statis/template.
 */
export default function HalamanProfilPenghuni({ onNavigate }) {
  const { user: authUser, updateUserLocally } = useAuth();
  const [profilData, setProfilData] = useState(() => mapUserToProfil(authUser));
  const [activeRoom, setActiveRoom] = useState(null);
  const [activeLease, setActiveLease] = useState(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);

  const [isNikRevealed, setIsNikRevealed] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isRenewing, setIsRenewing] = useState(false);
  const [uploadedKtpName, setUploadedKtpName] = useState("");
  const [toast, setToast] = useState(null);

  const ktpFileInputRef = useRef(null);
  const toastTimerRef = useRef(null);

  async function refreshProfile() {
    try {
      const res = await api.getProfile();
      if (!res.data?.user) return;
      setProfilData(mapUserToProfil(res.data.user));
      setActiveRoom(res.data.room || null);
      setActiveLease(res.data.active_lease || null);
      updateUserLocally(res.data.user);
    } catch {
      // Ignore silent refresh error
    }
  }

  useEffect(() => {
    let mounted = true;
    setIsLoadingProfile(true);
    api
      .getProfile()
      .then((res) => {
        if (!mounted || !res.data?.user) return;
        setProfilData(mapUserToProfil(res.data.user));
        setActiveRoom(res.data.room || null);
        setActiveLease(res.data.active_lease || null);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setIsLoadingProfile(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Hitung durasi & progres masa sewa secara dinamis dari database
  const leaseStats = useMemo(() => {
    if (!activeRoom || !activeLease?.start_date || !activeLease?.end_date) {
      return null;
    }
    const start = new Date(activeLease.start_date);
    const end = new Date(activeLease.end_date);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return null;
    }
    const now = new Date();
    const msPerDay = 1000 * 60 * 60 * 24;
    const totalDays = Math.max(1, Math.round((end - start) / msPerDay));
    const elapsedDays = Math.min(
      totalDays,
      Math.max(0, Math.round((now - start) / msPerDay))
    );
    const remainingDays = Math.max(0, Math.ceil((end - now) / msPerDay));
    const progressPercent = Math.min(
      100,
      Math.max(0, Number(((elapsedDays / totalDays) * 100).toFixed(1)))
    );
    const durationMonths = Math.max(1, Math.round(totalDays / 30));

    return {
      startLong: formatDateID(activeLease.start_date, {
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
      startShort: formatDateID(activeLease.start_date, {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
      endLong: formatDateID(activeLease.end_date, {
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
      endShort: formatDateID(activeLease.end_date, {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
      totalDays,
      elapsedDays,
      remainingDays,
      progressPercent,
      durationMonths,
    };
  }, [activeRoom, activeLease]);

  const isKtpVerified = profilData.idCardStatus === "Verified";
  const hasKtpUploaded = Boolean(profilData.idCardUrl || uploadedKtpName);

  function showToastMessage(title, description) {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ title, description });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3200);
  }

  async function handleSaveProfil(updatedFields) {
    try {
      const res = await api.updateProfile({
        nik: updatedFields.nik,
        whatsapp_local: updatedFields.whatsappLocal,
        email: updatedFields.email,
        address_ktp: updatedFields.alamatKtp,
        emergency_relation: updatedFields.emergencyRelation,
        emergency_name: updatedFields.emergencyName,
        emergency_phone: updatedFields.emergencyPhone,
        emergency_contact: updatedFields.emergencyPhone,
      });
      if (res.data) {
        setProfilData(mapUserToProfil(res.data));
        updateUserLocally(res.data);
      } else {
        setProfilData((prev) => ({
          ...prev,
          ...updatedFields,
        }));
      }
      setIsEditModalOpen(false);
      showToastMessage(
        "Perubahan Berhasil Disimpan",
        `Data profil ${profilData.nama || "Anda"} telah diperbarui.`
      );
    } catch (err) {
      showToastMessage("Gagal Menyimpan Profil", err.message);
    }
  }

  async function handleKtpFileChange(event) {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) return;

    const allowedExt = ["jpg", "jpeg", "png", "pdf"];
    const ext = selectedFile.name.split(".").pop()?.toLowerCase() || "";
    if (!allowedExt.includes(ext)) {
      showToastMessage(
        "Format Tidak Didukung",
        "Gunakan file JPG, JPEG, PNG, atau PDF."
      );
      event.target.value = "";
      return;
    }
    if (selectedFile.size > 5 * 1024 * 1024) {
      showToastMessage("Ukuran Terlalu Besar", "Ukuran file maksimal 5MB.");
      event.target.value = "";
      return;
    }

    setUploadedKtpName(selectedFile.name);
    try {
      const fd = new FormData();
      fd.append("id_card", selectedFile);
      const res = await api.updateProfile(fd);
      if (res.data) {
        updateUserLocally(res.data);
        setProfilData(mapUserToProfil(res.data));
      }
      showToastMessage(
        "Dokumen KTP Berhasil Diunggah",
        `File "${selectedFile.name}" telah dikirim dan menunggu verifikasi admin.`
      );
    } catch (err) {
      setUploadedKtpName("");
      showToastMessage("Gagal Mengunggah KTP", err.message);
    }
  }

  return (
    <div className="min-h-screen bg-surface font-jakarta text-on-surface antialiased flex flex-col justify-between">
      <Navbar onNavigate={onNavigate} activePage="profil" />

      <main className="w-full flex-1 pt-20 bg-surface">
        <div className="flex flex-col w-full">
          <div className="w-full max-w-7xl mx-auto px-margin md:px-margin-desktop py-space-xl">
            {/* HEADER HALAMAN & BREADCRUMB */}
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

            {isLoadingProfile ? (
              <div className="flex items-center justify-center py-20 text-primary">
                <Icon className="text-4xl animate-spin mr-2">progress_activity</Icon>
                <span className="font-label-lg text-label-lg">
                  Memuat data profil...
                </span>
              </div>
            ) : (
              <div className="flex flex-col gap-space-lg w-full max-w-5xl mx-auto">
                {/* ============================================================
                    SEKSI 1: RINGKASAN PROFIL PENGHUNI
                    ============================================================ */}
                <section className="bg-surface-container-lowest rounded-2xl p-space-lg shadow-sm relative overflow-hidden">
                  <div className="absolute -top-16 -right-16 w-44 h-44 rounded-full bg-gradient-to-br from-primary-fixed/40 to-transparent blur-2xl pointer-events-none" />

                  <div className="relative flex flex-col md:flex-row items-center md:items-start justify-between gap-space-lg">
                    {/* Profil Kiri */}
                    <div className="flex flex-col sm:flex-row items-center sm:items-start gap-space-md text-center sm:text-left">
                      <div className="relative shrink-0">
                        {profilData.avatarUrl ? (
                          <img
                            className="w-24 h-24 md:w-28 md:h-28 rounded-full object-cover shadow-md shadow-primary/10"
                            alt={`Foto profil ${profilData.nama}`}
                            src={profilData.avatarUrl}
                          />
                        ) : (
                          <div className="w-24 h-24 md:w-28 md:h-28 rounded-full bg-primary/10 text-primary flex items-center justify-center font-headline-lg text-3xl font-bold shadow-md shadow-primary/10">
                            {getInitials(profilData.nama)}
                          </div>
                        )}
                        {isKtpVerified && (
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
                        )}
                      </div>

                      <div className="flex flex-col items-center sm:items-start">
                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1">
                          <h2 className="font-headline-sm text-headline-sm text-on-surface tracking-tight">
                            {profilData.nama || "Pengguna"}
                          </h2>
                          {activeRoom ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label-sm text-label-sm font-bold">
                              <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
                              Penghuni Aktif
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-label-sm text-label-sm font-bold">
                              <span className="w-1.5 h-1.5 rounded-full bg-outline" />
                              Belum Menyewa
                            </span>
                          )}
                        </div>
                        <p className="font-body-sm text-body-sm text-on-surface-variant">
                          {profilData.email || "-"}
                        </p>
                        <div className="mt-3 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container-low text-on-surface font-label-sm text-label-sm">
                            <Icon className="text-sm text-primary">key</Icon>
                            {activeRoom
                              ? `Kamar ${activeRoom.room_number}`
                              : "Belum Ada Unit"}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container-low text-on-surface-variant font-label-sm text-label-sm">
                            <Icon className="text-sm">apartment</Icon>
                            {activeRoom
                              ? `${activeRoom.floor} • ${activeRoom.type}`
                              : "NgeKost-In"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Profil Kanan: Ringkasan Dinamis */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-space-sm w-full md:w-auto">
                      <div className="bg-surface-container-low p-space-sm rounded-xl text-left">
                        <span className="text-on-surface-variant font-label-sm text-label-sm block">
                          Tipe Kamar
                        </span>
                        <span className="text-on-surface font-headline-sm text-headline-sm block mt-0.5">
                          {activeRoom ? activeRoom.type : "Belum Ada"}
                        </span>
                        <span className="text-on-surface-variant font-body-sm text-body-sm">
                          {activeRoom
                            ? activeRoom.category || activeRoom.floor
                            : "Silakan pilih kamar"}
                        </span>
                      </div>
                      <div className="bg-surface-container-low p-space-sm rounded-xl text-left">
                        <span className="text-on-surface-variant font-label-sm text-label-sm block">
                          Mulai Menghuni
                        </span>
                        <span className="text-on-surface font-headline-sm text-headline-sm block mt-0.5">
                          {leaseStats ? leaseStats.startShort : "Belum Ada"}
                        </span>
                        <span className="text-on-surface-variant font-body-sm text-body-sm">
                          {leaseStats ? "Aktif Berjalan" : "Belum menyewa"}
                        </span>
                      </div>
                      <div className="bg-surface-container-low p-space-sm rounded-xl text-left col-span-2 sm:col-span-1">
                        <span className="text-on-surface-variant font-label-sm text-label-sm block">
                          ID Anggota Kost
                        </span>
                        <span className="text-primary font-headline-sm text-headline-sm font-mono block mt-0.5">
                          {profilData.memberCode || "-"}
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

                  {activeRoom && leaseStats ? (
                    <>
                      <div className="bg-surface-container-low rounded-xl p-space-md sm:p-space-lg">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-space-md items-center">
                          <div>
                            <span className="text-on-surface-variant font-label-sm text-label-sm block">
                              Tanggal Mulai Sewa
                            </span>
                            <span className="text-on-surface font-headline-sm text-headline-sm block mt-1">
                              {leaseStats.startLong}
                            </span>
                            <span className="text-on-surface-variant font-body-sm text-body-sm">
                              Unit {activeRoom.room_number}
                            </span>
                          </div>
                          <div className="text-left md:text-center">
                            <span className="text-on-surface-variant font-label-sm text-label-sm block">
                              Durasi Kontrak
                            </span>
                            <span className="text-primary font-headline-sm text-headline-sm block mt-1">
                              {leaseStats.durationMonths} Bulan
                            </span>
                            <span className="text-on-surface-variant font-body-sm text-body-sm">
                              {leaseStats.totalDays} Hari
                            </span>
                          </div>
                          <div className="text-left md:text-right">
                            <span className="text-on-surface-variant font-label-sm text-label-sm block">
                              Batas Akhir Sewa
                            </span>
                            <span className="text-on-surface font-headline-sm text-headline-sm block mt-1">
                              {leaseStats.endLong}
                            </span>
                            <span className="text-secondary font-label-sm text-label-sm font-bold bg-secondary-container/50 px-2 py-0.5 rounded-full inline-block mt-0.5">
                              Tersisa {leaseStats.remainingDays} Hari
                            </span>
                          </div>
                        </div>

                        <div className="mt-space-lg pt-space-xs">
                          <div className="flex items-center justify-between text-body-sm font-label-sm mb-1.5">
                            <span className="text-on-surface-variant">
                              Progres Masa Tinggal
                            </span>
                            <span className="text-primary font-bold">
                              {leaseStats.progressPercent}% Terpenuhi (
                              {leaseStats.elapsedDays} dari {leaseStats.totalDays}{" "}
                              Hari)
                            </span>
                          </div>
                          <div className="w-full h-3.5 bg-surface-container-highest rounded-full overflow-hidden p-0.5 shadow-inner">
                            <div
                              className="h-full bg-gradient-to-r from-primary to-secondary rounded-full transition-all duration-1000 ease-out"
                              style={{ width: `${leaseStats.progressPercent}%` }}
                            />
                          </div>
                          <div className="flex justify-between items-center text-xs text-on-surface-variant mt-2 font-mono">
                            <span>{leaseStats.startShort}</span>
                            <span className="text-on-surface font-semibold">
                              Hari ini: Berjalan Normal
                            </span>
                            <span>{leaseStats.endShort}</span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-space-lg flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-space-sm">
                        <button
                          type="button"
                          disabled={isRenewing}
                          onClick={async () => {
                            if (isRenewing) return;
                            setIsRenewing(true);
                            try {
                              const baseStartDate =
                                activeLease?.end_date &&
                                new Date(activeLease.end_date) > new Date()
                                  ? activeLease.end_date.slice(0, 10)
                                  : new Date().toISOString().slice(0, 10);

                              const res = await api.createTransaction({
                                room_id: activeRoom.id,
                                start_date: baseStartDate,
                                period_months: 1,
                                payment_method: "midtrans",
                                is_renewal: true,
                                description: `Perpanjangan Sewa ${activeRoom.room_number} (1 Bulan)`,
                              });

                              const snapToken = res.data?.snap_token;
                              const txId = res.data?.transaction?.id;
                              const orderId = res.data?.transaction?.order_id;
                              const redirectUrl = res.data?.redirect_url;

                              if (!snapToken) {
                                if (redirectUrl) {
                                  window.open(
                                    redirectUrl,
                                    "_blank",
                                    "noopener,noreferrer"
                                  );
                                } else if (txId) {
                                  await api.cancelTransaction(txId).catch(() => {});
                                }
                                showToastMessage(
                                  "Gagal Membuka Midtrans",
                                  res.data?.snap_error ||
                                    "Transaksi perpanjangan tidak disimpan."
                                );
                                return;
                              }

                              let settledOrPending = false;
                              await openMidtransSnap(snapToken, {
                                onSuccess: async () => {
                                  settledOrPending = true;
                                  if (orderId) {
                                    await api
                                      .checkMidtransStatus(orderId)
                                      .catch(() => {});
                                  }
                                  await refreshProfile();
                                  showToastMessage(
                                    "Perpanjangan Sewa Berhasil!",
                                    "Masa sewa Anda telah otomatis diperpanjang."
                                  );
                                },
                                onPending: async () => {
                                  settledOrPending = true;
                                  if (orderId) {
                                    await api
                                      .checkMidtransStatus(orderId)
                                      .catch(() => {});
                                  }
                                  showToastMessage(
                                    "Menunggu Pembayaran",
                                    "Selesaikan pembayaran Anda melalui instruksi Midtrans atau menu Tagihan."
                                  );
                                },
                                onError: async () => {
                                  settledOrPending = true;
                                  if (txId) {
                                    await api.cancelTransaction(txId).catch(() => {});
                                  }
                                  showToastMessage(
                                    "Pembayaran Gagal",
                                    "Transaksi gagal tidak disimpan ke database."
                                  );
                                },
                                onClose: async () => {
                                  if (settledOrPending) return;
                                  if (orderId) {
                                    const check = await api
                                      .checkMidtransStatus(orderId)
                                      .catch(() => null);
                                    if (!check?.synced || check?.deleted) {
                                      if (txId && !check?.deleted) {
                                        await api
                                          .cancelTransaction(txId)
                                          .catch(() => {});
                                      }
                                      showToastMessage(
                                        "Pembayaran Dibatalkan",
                                        "Transaksi tidak disimpan karena belum dibayar."
                                      );
                                      return;
                                    }
                                  }
                                  await refreshProfile();
                                },
                              });
                            } catch (err) {
                              showToastMessage(
                                "Gagal Memproses Perpanjangan",
                                err.message
                              );
                            } finally {
                              setIsRenewing(false);
                            }
                          }}
                          className="px-space-lg py-3 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-lg text-label-lg flex items-center justify-center gap-2 transition-all shadow-md shadow-primary/20 disabled:opacity-70"
                        >
                          <Icon
                            className={`text-xl ${isRenewing ? "animate-spin" : ""}`}
                          >
                            {isRenewing ? "progress_activity" : "update"}
                          </Icon>
                          {isRenewing
                            ? "Menghubungkan ke Midtrans..."
                            : "Ajukan Perpanjangan Sewa"}
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="bg-surface-container-low rounded-xl p-space-lg text-center flex flex-col items-center gap-3">
                      <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                        <Icon className="text-3xl">bed</Icon>
                      </div>
                      <div className="max-w-md space-y-1">
                        <h4 className="font-headline-sm text-headline-sm text-on-surface">
                          Belum Ada Kamar yang Disewa
                        </h4>
                        <p className="font-body-sm text-body-sm text-on-surface-variant">
                          Anda belum memiliki kontrak sewa aktif. Jelajahi
                          katalog kamar NgeKost-In untuk memesan unit pilihan
                          Anda.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate?.("katalog")}
                        className="mt-1 px-space-lg py-2.5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-md text-label-md flex items-center gap-2 transition-all shadow-sm"
                      >
                        <Icon className="text-lg">search</Icon>
                        Cari &amp; Pesan Kamar
                      </button>
                    </div>
                  )}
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

                    <button
                      type="button"
                      onClick={() => setIsEditModalOpen(true)}
                      className="self-start sm:self-auto px-space-md py-2 rounded-xl bg-surface-container-low hover:bg-surface-container text-primary font-label-md text-label-md flex items-center gap-1.5 transition-colors shrink-0"
                    >
                      <Icon className="text-base">edit</Icon>
                      Perbarui Data Diri
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md">
                    {/* Kolom Kiri */}
                    <div className="space-y-space-sm">
                      <span className="text-xs font-bold text-on-surface-variant uppercase tracking-wider block">
                        Identitas Penghuni
                      </span>

                      <div className="bg-surface-container-low p-space-sm rounded-xl">
                        <span className="text-on-surface-variant font-label-sm text-label-sm block">
                          Nomor Induk Kependudukan (NIK)
                        </span>
                        <div className="flex items-center justify-between mt-1">
                          {profilData.nikFull ? (
                            <>
                              <span className="font-label-lg text-label-lg text-on-surface font-mono tracking-widest">
                                {isNikRevealed
                                  ? profilData.nikFull
                                  : profilData.nikMasked || profilData.nikFull}
                              </span>
                              <button
                                type="button"
                                aria-label="Tampilkan atau sembunyikan NIK"
                                onClick={() => setIsNikRevealed(!isNikRevealed)}
                                className="text-primary hover:text-on-surface p-1 rounded transition-colors text-xs flex items-center gap-1"
                              >
                                <Icon className="text-base">
                                  {isNikRevealed
                                    ? "visibility"
                                    : "visibility_off"}
                                </Icon>
                              </button>
                            </>
                          ) : (
                            <span className="font-body-sm text-body-sm text-on-surface-variant italic">
                              Belum diisi
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="bg-surface-container-low p-space-sm rounded-xl">
                        <span className="text-on-surface-variant font-label-sm text-label-sm block">
                          No. WhatsApp / Telepon Seluler
                        </span>
                        <div className="flex items-center justify-between mt-1">
                          {profilData.whatsappLocal ? (
                            <>
                              <span className="font-label-lg text-label-lg text-on-surface font-mono">
                                +62 {profilData.whatsappLocal}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-secondary-container/50 text-on-secondary-container text-xs font-semibold">
                                Tersambung
                              </span>
                            </>
                          ) : (
                            <span className="font-body-sm text-body-sm text-on-surface-variant italic">
                              Belum diisi
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="bg-surface-container-low p-space-sm rounded-xl">
                        <span className="text-on-surface-variant font-label-sm text-label-sm block">
                          Alamat Email
                        </span>
                        <span className="font-label-lg text-label-lg text-on-surface block mt-1">
                          {profilData.email || "-"}
                        </span>
                      </div>
                    </div>

                    {/* Kolom Kanan */}
                    <div className="space-y-space-sm">
                      <span className="text-xs font-bold text-on-surface-variant uppercase tracking-wider block">
                        Informasi Darurat &amp; Domisili
                      </span>

                      <div className="bg-surface-container-low p-space-sm rounded-xl">
                        <span className="text-on-surface-variant font-label-sm text-label-sm block">
                          Kontak Darurat
                        </span>
                        {profilData.emergencyName || profilData.emergencyPhone ? (
                          <>
                            <div className="mt-1 flex items-center justify-between flex-wrap gap-1">
                              <span className="font-label-lg text-label-lg text-on-surface font-semibold">
                                {profilData.emergencyName || "Belum diisi"}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-surface-container text-on-surface-variant text-xs font-medium">
                                {profilData.emergencyRelation || "Keluarga"}
                              </span>
                            </div>
                            <div className="mt-1.5 flex items-center gap-1.5 text-primary font-mono text-sm font-semibold">
                              <Icon className="text-base">call</Icon>
                              {profilData.emergencyPhone || "-"}
                            </div>
                          </>
                        ) : (
                          <span className="font-body-sm text-body-sm text-on-surface-variant italic block mt-1">
                            Belum diisi
                          </span>
                        )}
                      </div>

                      <div className="bg-surface-container-low p-space-sm rounded-xl">
                        <span className="text-on-surface-variant font-label-sm text-label-sm block">
                          Alamat Asal KTP
                        </span>
                        {profilData.alamatKtp ? (
                          <span className="font-body-md text-body-md text-on-surface block mt-1">
                            {profilData.alamatKtp}
                          </span>
                        ) : (
                          <span className="font-body-sm text-body-sm text-on-surface-variant italic block mt-1">
                            Belum diisi
                          </span>
                        )}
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

                  <div className="bg-surface-container-low rounded-xl p-space-md flex flex-col sm:flex-row sm:items-center justify-between gap-space-md">
                    <div className="flex items-center gap-space-md">
                      <div className="w-10 h-10 rounded-xl bg-surface-container-lowest text-primary flex items-center justify-center shrink-0 shadow-sm">
                        <Icon className="text-2xl">badge</Icon>
                      </div>
                      <div>
                        <h4 className="font-label-lg text-label-lg text-on-surface font-semibold">
                          {isKtpVerified
                            ? "KTP Elektronik Terverifikasi"
                            : hasKtpUploaded
                              ? "KTP Elektronik Menunggu Verifikasi"
                              : "KTP Elektronik Belum Diunggah"}
                        </h4>
                        <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                          {uploadedKtpName
                            ? `File baru dipilih: ${uploadedKtpName} (Menunggu verifikasi admin)`
                            : isKtpVerified
                              ? "Dokumen KTP Anda telah diverifikasi oleh admin NgeKost-In."
                              : hasKtpUploaded
                                ? "Dokumen KTP sudah tersimpan dan sedang menunggu peninjauan admin."
                                : "Silakan unggah foto KTP (JPG, PNG, atau PDF maks. 5MB) untuk verifikasi."}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-space-sm flex-wrap self-start sm:self-auto">
                      {isKtpVerified ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container font-label-sm text-label-sm font-bold">
                          <span
                            className="material-symbols-outlined text-base"
                            style={{ fontVariationSettings: "'FILL' 1" }}
                          >
                            verified
                          </span>
                          Terverifikasi
                        </span>
                      ) : hasKtpUploaded ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-800 font-label-sm text-label-sm font-bold">
                          <Icon className="text-base">schedule</Icon>
                          Menunggu Verifikasi
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-highest text-on-surface-variant font-label-sm text-label-sm font-bold">
                          Belum Diunggah
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => ktpFileInputRef.current?.click()}
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-label-sm text-label-sm shadow-sm transition-all cursor-pointer"
                      >
                        <Icon className="text-base">upload_file</Icon>
                        {hasKtpUploaded ? "Unggah KTP Baru" : "Unggah KTP"}
                      </button>

                      <input
                        ref={ktpFileInputRef}
                        type="file"
                        accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                        onChange={handleKtpFileChange}
                        className="hidden"
                      />
                    </div>
                  </div>
                </section>
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer onNavigate={onNavigate} />

      {isEditModalOpen && (
        <ModalEditPenghuni
          initialData={profilData}
          onClose={() => setIsEditModalOpen(false)}
          onSave={handleSaveProfil}
        />
      )}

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
