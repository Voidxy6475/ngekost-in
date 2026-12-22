import { useEffect, useMemo, useRef, useState } from "react";
import { api, openMidtransSnap } from "../services/api";
import Footer from "../components/Footer";
import Icon from "../components/Icon";
import Navbar from "../components/Navbar";

// Daftar riwayat transaksi pembayaran sewa penghuni
const INITIAL_TRANSACTIONS = [
  {
    invoice: "INV-202411",
    date: "10 Nov 2024",
    fullDate: "10 November 2024",
    time: "14:22 WIB",
    year: "2024",
    period: "1 Bulan",
    description: "Sewa Kamar November 2024",
    amount: "Rp 1.850.000",
    method: "BCA Virtual Account",
    status: "LUNAS",
  },
  {
    invoice: "INV-202410",
    date: "08 Okt 2024",
    fullDate: "08 Oktober 2024",
    time: "09:15 WIB",
    year: "2024",
    period: "1 Bulan",
    description: "Sewa Kamar Oktober 2024",
    amount: "Rp 1.850.000",
    method: "QRIS Instan",
    status: "LUNAS",
  },
  {
    invoice: "INV-202409",
    date: "09 Sep 2024",
    fullDate: "09 September 2024",
    time: "18:40 WIB",
    year: "2024",
    period: "1 Bulan",
    description: "Sewa Kamar September 2024",
    amount: "Rp 1.850.000",
    method: "BCA Virtual Account",
    status: "LUNAS",
  },
  {
    invoice: "INV-202408",
    date: "15 Agu 2024",
    fullDate: "15 Agustus 2024",
    time: "11:05 WIB",
    year: "2024",
    period: "1 Bulan",
    description: "Sewa Kamar Agustus 2024",
    amount: "Rp 1.850.000",
    method: "Mandiri Virtual Account",
    status: "LUNAS",
  },
  {
    invoice: "INV-202412-DRF",
    date: "06 Des 2024",
    fullDate: "06 Desember 2024",
    time: "16:10 WIB",
    year: "2024",
    period: "1 Bulan",
    description: "Sewa Kamar Desember 2024",
    amount: "Rp 1.850.000",
    method: "Transfer Manual",
    status: "DITOLAK",
  },
];

/**
 * HalamanRiwayatPembayaran
 * Halaman Tagihan & Riwayat Transaksi Sewa KostHub yang menyediakan:
 * - Filter transaksi berdasarkan tahun & status pembayaran
 * - Tabel rekapitulasi invoice, tanggal, periode, nominal, dan status
 * - Modal Kuitansi Elektronik Resmi (E-Receipt) dengan cap LUNAS
 * - Modal Pembayaran QRIS / Virtual Account, Kirim Bukti Manual, dan Panduan VA
 */
