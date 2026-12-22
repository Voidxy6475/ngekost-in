/**
 * Komponen Icon
 * Pembungkus ikon Google Material Symbols Outlined agar konsisten
 * dan mudah dikustomisasi ukurannya melalui prop className.
 */
export default function Icon({ children, className = "" }) {
  return (
    <span className={`material-symbols-outlined ${className}`}>
      {children}
    </span>
  );
}
