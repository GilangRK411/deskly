import { STATUS } from '../../utils/format.js';

/**
 * Badge - label status kecil dengan warna.
 * kind: 'tepat_waktu' | 'terlambat' | 'belum' | 'bekerja' | 'selesai' | custom
 */
export default function Badge({ kind, color, dot, children, className = '' }) {
  const cfg = STATUS[kind] || { label: kind, color: color || 'bg-slate-100 text-slate-600', dot: dot || 'bg-slate-400' };
  const text = children ?? cfg.label;
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ${cfg.color} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {text}
    </span>
  );
}