export default function HalamanRiwayatPembayaran({ onNavigate }) {
  // ==========================================================================
  // STATE FILTER, TRANSAKSI & MODAL
  // ==========================================================================
  const [transactions, setTransactions] = useState([]);
  const [loadingTrx, setLoadingTrx] = useState(true);
  const [filterYear, setFilterYear] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [activePayTrx, setActivePayTrx] = useState(null);
  const [proofFile, setProofFile] = useState(null);
  const [isPayingMidtrans, setIsPayingMidtrans] = useState(false);

  // State modal aktif: kuitansi, bayar tagihan, bukti transfer, dan panduan VA
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentChannel, setPaymentChannel] = useState("qris");
  const [isProofModalOpen, setIsProofModalOpen] = useState(false);
  const [isGuideModalOpen, setIsGuideModalOpen] = useState(false);

  // State input form kirim bukti transfer manual
  const [proofBank, setProofBank] = useState("");
  const [proofAccountName, setProofAccountName] = useState("");
  const [proofFileName, setProofFileName] = useState("");
  const proofInputRef = useRef(null);

  // State notifikasi toast sementara
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  function mapTrxFromApi(t) {
    return {
      id: t.id,
      order_id: t.order_id,
      invoice: t.invoice_number || t.invoice,
      date: t.date,
      fullDate: t.full_date || t.date,
      time: t.time || "",
      year: t.year || "2026",
      period: t.period || `${t.period_months || 1} Bulan`,
      description: t.description || "Sewa Kamar",
      amount: t.amount_formatted || `Rp ${Number(t.amount || 0).toLocaleString("id-ID")}`,
      rawAmount: Number(t.amount || 0),
      method: t.payment_channel || (t.payment_method === "manual" ? "Transfer Manual" : "Midtrans Snap"),
      status: t.ui_status === "BELUM_BAYAR" ? "DITOLAK" : t.ui_status || "LUNAS",
      rawStatus: t.status,
      room_code: t.room_code,
      snap_token: t.snap_token,
      admin_note: t.admin_note,
    };
  }

  async function fetchTransactions() {
    setLoadingTrx(true);
    try {
      const res = await api.getTransactions();
      const mapped = (res.data || []).map(mapTrxFromApi);
      setTransactions(mapped);
      const pending = mapped.find((item) => item.rawStatus !== "Lunas" && item.rawStatus !== "Menunggu Verifikasi");
      if (pending) setActivePayTrx(pending);
    } catch (err) {
      showToastMessage("Gagal Memuat Transaksi", err.message);
    } finally {
      setLoadingTrx(false);
    }
  }

  useEffect(() => {
    fetchTransactions();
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

  // Menyaring daftar transaksi berdasarkan tahun dan status terpilih
  const filteredTransactions = useMemo(() => {
    return transactions.filter((item) => {
      const matchYear = filterYear === "ALL" || item.year === filterYear;
      const matchStatus =
        filterStatus === "ALL" || item.status === filterStatus;
      return matchYear && matchStatus;
    });
  }, [transactions, filterYear, filterStatus]);

  const ITEMS_PER_PAGE = 10;
  const totalPages = Math.max(
    1,
    Math.ceil(filteredTransactions.length / ITEMS_PER_PAGE)
  );
  const safePage = Math.min(currentPage, totalPages);
  const paginatedTransactions = filteredTransactions.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );
  const pageStart =
    filteredTransactions.length === 0
      ? 0
      : (safePage - 1) * ITEMS_PER_PAGE + 1;
  const pageEnd = Math.min(
    safePage * ITEMS_PER_PAGE,
    filteredTransactions.length
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [filterYear, filterStatus]);

  // Mereset filter ke semua tahun dan semua status
  function handleResetFilters() {
    setFilterYear("ALL");
    setFilterStatus("ALL");
  }

  // Menangani klik baris transaksi (buka kuitansi jika lunas, atau modal bayar jika belum lunas)
  function handleRowClick(item) {
    if (item.status === "LUNAS") {
      setSelectedReceipt(item);
      return;
    }
    setActivePayTrx(item);
    setIsPaymentModalOpen(true);
  }

  // Membuka popup Midtrans Snap nyata untuk transaksi yang dipilih
  async function handleConfirmPayment() {
    const target =
      activePayTrx ||
      transactions.find((t) => t.rawStatus !== "Lunas" && t.rawStatus !== "Menunggu Verifikasi");

    if (!target) {
      setIsPaymentModalOpen(false);
      showToastMessage("Tidak Ada Tagihan Tertunggak", "Seluruh tagihan Anda saat ini sudah lunas.");
      return;
    }

    setIsPayingMidtrans(true);
    try {
      const res = await api.createMidtransSnap({
        transaction_id: target.id,
        order_id: target.order_id,
      });
      const snapToken = res.data?.snap_token;
      const orderId = res.data?.order_id;
      const clientKey = res.data?.client_key;

      setIsPaymentModalOpen(false);

      if (!snapToken) {
        throw new Error("Token Midtrans tidak tersedia.");
      }

      await openMidtransSnap(
        snapToken,
        {
          onSuccess: async () => {
            if (orderId) await api.checkMidtransStatus(orderId).catch(() => {});
            await fetchTransactions();
            showToastMessage(
              "Pembayaran Berhasil (LUNAS)",
              `Tagihan ${target.invoice} telah terkonfirmasi oleh Midtrans.`
            );
          },
          onPending: async () => {
            if (orderId) await api.checkMidtransStatus(orderId).catch(() => {});
            await fetchTransactions();
            showToastMessage(
              "Menunggu Pembayaran",
              "Selesaikan pembayaran Anda pada instruksi Midtrans."
            );
          },
          onError: () => {
            showToastMessage("Pembayaran Gagal", "Silakan ulangi pembayaran via Midtrans.");
          },
          onClose: async () => {
            if (orderId) await api.checkMidtransStatus(orderId).catch(() => {});
            fetchTransactions();
          },
        },
        clientKey
      );
    } catch (err) {
      showToastMessage("Gagal Membuka Midtrans", err.message);
    } finally {
      setIsPayingMidtrans(false);
    }
  }

  // Menangani pengiriman bukti transfer manual ke MongoDB + upload file
  async function handleSubmitProof(event) {
    event.preventDefault();
    const target =
      activePayTrx ||
      transactions.find((t) => t.rawStatus !== "Lunas") ||
      transactions[0];

    if (!target) {
      showToastMessage("Tidak Ada Tagihan", "Belum ada tagihan yang bisa dilampirkan bukti transfer.");
      return;
    }

    try {
      const fd = new FormData();
      fd.append("bank_name", proofBank || "Transfer Manual");
      fd.append("account_name", proofAccountName);
      if (proofFile) {
        fd.append("payment_proof", proofFile);
      }

      await api.uploadPaymentProof(target.id, fd);
      await fetchTransactions();
      setIsProofModalOpen(false);
      setProofBank("");
      setProofAccountName("");
      setProofFileName("");
      setProofFile(null);
      showToastMessage(
        "Bukti Pembayaran Terkirim",
        "Status transaksi diperbarui menjadi Menunggu Verifikasi."
      );
    } catch (err) {
      showToastMessage("Gagal Mengirim Bukti", err.message);
    }
  }

  // Pembantu badge status tabel transaksi
  function renderStatusBadge(status) {
    if (status === "LUNAS") {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-label-sm font-label-sm font-bold">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
          Lunas
        </span>
      );
    }
    if (status === "MENUNGGU") {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 text-label-sm font-label-sm font-bold">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          Menunggu Verifikasi
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-error-container text-error text-label-sm font-label-sm font-bold">
        <span className="w-1.5 h-1.5 rounded-full bg-error" />
        Pembayaran Gagal
      </span>
    );
  }

  return (
    <div className="min-h-screen bg-surface font-jakarta text-on-surface antialiased flex flex-col justify-between">
      {/* Bilah Navigasi Utama (Aktif pada menu Tagihan) */}
      <Navbar onNavigate={onNavigate} activePage="tagihan" />

      {/* Konten Utama Halaman Riwayat Pembayaran */}
      <main className="w-full flex-1 pt-20 bg-surface">
        <div className="flex flex-col w-full">
          <div className="w-full max-w-7xl mx-auto px-margin md:px-margin-desktop py-space-xl">
            {/* ==============================================================
                HEADER EDITORIAL HALAMAN RIWAYAT TRANSAKSI
                ============================================================== */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-space-lg mb-space-xl">
              <div className="max-w-2xl space-y-space-xs">
                <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">
                  Riwayat Transaksi &amp; Tagihan Sewa
                </h1>
                <p className="font-body-lg text-body-lg text-on-surface-variant">
                  Pantau semua riwayat pembayaran sewa, tagihan berjalan, dan
                  kuitansi digital Anda secara real-time.
                </p>
              </div>

              {/* Tombol Aksi Cepat Pembayaran Tagihan Berjalan */}
              <div className="flex flex-wrap items-center gap-space-sm">
                <button
                  type="button"
                  onClick={() => setIsProofModalOpen(true)}
                  className="px-4 py-2.5 rounded-xl bg-surface-container-lowest text-primary font-label-md text-label-md shadow-sm hover:bg-surface-container transition-colors flex items-center gap-2"
                >
                  <Icon className="text-[18px]">upload_file</Icon>
                  Kirim Bukti Transfer
                </button>
                <button
                  type="button"
                  onClick={() => setIsPaymentModalOpen(true)}
                  className="px-5 py-2.5 rounded-xl bg-primary text-on-primary font-label-md text-label-md shadow-sm hover:bg-primary-container transition-colors flex items-center gap-2"
                >
                  <Icon className="text-[18px]">payments</Icon>
                  Bayar Tagihan
                </button>
              </div>
            </div>

            {/* ==============================================================
                TABEL REKAPITULASI & FILTER TRANSAKSI
                ============================================================== */}
            <div className="bg-surface-container-lowest rounded-2xl shadow-sm p-space-md md:p-space-lg mb-space-xl">
              {/* Kontrol Judul & Filter Tahun / Status */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-space-md pb-space-lg border-b border-surface-container-low">
                <div>
                  <h2 className="font-headline-sm text-headline-sm text-on-surface">
                    Rekapitulasi Riwayat Transaksi
                  </h2>
                  <p className="font-body-md text-body-md text-on-surface-variant">
                    Arsip kuitansi resmi, tanggal verifikasi, dan status
                    pembukuan sewa. Klik baris untuk melihat kuitansi atau
                    menyelesaikan tagihan.
                  </p>
                </div>

                {/* Selektor Filter Tahun, Status & Tombol Reset */}
                <div className="flex flex-wrap items-center gap-space-sm">
                  <div className="flex items-center gap-2 bg-surface-container-low px-3 py-2 rounded-xl text-on-surface">
                    <Icon className="text-[18px] text-on-surface-variant">
                      calendar_today
                    </Icon>
                    <select
                      aria-label="Filter berdasarkan tahun"
                      value={filterYear}
                      onChange={(e) => setFilterYear(e.target.value)}
                      className="bg-transparent font-label-md text-label-md text-on-surface focus:outline-none cursor-pointer"
                    >
                      <option value="ALL">Semua Tahun</option>
                      <option value="2024">Tahun 2024</option>
                      <option value="2023">Tahun 2023</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-2 bg-surface-container-low px-3 py-2 rounded-xl text-on-surface">
                    <Icon className="text-[18px] text-on-surface-variant">
                      tune
                    </Icon>
                    <select
                      aria-label="Filter berdasarkan status"
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                      className="bg-transparent font-label-md text-label-md text-on-surface focus:outline-none cursor-pointer"
                    >
                      <option value="ALL">Semua Status</option>
                      <option value="LUNAS">Lunas</option>
                      <option value="MENUNGGU">Menunggu Verifikasi</option>
                      <option value="DITOLAK">Ditolak</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={handleResetFilters}
                    title="Reset Filter"
                    className="p-2 rounded-xl text-on-surface-variant hover:bg-surface-container-high transition-colors"
                  >
                    <Icon className="text-[20px]">refresh</Icon>
                  </button>
                </div>
              </div>

              {/* Tabel Data Transaksi */}
              <div className="overflow-x-auto w-full mt-space-md">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider border-b border-surface-container-high">
                      <th className="py-space-md px-space-md font-semibold">
                        No. Invoice
                      </th>
                      <th className="py-space-md px-space-md font-semibold">
                        Tgl Pembayaran
                      </th>
                      <th className="py-space-md px-space-md font-semibold">
                        Periode Sewa
                      </th>
                      <th className="py-space-md px-space-md font-semibold">
                        Nominal
                      </th>
                      <th className="py-space-md px-space-md text-right font-semibold">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-container-low font-body-md text-body-md">
                    {paginatedTransactions.length > 0 ? (
                      paginatedTransactions.map((item) => (
                        <tr
                          key={item.invoice}
                          onClick={() => handleRowClick(item)}
                          className="hover:bg-surface-container-low/50 transition-colors cursor-pointer"
                        >
                          <td
                            className={`py-space-md px-space-md font-mono font-bold ${
                              item.status === "LUNAS"
                                ? "text-primary"
                                : "text-on-surface-variant"
                            }`}
                          >
                            #{item.invoice}
                          </td>
                          <td className="py-space-md px-space-md text-on-surface">
                            {item.date}
                            <span className="block text-body-sm text-on-surface-variant font-normal">
                              {item.time}
                            </span>
                          </td>
                          <td className="py-space-md px-space-md font-semibold text-on-surface">
                            {item.period}
                          </td>
                          <td className="py-space-md px-space-md font-bold text-on-surface">
                            {item.amount}
                          </td>
                          <td className="py-space-md px-space-md text-right">
                            {renderStatusBadge(item.status)}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-10 text-center text-on-surface-variant"
                        >
                          Tidak ada transaksi yang sesuai dengan filter tahun
                          atau status saat ini.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Footer Tabel & Informasi Paginasi (Maks. 10 data/halaman) */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-space-sm pt-space-lg mt-space-md border-t border-surface-container-low text-body-sm text-on-surface-variant">
                <span>
                  Menampilkan {pageStart}–{pageEnd} dari{" "}
                  {filteredTransactions.length} riwayat transaksi
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safePage === 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1 rounded-lg bg-surface-container-low text-on-surface disabled:opacity-50"
                  >
                    Sebelumnya
                  </button>
                  {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                    (num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setCurrentPage(num)}
                        className={`px-3 py-1 rounded-lg font-bold transition-colors ${
                          safePage === num
                            ? "bg-primary text-on-primary"
                            : "bg-surface-container-low text-on-surface hover:bg-surface-container"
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
                      setCurrentPage((p) => Math.min(totalPages, p + 1))
                    }
                    className="px-3 py-1 rounded-lg bg-surface-container-low text-on-surface disabled:opacity-50"
                  >
                    Selanjutnya
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer Utama Aplikasi */}
      <Footer onNavigate={onNavigate} />

      {/* ====================================================================
          MODAL 1: KUITANSI DIGITAL RESMI (E-RECEIPT DENGAN CAP LUNAS)
          ==================================================================== */}
      {selectedReceipt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-surface/40 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedReceipt(null);
          }}
        >
          <div className="bg-surface-container-lowest w-full max-w-xl rounded-2xl shadow-xl overflow-hidden relative">
            {/* Header Modal Kuitansi */}
            <div className="bg-primary text-on-primary px-space-lg py-space-md flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Icon className="text-[24px]">receipt</Icon>
                <span className="font-label-lg text-label-lg font-bold">
                  Kuitansi Pembayaran Elektronik Resmi
                </span>
              </div>
              <button
                type="button"
                aria-label="Tutup kuitansi"
                onClick={() => setSelectedReceipt(null)}
                className="text-on-primary hover:bg-on-primary/20 rounded-lg p-1 transition-colors"
              >
                <Icon className="text-[20px]">close</Icon>
              </button>
            </div>

            {/* Isi Kuitansi & Stempel Watermark Lunas */}
            <div className="p-space-lg md:p-space-xl relative">
              <div className="absolute right-8 top-28 pointer-events-none transform rotate-[-16deg] border-4 border-emerald-600 rounded-xl px-4 py-2 opacity-85 shadow-sm">
                <div className="text-center font-black tracking-widest text-emerald-600 text-lg uppercase">
                  KOSTHUB TERVERIFIKASI
                </div>
                <div className="text-center font-extrabold text-emerald-700 text-2xl tracking-widest uppercase">
                  L U N A S
                </div>
                <div className="text-center font-mono text-[10px] text-emerald-600">
                  {selectedReceipt.date.toUpperCase()}
                </div>
              </div>

              <div className="flex items-start justify-between pb-space-md border-b border-surface-container-high">
                <div>
                  <span className="font-headline-sm text-headline-sm text-primary font-bold tracking-tight">
                    KostHub Indonesia
                  </span>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    Manajemen Hunian Digital &amp; Kost Modern
                  </p>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    Jl. Boulevard Gading No. 18, Jakarta
                  </p>
                </div>
                <div className="text-right">
                  <span className="block font-label-sm text-label-sm text-on-surface-variant">
                    NOMOR INVOICE
                  </span>
                  <span className="font-headline-sm text-headline-sm font-mono font-bold text-on-surface">
                    #{selectedReceipt.invoice}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-space-md py-space-md text-body-sm">
                <div>
                  <span className="block text-on-surface-variant font-label-sm">
                    Diterima Dari:
                  </span>
                  <span className="font-semibold text-on-surface text-body-md">
                    Dimas Setiawan (Penghuni)
                  </span>
                  <span className="block text-on-surface-variant">
                    Kamar Deluxe A01
                  </span>
                </div>
                <div>
                  <span className="block text-on-surface-variant font-label-sm">
                    Tanggal Lunas:
                  </span>
                  <span className="font-semibold text-on-surface text-body-md">
                    {selectedReceipt.fullDate}
                  </span>
                  <span className="block text-on-surface-variant">
                    {selectedReceipt.method}
                  </span>
                </div>
              </div>

              <div className="bg-surface-container-low rounded-xl p-space-md my-space-md">
                <div className="flex justify-between font-label-sm text-label-sm text-on-surface-variant pb-2 border-b border-surface-container-high">
                  <span>Rincian Pembayaran</span>
                  <span>Subtotal</span>
                </div>
                <div className="flex justify-between py-2 text-body-md font-medium text-on-surface">
                  <span>{selectedReceipt.description}</span>
                  <span>{selectedReceipt.amount}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-surface-container-high font-bold text-headline-sm text-primary">
                  <span>Total Bersih</span>
                  <span>{selectedReceipt.amount}</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-space-xs text-on-surface-variant text-[11px]">
                <div className="flex items-center gap-2">
                  <Icon className="text-primary text-[28px]">qr_code_2</Icon>
                  <span>
                    Dokumen sah digital diterbitkan secara sistematis oleh
                    KostHub Cloud Core.
                  </span>
                </div>
                <span className="italic">ID: KST-REC-89091</span>
              </div>
            </div>

            {/* Tombol Aksi Modal Kuitansi */}
            <div className="bg-surface-container-low px-space-lg py-space-md flex items-center justify-end gap-space-sm">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface-container-lowest text-on-surface font-label-md text-label-md hover:bg-surface-container transition-colors shadow-sm"
              >
                <Icon className="text-[18px]">print</Icon> Cetak
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedReceipt(null);
                  showToastMessage(
                    "Kuitansi PDF Siap",
                    `File PDF kuitansi #${selectedReceipt.invoice} berhasil disiapkan.`
                  );
                }}
                className="flex items-center gap-1.5 px-space-md py-2 rounded-xl bg-primary text-on-primary font-label-md text-label-md hover:bg-primary-container transition-colors shadow-sm"
              >
                <Icon className="text-[18px]">file_download</Icon> Simpan PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL 2: BAYAR TAGIHAN LANGSUNG (QRIS / VIRTUAL ACCOUNT)
          ==================================================================== */}
      {isPaymentModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-surface/40 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsPaymentModalOpen(false);
          }}
        >
          <div className="bg-surface-container-lowest w-full max-w-lg rounded-2xl shadow-xl overflow-hidden">
            <div className="bg-primary text-on-primary px-space-lg py-space-md flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Icon className="text-[24px]">payments</Icon>
                <span className="font-label-lg text-label-lg font-bold">
                  Bayar Tagihan Desember 2024
                </span>
              </div>
              <button
                type="button"
                aria-label="Tutup modal pembayaran"
                onClick={() => setIsPaymentModalOpen(false)}
                className="text-on-primary hover:bg-on-primary/20 rounded-lg p-1 transition-colors"
              >
                <Icon className="text-[20px]">close</Icon>
              </button>
            </div>

            <div className="p-space-lg space-y-space-md">
              <div className="bg-surface-container-low p-space-md rounded-xl text-center">
                <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
                  Total Tagihan Berjalan
                </span>
                <div className="font-headline-lg text-headline-lg text-primary font-bold">
                  Rp 1.850.000
                </div>
                <span className="text-body-sm text-error font-medium">
                  Batas Waktu: 10 Desember 2024 (23:59 WIB)
                </span>
              </div>

              <div>
                <span className="block font-label-md text-label-md text-on-surface mb-2 font-semibold">
                  Pilih Kanal Pembayaran
                </span>
                <div className="grid grid-cols-2 gap-space-sm mb-space-md">
                  <button
                    type="button"
                    onClick={() => setPaymentChannel("qris")}
                    className={`p-space-sm rounded-xl font-label-md text-label-md flex items-center justify-center gap-2 transition-colors ${
                      paymentChannel === "qris"
                        ? "bg-surface-container-high text-primary border-2 border-primary"
                        : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
                    }`}
                  >
                    <Icon className="text-[20px]">qr_code_scanner</Icon>
                    QRIS Instan
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentChannel("va")}
                    className={`p-space-sm rounded-xl font-label-md text-label-md flex items-center justify-center gap-2 transition-colors ${
                      paymentChannel === "va"
                        ? "bg-surface-container-high text-primary border-2 border-primary"
                        : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
                    }`}
                  >
                    <Icon className="text-[20px]">account_balance</Icon>
                    Virtual Account
                  </button>
                </div>
              </div>

              {paymentChannel === "qris" ? (
                <div className="flex flex-col items-center justify-center p-space-md bg-surface-container-low/60 rounded-xl">
                  <div className="w-48 h-48 bg-white p-3 rounded-xl shadow-sm flex items-center justify-center">
                    <svg
                      className="w-full h-full text-on-surface"
                      fill="currentColor"
                      viewBox="0 0 100 100"
                    >
                      <rect fill="#0d1c2e" height="25" width="25" x="5" y="5" />
                      <rect
                        fill="#ffffff"
                        height="17"
                        width="17"
                        x="9"
                        y="9"
                      />
                      <rect
                        fill="#0d1c2e"
                        height="11"
                        width="11"
                        x="12"
                        y="12"
                      />
                      <rect
                        fill="#0d1c2e"
                        height="25"
                        width="25"
                        x="70"
                        y="5"
                      />
                      <rect
                        fill="#ffffff"
                        height="17"
                        width="17"
                        x="74"
                        y="9"
                      />
                      <rect
                        fill="#0d1c2e"
                        height="11"
                        width="11"
                        x="77"
                        y="12"
                      />
                      <rect
                        fill="#0d1c2e"
                        height="25"
                        width="25"
                        x="5"
                        y="70"
                      />
                      <rect
                        fill="#ffffff"
                        height="17"
                        width="17"
                        x="9"
                        y="74"
                      />
                      <rect
                        fill="#0d1c2e"
                        height="11"
                        width="11"
                        x="12"
                        y="77"
                      />
                      <rect height="8" width="8" x="35" y="10" />
                      <rect height="6" width="14" x="47" y="15" />
                      <rect height="8" width="20" x="35" y="25" />
                      <rect height="24" width="8" x="10" y="35" />
                      <rect height="12" width="12" x="25" y="45" />
                      <rect height="16" width="16" x="42" y="40" />
                      <rect height="8" width="25" x="65" y="35" />
                      <rect height="15" width="15" x="75" y="50" />
                      <rect height="18" width="12" x="35" y="70" />
                      <rect height="10" width="18" x="55" y="65" />
                      <rect height="12" width="20" x="52" y="80" />
                      <rect height="18" width="14" x="78" y="72" />
                    </svg>
                  </div>
                  <span className="font-body-sm text-body-sm text-on-surface-variant mt-2">
                    Dukungan: GoPay, OVO, Dana, BCA Mobile, Livin, dll.
                  </span>
                </div>
              ) : (
                <div className="p-space-md bg-surface-container-low rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-label-sm text-label-sm text-on-surface-variant">
                      BCA Virtual Account
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsGuideModalOpen(true)}
                      className="text-primary font-label-sm text-label-sm hover:underline"
                    >
                      Lihat Panduan VA
                    </button>
                  </div>
                  <div className="font-headline-sm text-headline-sm font-mono font-bold text-on-surface">
                    89201940023401
                  </div>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    Atas Nama: KOSTHUB - A01
                  </p>
                </div>
              )}

              <button
                type="button"
                disabled={isPayingMidtrans}
                onClick={handleConfirmPayment}
                className="w-full bg-secondary text-on-secondary font-label-lg text-label-lg py-3 rounded-xl shadow-md hover:opacity-95 transition-all disabled:opacity-60"
              >
                {isPayingMidtrans
                  ? "Menghubungkan ke Midtrans..."
                  : "Bayar Sekarang via Midtrans Snap"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL 3: KIRIM BUKTI PEMBAYARAN MANUAL
          ==================================================================== */}
      {isProofModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-surface/40 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsProofModalOpen(false);
          }}
        >
          <div className="bg-surface-container-lowest w-full max-w-lg rounded-2xl shadow-xl overflow-hidden">
            <div className="bg-primary text-on-primary px-space-lg py-space-md flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Icon className="text-[24px]">upload_file</Icon>
                <span className="font-label-lg text-label-lg font-bold">
                  Kirim Bukti Transfer Manual
                </span>
              </div>
              <button
                type="button"
                aria-label="Tutup modal bukti transfer"
                onClick={() => setIsProofModalOpen(false)}
                className="text-on-primary hover:bg-on-primary/20 rounded-lg p-1 transition-colors"
              >
                <Icon className="text-[20px]">close</Icon>
              </button>
            </div>

            <form
              className="p-space-lg space-y-space-md"
              onSubmit={handleSubmitProof}
            >
              <div>
                <label className="block font-label-md text-label-md text-on-surface mb-1">
                  Tagihan Yang Dibayarkan
                </label>
                <input
                  type="text"
                  readOnly
                  value="Periode Desember 2024 - Rp 1.850.000"
                  className="w-full px-3 py-2 bg-surface-container-low rounded-xl text-body-md text-on-surface font-semibold focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="proof-bank"
                  className="block font-label-md text-label-md text-on-surface mb-1"
                >
                  Bank Pengirim
                </label>
                <select
                  id="proof-bank"
                  required
                  value={proofBank}
                  onChange={(e) => setProofBank(e.target.value)}
                  className="w-full px-3 py-2 bg-surface-container-lowest border border-outline-variant rounded-xl text-body-md text-on-surface focus:outline-none focus:border-primary"
                >
                  <option value="">Pilih Bank Pengirim Anda</option>
                  <option value="Bank BCA">Bank BCA</option>
                  <option value="Bank Mandiri">Bank Mandiri</option>
                  <option value="Bank BNI">Bank BNI</option>
                  <option value="Bank BRI">Bank BRI</option>
                  <option value="E-Wallet">Bank Lainnya / E-Wallet</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="proof-account"
                  className="block font-label-md text-label-md text-on-surface mb-1"
                >
                  Nama Pemilik Rekening
                </label>
                <input
                  id="proof-account"
                  type="text"
                  required
                  value={proofAccountName}
                  onChange={(e) => setProofAccountName(e.target.value)}
                  placeholder="Contoh: Dimas Setiawan"
                  className="w-full px-3 py-2 bg-surface-container-lowest border border-outline-variant rounded-xl text-body-md text-on-surface focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <span className="block font-label-md text-label-md text-on-surface mb-1">
                  Unggah Struk / Tangkapan Layar (JPG/PNG/PDF)
                </span>
                <button
                  type="button"
                  onClick={() => proofInputRef.current?.click()}
                  className="w-full border-2 border-dashed border-outline-variant rounded-xl p-space-lg text-center bg-surface-container-low/40 hover:bg-surface-container-low transition-colors cursor-pointer"
                >
                  <input
                    ref={proofInputRef}
                    type="file"
                    accept="image/*,.pdf"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setProofFileName(file.name);
                        setProofFile(file);
                      }
                    }}
                  />
                  <Icon className="text-[36px] text-primary mb-1">
                    cloud_upload
                  </Icon>
                  <p className="font-label-md text-label-md text-on-surface font-semibold">
                    {proofFileName
                      ? `Berkas dipilih: ${proofFileName}`
                      : "Klik untuk memilih berkas struk di sini"}
                  </p>
                  <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                    Maksimal ukuran file: 5 MB
                  </p>
                </button>
              </div>

              <div className="flex items-center gap-space-sm pt-space-xs">
                <button
                  type="button"
                  onClick={() => setIsProofModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-surface-container-high text-on-surface font-label-md text-label-md hover:bg-surface-variant transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-primary text-on-primary font-label-md text-label-md hover:bg-primary-container transition-colors shadow-sm"
                >
                  Kirim Bukti
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL 4: PANDUAN PEMBAYARAN VIRTUAL ACCOUNT
          ==================================================================== */}
      {isGuideModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-surface/40 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsGuideModalOpen(false);
          }}
        >
          <div className="bg-surface-container-lowest w-full max-w-lg rounded-2xl shadow-xl overflow-hidden">
            <div className="bg-primary text-on-primary px-space-lg py-space-md flex items-center justify-between">
              <span className="font-label-lg text-label-lg font-bold">
                Panduan Pembayaran BCA Virtual Account
              </span>
              <button
                type="button"
                aria-label="Tutup panduan"
                onClick={() => setIsGuideModalOpen(false)}
                className="text-on-primary hover:bg-on-primary/20 rounded-lg p-1 transition-colors"
              >
                <Icon className="text-[20px]">close</Icon>
              </button>
            </div>
            <div className="p-space-lg space-y-space-md font-body-md text-body-md text-on-surface">
              <div className="space-y-1">
                <h4 className="font-semibold text-primary">
                  Melalui BCA Mobile (m-BCA):
                </h4>
                <ol className="list-decimal list-inside space-y-1 text-on-surface-variant text-body-sm">
                  <li>
                    Buka aplikasi m-BCA dan pilih menu{" "}
                    <strong>m-Transfer</strong>.
                  </li>
                  <li>
                    Pilih opsi <strong>BCA Virtual Account</strong>.
                  </li>
                  <li>
                    Masukkan nomor VA:{" "}
                    <code className="bg-surface-container-high px-1 py-0.5 rounded text-primary font-bold">
                      89201940023401
                    </code>
                    .
                  </li>
                  <li>
                    Pastikan nama tagihan muncul: <strong>KOSTHUB - A01</strong>{" "}
                    dan nominal <strong>Rp 1.850.000</strong>.
                  </li>
                  <li>Masukkan PIN m-BCA dan selesaikan transaksi.</li>
                </ol>
              </div>
              <button
                type="button"
                onClick={() => setIsGuideModalOpen(false)}
                className="w-full bg-surface-container-high text-on-surface font-label-md text-label-md py-2.5 rounded-xl hover:bg-surface-variant transition-colors mt-space-md"
              >
                Tutup Panduan
              </button>
            </div>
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
