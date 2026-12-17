/** Spinner - indikator loading inline */
export default function Spinner({ size = 20, className = '' }) {
  return (
    <div
      className={`inline-block animate-spin rounded-full border-[2.5px] border-slate-200 border-t-brand-600 ${className}`}
      style={{ width: size, height: size }}
      role="status"
      aria-label="Memuat"
    />
  );
}

/** LoadingPage - spinner besar di tengah layar (dipakai saat cek sesi) */
export function LoadingPage({ label = 'Memuat...' }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-100">
      <Spinner size={38} />
      <p className="text-sm font-medium text-slate-500">{label}</p>
    </div>
  );
}
