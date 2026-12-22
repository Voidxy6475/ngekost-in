import { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import Icon from "../components/Icon";

/**
 * HalamanLoginRegister
 * Halaman autentikasi terpadu (Masuk & Daftar Akun) untuk Calon/Penghuni Kost
 * maupun Pemilik/Pengelola Kost, disesuaikan penuh dengan React dan Tailwind CSS.
 *
 * Props:
 * - mode: "login" | "register" (mode tampilan aktif)
 * - initialRole: "tenant" | "owner" (peran awal yang dipilih)
 * - onChangeMode: fungsi untuk mengganti tab antara "login" dan "register"
 * - onAuthSuccess: fungsi callback setelah autentikasi sisi Penghuni berhasil
 * - onBack: fungsi untuk kembali ke halaman beranda
 */
export default function HalamanLoginRegister({
  mode = "login",
  initialRole = "tenant",
  onChangeMode,
  onAuthSuccess,
  onBack,
}) {
  // ==========================================================================
  // STATE KOMPONEN AUTENTIKASI
  // ==========================================================================

  // State peran pengguna: "tenant" (Penghuni) atau "owner" (Pemilik Kost)
  const [role, setRole] = useState(initialRole);

  // State visibilitas kata sandi pada form Login & Register
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegPassword, setShowRegPassword] = useState(false);

  // State input form Login
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);

  // State input form Register
  const [regName, setRegName] = useState("");
  const [regWa, setRegWa] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");
  const [regTerms, setRegTerms] = useState(false);

  // State nama file KTP yang dipilih (khusus pendaftaran penghuni)
  const [ktpFileName, setKtpFileName] = useState("");
  const [ktpFile, setKtpFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const ktpInputRef = useRef(null);
  const redirectTimerRef = useRef(null);
  const { login, register } = useAuth();

  // State notifikasi feedback interaktif setelah aksi pengguna
  const [feedback, setFeedback] = useState(null);

  // Bersihkan timer redirect saat komponen dibongkar
  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  // ==========================================================================
  // HANDLER INTERAKSI FORM & KONTROL
  // ==========================================================================

  // Berpindah tab Login / Register sekaligus membersihkan pesan feedback lama
  function handleSwitchAuthMode(nextMode) {
    setFeedback(null);
    if (onChangeMode) {
      onChangeMode(nextMode);
    }
  }

  // Berpindah peran Penghuni / Pemilik Kost
  function handleSwitchRole(nextRole) {
    setRole(nextRole);
    setFeedback(null);
  }

  // Menangani pemilihan file foto KTP dari input file tersembunyi + validasi langsung
  function handleKtpChange(event) {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) return;

    const allowedExt = ["jpg", "jpeg", "png", "pdf"];
    const ext = selectedFile.name.split(".").pop()?.toLowerCase() || "";
    const maxBytes = 5 * 1024 * 1024; // 5MB

    if (!allowedExt.includes(ext)) {
      setFeedback({
        type: "error",
        message: "Format file KTP tidak didukung. Gunakan JPG, JPEG, PNG, atau PDF.",
      });
      event.target.value = "";
      return;
    }

    if (selectedFile.size > maxBytes) {
      setFeedback({
        type: "error",
        message: "Ukuran file KTP terlalu besar. Maksimal 5MB.",
      });
      event.target.value = "";
      return;
    }

    setFeedback(null);
    setKtpFileName(selectedFile.name);
    setKtpFile(selectedFile);
  }

  // Menangani pengiriman form Login ke API JWT MongoDB
  async function handleLoginSubmit(event) {
    event.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      const user = await login({
        email: loginIdentifier.trim(),
        password: loginPassword,
        role: role === "owner" ? "owner" : "tenant",
      });
      const resolvedRole = user.role === "admin" ? "owner" : "tenant";
      setFeedback({
        type: "success",
        message: `Selamat datang, ${user.name}! Mengalihkan ke dashboard...`,
      });
      if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
      redirectTimerRef.current = setTimeout(() => {
        onAuthSuccess?.(resolvedRole);
      }, 400);
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.message || "Gagal masuk. Periksa kembali email dan kata sandi Anda.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  // Menangani pengiriman form Register ke API JWT MongoDB (+ upload KTP opsional)
  async function handleRegisterSubmit(event) {
    event.preventDefault();
    setFeedback(null);

    if (regPassword.length < 8) {
      setFeedback({
        type: "error",
        message: "Kata sandi baru minimal harus terdiri dari 8 karakter.",
      });
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setFeedback({
        type: "error",
        message: "Konfirmasi kata sandi tidak cocok. Silakan periksa kembali.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("name", regName.trim());
      formData.append("phone", regWa.trim());
      formData.append("email", regEmail.trim());
      formData.append("password", regPassword);
      formData.append("role", "tenant");
      if (ktpFile) {
        formData.append("id_card", ktpFile);
      }

      const user = await register(formData);
      setFeedback({
        type: "success",
        message: `Pendaftaran akun "${user.name}" berhasil! Mengalihkan ke Portal Penghuni...`,
      });
      if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
      redirectTimerRef.current = setTimeout(() => {
        onAuthSuccess?.(user.role === "admin" ? "owner" : "tenant");
      }, 500);
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.message || "Gagal mendaftarkan akun. Silakan coba lagi.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  // Label tombol utama menyesuaikan peran aktif
  const loginCtaLabel =
    role === "tenant"
      ? "Masuk sebagai Calon / Penghuni Kost"
      : "Masuk ke Dashboard Pemilik Kost";

  const registerCtaLabel =
    role === "tenant"
      ? "Daftar Akun Penghuni Baru"
      : "Daftar Akun Pengelola / Pemilik Kost";

  // ==========================================================================
  // TAMPILAN ANTARMUKA HALAMAN LOGIN & REGISTER
  // ==========================================================================
  return (
    <div className="bg-surface font-body-md text-on-surface antialiased min-h-screen flex flex-col justify-between">
      {/* Bilah Atas: Tombol Kembali ke Beranda */}
      <div className="w-full max-w-7xl mx-auto px-margin py-space-lg flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-2 text-on-surface-variant hover:text-primary transition-colors"
        >
          <Icon className="text-[20px]">arrow_back</Icon>
          <span className="font-label-lg text-label-lg">
            Kembali ke Beranda
          </span>
        </button>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-low px-3 py-1 font-label-sm text-label-sm text-primary">
            <Icon className="text-[16px]">lock</Icon>
            Portal Terenkripsi
          </span>
        </div>
      </div>

      {/* Konten Utama: Kartu Split Panel Kiri (Visual) & Panel Kanan (Form) */}
      <main className="w-full flex-1 flex items-center justify-center bg-surface">
        <div className="flex flex-col w-full py-space-sm md:py-space-md items-center justify-center">
          <div className="w-full max-w-6xl mx-auto px-4 md:px-margin">
            <div className="bg-surface-container-lowest rounded-xl shadow-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[720px]">
              {/* ============================================================
                  PANEL KIRI: Visual Brand, Kartu Kamar & Testimoni (5 Kolom)
                  ============================================================ */}
              <div className="lg:col-span-5 relative bg-primary flex flex-col justify-between p-space-lg md:p-space-xl overflow-hidden text-on-primary">
                {/* Efek Cahaya Dekoratif Latar Belakang */}
                <div className="absolute -top-24 -right-24 w-72 h-72 bg-secondary-container/20 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-tertiary-fixed-dim/15 rounded-full blur-3xl pointer-events-none" />

                {/* Catatan Brand Bagian Atas */}
                <div className="relative z-10">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-on-primary/10 backdrop-blur-md text-on-primary mb-space-lg">
                    <span className="w-2 h-2 rounded-full bg-secondary-fixed animate-pulse" />
                    <span className="font-label-sm text-label-sm tracking-wide">
                      Platform Manajemen Kost Terpercaya
                    </span>
                  </div>
                  <h1 className="font-headline-lg text-headline-lg font-bold text-on-primary leading-tight">
                    Hunian Terkurasi, Manajemen Presisi.
                  </h1>
                  <p className="font-body-md text-body-md text-on-primary/80 mt-space-sm">
                    Akses gerbang terintegrasi untuk calon penghuni, mahasiswa,
                    serta pemilik properti profesional di seluruh Indonesia.
                  </p>
                </div>

                {/* Kartu Visual Kamar Unggulan & Testimoni Singkat */}
                <div className="relative z-10 my-space-md">
                  <div className="rounded-xl overflow-hidden shadow-lg bg-on-primary/10 backdrop-blur-sm p-2">
                    <div className="relative h-56 rounded-lg overflow-hidden">
                      <img
                        className="w-full h-full object-cover"
                        alt="Interior kamar kost modern minimalis bergaya Skandinavia"
                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuBDTuIPDhhaO3-cDtbXSFsEVuHF9US4uLRoX2QO99atGFuTNcmUAov2uuMnl0NPHcOA7ukr-oNRNR-7a8q3DxJQE7_tESCg6eJ7B5GuLww3GZA_big17xwPgBf95L5fVPSEAh9FbT9e0nck6U21u7rvF0jYr8jccH56A3Wp5cfEPRenOWDYZK0cAqTFcPVOUOa3oXW5IRYsjwaCVRnMx70wCVGZsdvPDmVI3iaFv_g"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white">
                        <div>
                          <p className="font-headline-sm text-headline-sm font-bold text-white drop-shadow">
                            Kost Putri Jasmine Executive
                          </p>
                          <p className="font-body-sm text-body-sm text-white/90">
                            Kebayoran Baru, Jakarta Selatan
                          </p>
                        </div>
                        <div className="flex items-center gap-1 bg-secondary px-2.5 py-1 rounded-full text-white font-label-sm text-label-sm shadow">
                          <Icon className="text-[16px]">verified</Icon>
                          <span>Terverifikasi</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Pill Testimoni Singkat Penghuni */}
                  <div className="mt-space-md p-space-md bg-white/10 backdrop-blur-md rounded-xl">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full overflow-hidden shrink-0">
                        <img
                          className="w-full h-full object-cover"
                          alt="Potret wajah penghuni KostHub"
                          src="https://lh3.googleusercontent.com/aida-public/AB6AXuAoIq0IvG_cJ9Z72t7iYdfVOeWRTsjeEu4vZHl3vmGEtD5vRNjTbsYHkPUO7HxST6l6VrrPWhmbLi6jFRJKFoVRTXMm3DL7vgIDGVFiK2uQV_dX2H2l5TYv75oJ85L5kjCB9WghkMib-0S7-gzqF-SUmjdQAWP8m139LbbvBD3O9ln7Nt78Bycf2MmWJPZvbCl-azckXiIwu1q-m_bNe91uVoDviTDmR9KwwD2_4fI"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="font-body-sm text-body-sm text-on-primary/95 italic line-clamp-2">
                          &ldquo;Proses verifikasi KTP super kilat, bayar sewa
                          tercatat rapi tiap bulan tanpa kwitansi fisik
                          tercecer.&rdquo;
                        </p>
                        <p className="font-label-sm text-label-sm text-secondary-fixed mt-1 font-semibold">
                          Andina Putri — Penghuni Kost Delima 2
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Catatan Keamanan & Kepatuhan Bagian Bawah Panel Kiri */}
                <div className="relative z-10 pt-space-sm flex items-center gap-2 text-on-primary/80 font-body-sm text-body-sm">
                  <Icon className="text-[18px] text-secondary-fixed">
                    shield_lock
                  </Icon>
                  <span>
                    Terintegrasi verifikasi identitas &amp; pembukuan otomatis
                  </span>
                </div>
              </div>

              {/* ============================================================
                  PANEL KANAN: Switcher Mode, Pilih Peran, & Form (7 Kolom)
                  ============================================================ */}
              <div className="lg:col-span-7 p-space-lg md:p-space-xl flex flex-col justify-between bg-surface-container-lowest">
                <div>
                  {/* Header Pengalih Mode (Masuk / Daftar Akun Baru) */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-space-sm mb-space-md">
                    <div className="inline-flex p-1 bg-surface-container-low rounded-xl">
                      <button
                        type="button"
                        onClick={() => handleSwitchAuthMode("login")}
                        className={`px-5 py-2 rounded-lg font-label-lg text-label-lg transition-all ${
                          mode === "login"
                            ? "shadow-sm bg-surface-container-lowest text-primary font-bold"
                            : "text-on-surface-variant hover:text-primary"
                        }`}
                      >
                        Masuk ke Akun
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSwitchAuthMode("register")}
                        className={`px-5 py-2 rounded-lg font-label-lg text-label-lg transition-all ${
                          mode === "register"
                            ? "shadow-sm bg-surface-container-lowest text-primary font-bold"
                            : "text-on-surface-variant hover:text-primary"
                        }`}
                      >
                        Daftar Akun Baru
                      </button>
                    </div>

                    {/* Indikator Status Koneksi Aman */}
                    <div className="hidden sm:flex items-center gap-1.5 text-secondary font-label-sm text-label-sm">
                      <Icon className="text-[18px]">verified</Icon>
                      <span>Koneksi Aman</span>
                    </div>
                  </div>

                  {/* Kontrol Segmen Pemilih Peran (Penghuni Kost / Pemilik Kost) */}
                  <div className="grid grid-cols-2 gap-2 p-1 bg-surface-container-low rounded-xl mb-space-md">
                    <button
                      type="button"
                      onClick={() => handleSwitchRole("tenant")}
                      className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg font-label-lg text-label-lg transition-all ${
                        role === "tenant"
                          ? "bg-surface-container-lowest text-primary shadow-sm font-semibold"
                          : "text-on-surface-variant hover:text-primary"
                      }`}
                    >
                      <Icon className="text-[18px]">person</Icon>
                      <span>Penghuni Kost</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwitchRole("owner")}
                      className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg font-label-lg text-label-lg transition-all ${
                        role === "owner"
                          ? "bg-surface-container-lowest text-primary shadow-sm font-semibold"
                          : "text-on-surface-variant hover:text-primary"
                      }`}
                    >
                      <Icon className="text-[18px]">apartment</Icon>
                      <span>Pemilik Kost</span>
                    </button>
                  </div>

                  {/* Banner Umpan Balik Validasi / Pengiriman Form */}
                  {feedback && (
                    <div
                      role="status"
                      className={`mb-space-md rounded-xl px-4 py-3 font-body-sm text-body-sm flex items-center gap-2 ${
                        feedback.type === "error"
                          ? "bg-error-container text-on-error-container"
                          : "bg-secondary-container/40 text-on-secondary-fixed"
                      }`}
                    >
                      <Icon className="text-[18px]">
                        {feedback.type === "error" ? "error" : "check_circle"}
                      </Icon>
                      <span>{feedback.message}</span>
                    </div>
                  )}

                  {/* ========================================================
                      1. FORM LOGIN (MASUK AKUN)
                      ======================================================== */}
                  {mode === "login" && (
                    <form
                      className="flex flex-col gap-space-md"
                      onSubmit={handleLoginSubmit}
                    >
                      {/* Input Email atau Nomor WhatsApp */}
                      <div>
                        <label
                          className="block font-label-lg text-label-lg text-on-surface mb-1"
                          htmlFor="login-identifier"
                        >
                          Alamat Email atau No. WhatsApp
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-on-surface-variant">
                            <Icon className="text-[20px]">alternate_email</Icon>
                          </div>
                          <input
                            id="login-identifier"
                            type="text"
                            required
                            value={loginIdentifier}
                            onChange={(e) => setLoginIdentifier(e.target.value)}
                            placeholder="contoh: budi@gmail.com atau 081234567890"
                            className="w-full pl-11 pr-4 py-3 bg-surface-container-lowest rounded-xl font-body-md text-body-md text-on-surface placeholder:text-outline shadow-sm border border-outline-variant/40 focus:outline-none focus:border-primary transition-all"
                          />
                        </div>
                      </div>

                      {/* Input Kata Sandi & Tautan Lupa Sandi */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label
                            className="font-label-lg text-label-lg text-on-surface"
                            htmlFor="login-password"
                          >
                            Kata Sandi
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              setFeedback({
                                type: "success",
                                message:
                                  "Tautan reset kata sandi akan dikirim ke email atau WhatsApp terdaftar.",
                              })
                            }
                            className="font-label-sm text-label-sm text-primary hover:underline font-semibold"
                          >
                            Lupa Kata Sandi?
                          </button>
                        </div>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-on-surface-variant">
                            <Icon className="text-[20px]">lock</Icon>
                          </div>
                          <input
                            id="login-password"
                            type={showLoginPassword ? "text" : "password"}
                            required
                            value={loginPassword}
                            onChange={(e) => setLoginPassword(e.target.value)}
                            placeholder="Masukkan kata sandi akun"
                            className="w-full pl-11 pr-11 py-3 bg-surface-container-lowest rounded-xl font-body-md text-body-md text-on-surface placeholder:text-outline shadow-sm border border-outline-variant/40 focus:outline-none focus:border-primary transition-all"
                          />
                          <button
                            type="button"
                            aria-label="Tampilkan atau sembunyikan kata sandi"
                            onClick={() =>
                              setShowLoginPassword(!showLoginPassword)
                            }
                            className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-on-surface-variant hover:text-on-surface"
                          >
                            <Icon className="text-[20px]">
                              {showLoginPassword
                                ? "visibility_off"
                                : "visibility"}
                            </Icon>
                          </button>
                        </div>
                      </div>

                      {/* Checkbox Ingat Sesi */}
                      <div className="flex items-center justify-between">
                        <label className="flex items-center gap-2.5 cursor-pointer">
                          <input
                            id="remember-me"
                            type="checkbox"
                            checked={rememberMe}
                            onChange={(e) => setRememberMe(e.target.checked)}
                            className="w-4 h-4 rounded text-secondary focus:ring-0 bg-surface-container-high cursor-pointer"
                          />
                          <span className="font-body-sm text-body-sm text-on-surface">
                            Ingat sesi saya di perangkat ini
                          </span>
                        </label>
                      </div>

                      {/* Tombol Submit Login */}
                      <button
                        type="submit"
                        className="w-full py-3.5 px-6 rounded-xl bg-secondary text-on-secondary font-label-lg text-label-lg font-semibold hover:bg-secondary/90 active:scale-[0.99] transition-all shadow-md flex items-center justify-center gap-2 mt-2"
                      >
                        <Icon className="text-[20px]">login</Icon>
                        <span>{loginCtaLabel}</span>
                      </button>

                      {/* Pemisah OAuth */}
                      <div className="relative my-2 flex items-center justify-center">
                        <div className="w-full h-px bg-surface-container-highest" />
                        <span className="absolute bg-surface-container-lowest px-4 font-label-sm text-label-sm text-on-surface-variant">
                          atau masuk lebih cepat
                        </span>
                      </div>

                      {/* Tombol Masuk dengan Akun Google */}
                      <button
                        type="button"
                        onClick={() =>
                          setFeedback({
                            type: "success",
                            message:
                              "Otentikasi Google OAuth siap dihubungkan ke layanan backend.",
                          })
                        }
                        className="w-full py-3 px-4 rounded-xl bg-surface-container-low hover:bg-surface-container text-on-surface font-label-lg text-label-lg transition-all flex items-center justify-center gap-3 shadow-sm"
                      >
                        <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                          <path
                            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                            fill="#4285F4"
                          />
                          <path
                            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
                            fill="#34A853"
                          />
                          <path
                            d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 10.03 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
                            fill="#FBBC05"
                          />
                          <path
                            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                            fill="#EA4335"
                          />
                        </svg>
                        <span>Lanjutkan dengan Akun Google</span>
                      </button>
                    </form>
                  )}

                  {/* ========================================================
                      2. FORM REGISTER (DAFTAR AKUN BARU)
                      ======================================================== */}
                  {mode === "register" && (
                    <form
                      className="flex flex-col gap-space-sm"
                      onSubmit={handleRegisterSubmit}
                    >
                      {/* Baris 1: Nama Lengkap & Nomor WhatsApp */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-space-sm">
                        <div>
                          <label
                            className="block font-label-sm text-label-sm text-on-surface mb-1"
                            htmlFor="reg-name"
                          >
                            Nama Lengkap (Sesuai KTP)
                          </label>
                          <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-on-surface-variant">
                              <Icon className="text-[18px]">badge</Icon>
                            </div>
                            <input
                              id="reg-name"
                              type="text"
                              required
                              value={regName}
                              onChange={(e) => setRegName(e.target.value)}
                              placeholder="Nama lengkap resmi"
                              className="w-full pl-10 pr-3 py-2.5 bg-surface-container-lowest rounded-xl font-body-md text-body-md text-on-surface placeholder:text-outline shadow-sm border border-outline-variant/40 focus:outline-none focus:border-primary"
                            />
                          </div>
                        </div>

                        <div>
                          <label
                            className="block font-label-sm text-label-sm text-on-surface mb-1"
                            htmlFor="reg-wa"
                          >
                            Nomor WhatsApp Aktif
                          </label>
                          <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-on-surface-variant">
                              <Icon className="text-[18px]">chat</Icon>
                            </div>
                            <input
                              id="reg-wa"
                              type="tel"
                              required
                              value={regWa}
                              onChange={(e) => setRegWa(e.target.value)}
                              placeholder="08xxxxxxxxxx"
                              className="w-full pl-10 pr-3 py-2.5 bg-surface-container-lowest rounded-xl font-body-md text-body-md text-on-surface placeholder:text-outline shadow-sm border border-outline-variant/40 focus:outline-none focus:border-primary"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Baris 2: Alamat Email Aktif */}
                      <div>
                        <label
                          className="block font-label-sm text-label-sm text-on-surface mb-1"
                          htmlFor="reg-email"
                        >
                          Alamat Email Aktif
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-on-surface-variant">
                            <Icon className="text-[18px]">mail</Icon>
                          </div>
                          <input
                            id="reg-email"
                            type="email"
                            required
                            value={regEmail}
                            onChange={(e) => setRegEmail(e.target.value)}
                            placeholder="nama.anda@domain.com"
                            className="w-full pl-10 pr-3 py-2.5 bg-surface-container-lowest rounded-xl font-body-md text-body-md text-on-surface placeholder:text-outline shadow-sm border border-outline-variant/40 focus:outline-none focus:border-primary"
                          />
                        </div>
                      </div>

                      {/* Baris 3: Kata Sandi Baru & Konfirmasi Sandi */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-space-sm">
                        <div>
                          <label
                            className="block font-label-sm text-label-sm text-on-surface mb-1"
                            htmlFor="reg-password"
                          >
                            Kata Sandi Baru
                          </label>
                          <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-on-surface-variant">
                              <Icon className="text-[18px]">lock_reset</Icon>
                            </div>
                            <input
                              id="reg-password"
                              type={showRegPassword ? "text" : "password"}
                              required
                              value={regPassword}
                              onChange={(e) => setRegPassword(e.target.value)}
                              placeholder="Min. 8 karakter"
                              className="w-full pl-10 pr-9 py-2.5 bg-surface-container-lowest rounded-xl font-body-md text-body-md text-on-surface placeholder:text-outline shadow-sm border border-outline-variant/40 focus:outline-none focus:border-primary"
                            />
                            <button
                              type="button"
                              aria-label="Tampilkan atau sembunyikan kata sandi baru"
                              onClick={() =>
                                setShowRegPassword(!showRegPassword)
                              }
                              className="absolute inset-y-0 right-0 pr-3 flex items-center text-on-surface-variant"
                            >
                              <Icon className="text-[18px]">
                                {showRegPassword
                                  ? "visibility_off"
                                  : "visibility"}
                              </Icon>
                            </button>
                          </div>
                        </div>

                        <div>
                          <label
                            className="block font-label-sm text-label-sm text-on-surface mb-1"
                            htmlFor="reg-confirm-password"
                          >
                            Konfirmasi Sandi
                          </label>
                          <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-on-surface-variant">
                              <Icon className="text-[18px]">lock</Icon>
                            </div>
                            <input
                              id="reg-confirm-password"
                              type="password"
                              required
                              value={regConfirmPassword}
                              onChange={(e) =>
                                setRegConfirmPassword(e.target.value)
                              }
                              placeholder="Ketik ulang sandi"
                              className="w-full pl-10 pr-3 py-2.5 bg-surface-container-lowest rounded-xl font-body-md text-body-md text-on-surface placeholder:text-outline shadow-sm border border-outline-variant/40 focus:outline-none focus:border-primary"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Bagian Unggah Foto KTP (Ditampilkan Khusus Peran Penghuni Kost) */}
                      {role === "tenant" && (
                        <div className="mt-1 p-3 bg-surface-container-low rounded-xl">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-1.5">
                              <Icon className="text-primary text-[18px]">
                                document_scanner
                              </Icon>
                              <span className="font-label-sm text-label-sm text-on-surface font-semibold">
                                Unggah Foto KTP / Identitas Resmi
                              </span>
                            </div>
                            <span className="font-label-sm text-label-sm text-secondary font-bold">
                              Wajib Penghuni
                            </span>
                          </div>

                          {/* Area Klik Unggah File KTP */}
                          <button
                            type="button"
                            onClick={() => ktpInputRef.current?.click()}
                            className="w-full bg-surface-container-lowest rounded-lg p-3 text-center cursor-pointer hover:bg-surface-container transition-colors"
                          >
                            <input
                              ref={ktpInputRef}
                              type="file"
                              accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                              onChange={handleKtpChange}
                              className="hidden"
                            />
                            <div className="flex items-center justify-center gap-3">
                              <Icon className="text-on-surface-variant text-[28px]">
                                add_a_photo
                              </Icon>
                              <div className="text-left">
                                <p
                                  className={`font-label-sm text-label-sm font-semibold ${
                                    ktpFileName
                                      ? "text-secondary"
                                      : "text-on-surface"
                                  }`}
                                >
                                  {ktpFileName
                                    ? `Terunggah: ${ktpFileName} (Siap dienkripsi)`
                                    : "Klik untuk ambil foto atau browse file"}
                                </p>
                                <p className="font-body-sm text-body-sm text-on-surface-variant">
                                  Format JPG, PNG, PDF (Maks. 5MB) - Terenkripsi
                                  SHA-256
                                </p>
                              </div>
                            </div>
                          </button>
                        </div>
                      )}

                      {/* Persetujuan Syarat & Ketentuan */}
                      <label className="flex items-start gap-2.5 cursor-pointer mt-1">
                        <input
                          id="reg-terms"
                          type="checkbox"
                          required
                          checked={regTerms}
                          onChange={(e) => setRegTerms(e.target.checked)}
                          className="w-4 h-4 rounded text-secondary focus:ring-0 bg-surface-container-high mt-0.5 cursor-pointer"
                        />
                        <span className="font-body-sm text-body-sm text-on-surface-variant leading-tight">
                          Saya menyetujui{" "}
                          <a
                            className="text-primary underline"
                            href="#syarat-ketentuan"
                            onClick={(e) => e.preventDefault()}
                          >
                            Syarat &amp; Ketentuan
                          </a>{" "}
                          serta{" "}
                          <a
                            className="text-primary underline"
                            href="#kebijakan-privasi"
                            onClick={(e) => e.preventDefault()}
                          >
                            Kebijakan Privasi
                          </a>{" "}
                          keamanan data KostHub.
                        </span>
                      </label>

                      {/* Tombol Submit Register */}
                      <button
                        type="submit"
                        className="w-full py-3 px-6 rounded-xl bg-secondary text-on-secondary font-label-lg text-label-lg font-semibold hover:bg-secondary/90 active:scale-[0.99] transition-all shadow-md flex items-center justify-center gap-2 mt-1"
                      >
                        <Icon className="text-[20px]">how_to_reg</Icon>
                        <span>{registerCtaLabel}</span>
                      </button>
                    </form>
                  )}
                </div>

                {/* Catatan Keamanan Identitas Bagian Bawah Panel Kanan */}
                <div className="mt-space-md pt-3 bg-surface-container-low rounded-xl p-3 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                    <Icon className="text-[18px]">verified_user</Icon>
                  </div>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    <strong className="text-on-surface font-semibold">
                      Keamanan Identitas:
                    </strong>{" "}
                    Data identitas KTP dan rekaman transaksi dienkripsi dengan
                    standar perbankan. Akses hanya diotorisasi untuk pemilik
                    kost resmi setelah konfirmasi sewa.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer Minimal Halaman Autentikasi */}
      <footer className="w-full py-space-md text-center text-on-surface-variant font-body-sm text-body-sm">
        © 2025 KostHub Platform. Akses Terenkripsi SSL 256-bit.
      </footer>
    </div>
  );
}
