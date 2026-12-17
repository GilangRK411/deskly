import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Pagination - navigasi halaman tabel.
 */
export default function Pagination({ page, totalPages, total, onChange }) {
  if (!totalPages || totalPages <= 1) {
    return total != null ? (
      <p className="px-5 py-3 text-xs text-slate-400">Total {total} data</p>
    ) : null;
  }

  const tombol = [];
  const add = (p, label, disabled = false) =>
    tombol.push(
      <button
        key={`${p}-${label}`}
        onClick={() => !disabled && onChange(p)}
        disabled={disabled}
        className={`h-8 min-w-[2rem] rounded-lg px-2 text-xs font-bold transition ${
          p === page
            ? 'bg-brand-600 text-white shadow-sm'
            : disabled
              ? 'cursor-not-allowed text-slate-300'
              : 'text-slate-600 hover:bg-slate-100'
        }`}
      >
        {label}
      </button>,
    );

  add(page - 1, <ChevronLeft size={15} />, page <= 1);

  // nomor halaman: tampil maksimal 5 dengan elipsis
  let start = Math.max(1, page - 2);
  const end = Math.min(totalPages, start + 4);
  start = Math.max(1, end - 4);
  if (start > 1) add(1, '1');
  if (start > 2) tombol.push(<span key="e1" className="px-1 text-xs text-slate-400">…</span>);
  for (let p = start; p <= end; p++) add(p, String(p));
  if (end < totalPages - 1) tombol.push(<span key="e2" className="px-1 text-xs text-slate-400">…</span>);
  if (end < totalPages) add(totalPages, String(totalPages));

  add(page + 1, <ChevronRight size={15} />, page >= totalPages);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-5 py-3">
      <p className="text-xs text-slate-400">
        Halaman {page} dari {totalPages} · {total} data
      </p>
      <div className="flex items-center gap-1">{tombol}</div>
    </div>
  );
}
