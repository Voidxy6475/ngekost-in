import Icon from "./Icon";

/**
 * Komponen Footer
 * Menampilkan bagian footer utama aplikasi KostHub (brand, tautan eksplorasi,
 * layanan penghuni, kontak operasional, dan informasi hak cipta) yang digunakan
 * bersama oleh halaman beranda dan halaman profil penghuni.
 */
export default function Footer({ onNavigate }) {
  // Pembantu navigasi tautan agar dapat berpindah halaman maupun menggulir ke section
  function handleLinkClick(event, targetPage, sectionHref) {
    if (!onNavigate) return;
    event.preventDefault();
    onNavigate(targetPage, sectionHref);
  }

  return (
    <footer id="portal" className="bg-[#eff4ff] text-on-surface">
      <div className="mx-auto max-w-7xl px-5 py-14 lg:px-8">
        {/* Bagian Atas Footer: 4 Kolom Informasi */}
        <div className="grid gap-10 border-b border-slate-200 pb-10 md:grid-cols-4">
          {/* Kolom 1: Brand & Deskripsi Singkat */}
          <div>
            <a
              href="#beranda"
              onClick={(e) => handleLinkClick(e, "beranda", "#beranda")}
              className="flex items-center gap-3 text-2xl font-bold text-[#00685f]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#00685f] text-white">
                <Icon>apartment</Icon>
              </span>
              KostHub
            </a>
            <p className="mt-5 text-sm leading-7 text-slate-600">
              Solusi platform manajemen hunian sewa, kos-kosan, dan apartemen
              modern di Indonesia dengan pembukuan cerdas dan layanan terpadu.
            </p>
          </div>

          {/* Kolom 2: Tautan Eksplorasi */}
          <div>
            <h4 className="mb-5 font-bold text-slate-900">Jelajahi</h4>
            <ul className="space-y-3 text-sm text-slate-600">
              <li>
                <a
                  href="#beranda"
                  onClick={(e) => handleLinkClick(e, "beranda", "#beranda")}
                  className="hover:text-[#00685f]"
                >
                  Tentang Kami
                </a>
              </li>
              <li>
                <a
                  href="#katalog"
                  onClick={(e) => handleLinkClick(e, "katalog")}
                  className="hover:text-[#00685f]"
                >
                  Katalog Kamar
                </a>
              </li>
              <li>
                <a
                  href="#katalog"
                  onClick={(e) => handleLinkClick(e, "katalog")}
                  className="hover:text-[#00685f]"
                >
                  Alur Pemesanan
                </a>
              </li>
              <li>
                <a
                  href="#register"
                  onClick={(e) => handleLinkClick(e, "register")}
                  className="hover:text-[#00685f]"
                >
                  Mitra Pemilik Kost
                </a>
              </li>
            </ul>
          </div>

          {/* Kolom 3: Layanan Penghuni */}
          <div id="tagihan">
            <h4 className="mb-5 font-bold text-slate-900">Layanan Penghuni</h4>
            <ul className="space-y-3 text-sm text-slate-600">
              <li>
                <a
                  href="#portal-penghuni"
                  onClick={(e) => handleLinkClick(e, "profil")}
                  className="hover:text-[#00685f]"
                >
                  Portal Penghuni
                </a>
              </li>
              <li>
                <a
                  href="#tagihan"
                  onClick={(e) => handleLinkClick(e, "tagihan")}
                  className="hover:text-[#00685f]"
                >
                  Pembayaran Sewa
                </a>
              </li>
              <li>
                <a
                  href="#layanan"
                  onClick={(e) => handleLinkClick(e, "layanan")}
                  className="hover:text-[#00685f]"
                >
                  Pusat Bantuan &amp; Servis
                </a>
              </li>
            </ul>
          </div>

          {/* Kolom 4: Kontak Operasional */}
          <div>
            <h4 className="mb-5 font-bold text-slate-900">
              Kontak Operasional
            </h4>
            <p className="text-sm text-slate-600">
              Senin - Minggu: 08.00 - 21.00 WIB
            </p>
            <a
              href="mailto:support@kosthub.id"
              className="mt-3 block font-bold text-[#00685f]"
            >
              support@kosthub.id
            </a>
            <p className="mt-3 text-sm text-slate-600">
              Jakarta Selatan, DKI Jakarta
            </p>
          </div>
        </div>

        {/* Bagian Bawah Footer: Hak Cipta & Kebijakan */}
        <div className="flex flex-col items-center justify-between gap-4 pt-8 text-center text-xs text-slate-500 md:flex-row md:text-left">
          <p>© 2025 KostHub Platform. Seluruh hak cipta dilindungi.</p>
          <div className="flex flex-wrap justify-center gap-5">
            <span>Kebijakan Privasi</span>
            <span>Syarat &amp; Ketentuan</span>
            <span>Standar Operasional</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
