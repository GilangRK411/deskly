/**
 * LogoMark - monogram "D" Deskly.
 * Identitas visual aplikasi: kotak solid indigo korporat + huruf D putih.
 */
export default function LogoMark({ size = 40, radius = 12, className = '' }) {
  const iconSize = Math.round(size * 0.56);
  return (
    <div
      className={`flex shrink-0 items-center justify-center bg-brand-600 ${className}`}
      style={{ width: size, height: size, borderRadius: radius }}
    >
      <svg viewBox="0 0 24 24" fill="white" style={{ width: iconSize, height: iconSize }}>
        <path d="M6 4h6.4c4.42 0 8 3.58 8 8s-3.58 8-8 8H6V4zm3.2 3v10h3.2a5 5 0 0 0 0-10H9.2z" />
      </svg>
    </div>
  );
}
