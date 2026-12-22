/**
 * Komponen CardKatalogProduk
 * Menampilkan satu kartu unit kamar pada halaman katalog produk lengkap dengan:
 * - Foto kamar & lencana status ketersediaan serta posisi lantai
 * - Dimensi, tipe penghuni, nama unit, dan daftar fasilitas singkat
 * - Harga sewa bulanan
 * - Tombol aksi "Pesan Sekarang" / "Waiting List" serta "Survey Unit" / "Survey Virtual"
 *
 * Props:
 * - unit: objek data kamar dari CATALOG_UNITS
 * - onOrder: callback saat tombol "Pesan Sekarang" diklik (membuka Detail Pemesanan)
 * - onWaitingList: callback saat tombol "Waiting List" diklik pada unit terisi
 * - onSurvey: callback saat tombol Survey Unit / Survey Virtual diklik
 */
export default function CardKatalogProduk({
  unit,
  onOrder,
  onWaitingList,
  onSurvey,
}) {
  return (
    <article className="bg-surface-container-lowest rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col group">
      {/* Bagian Atas Kartu: Gambar Unit & Badge Status */}
      <div className="relative h-52 overflow-hidden bg-surface-container">
        <img
          src={unit.image}
          alt={unit.title}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />

        {/* Lencana Status Ketersediaan (Tersedia Segera / Terisi) */}
        {unit.available ? (
          <div className="absolute top-3 left-3 bg-secondary-container/95 text-on-secondary-container font-label-sm text-label-sm px-2.5 py-1 rounded-full flex items-center gap-1.5 shadow-sm backdrop-blur-sm">
            <span className="w-2 h-2 rounded-full bg-secondary animate-ping" />
            Tersedia Segera
          </div>
        ) : (
          <div className="absolute top-3 left-3 bg-surface-container-highest/95 text-on-surface-variant font-label-sm text-label-sm px-2.5 py-1 rounded-full flex items-center gap-1.5 shadow-sm backdrop-blur-sm">
            <span className="w-2 h-2 rounded-full bg-outline" />
            Terisi (Siap Booking bln depan)
          </div>
        )}

        {/* Lencana Posisi Lantai */}
        <div className="absolute top-3 right-3 bg-surface-container-lowest/90 backdrop-blur-md px-2.5 py-1 rounded-full font-label-sm text-label-sm text-on-surface shadow-sm">
          {unit.floor}
        </div>
      </div>

      {/* Bagian Isi & Footer Kartu */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        {/* Informasi Dimensi, Tipe Penghuni, Judul Unit, & Tag Fasilitas */}
        <div>
          <div className="flex items-center justify-between text-on-surface-variant font-body-sm text-body-sm mb-1">
            <span>{unit.dimension}</span>
            <span className="font-label-md text-label-md text-primary">
              {unit.type}
            </span>
          </div>

          <h4 className="font-headline-sm text-headline-sm text-on-surface group-hover:text-primary transition-colors">
            {unit.title}
          </h4>

          {/* Daftar Tag Fasilitas Unggulan */}
          <div className="flex flex-wrap gap-1.5 mt-3">
            {unit.tags.map((tag) => (
              <span
                key={tag}
                className="px-2 py-0.5 rounded-md bg-surface-container font-label-sm text-label-sm text-on-surface-variant"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        {/* Bagian Harga & Tombol Aksi */}
        <div className="pt-3">
          <div className="mb-4">
            <span className="font-label-sm text-label-sm text-on-surface-variant block">
              Harga Sewa Bulanan
            </span>
            <div className="flex items-baseline gap-1">
              <span className="font-headline-md text-headline-md font-bold text-on-surface">
                Rp {unit.price.toLocaleString("id-ID")}
              </span>
              <span className="font-body-sm text-body-sm text-on-surface-variant">
                /bln
              </span>
            </div>
          </div>

          {/* Tombol Aksi Utama & Survey */}
          <div className="grid grid-cols-2 gap-2">
            {unit.available ? (
              <button
                type="button"
                onClick={() => onOrder?.(unit)}
                className="bg-primary text-on-primary hover:bg-primary-container font-label-md text-label-md py-2.5 rounded-xl transition-all shadow-sm text-center"
              >
                Pesan Sekarang
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onWaitingList?.(unit)}
                className="bg-surface-container-high text-on-surface-variant hover:bg-primary hover:text-on-primary font-label-md text-label-md py-2.5 rounded-xl transition-all shadow-sm text-center"
              >
                Waiting List
              </button>
            )}

            <button
              type="button"
              onClick={() => onSurvey?.(unit.title)}
              className="bg-surface-container-low hover:bg-surface-container-high text-on-surface font-label-md text-label-md py-2.5 rounded-xl transition-colors text-center"
            >
              {unit.available ? "Survey Unit" : "Survey Virtual"}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
