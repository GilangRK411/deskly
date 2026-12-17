import { Menu } from 'lucide-react';
import { useClock } from '../../hooks/useClock.js';

/**
 * Topbar - judul halaman di kiri, jam live WIB di kanan.
 */
export default function Topbar({ title, subtitle, onMenuClick }) {
  const { time, dateShort } = useClock();

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-200/80 bg-slate-100/85 px-4 py-3.5 backdrop-blur-md sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-200/70 lg:hidden"
          aria-label="Buka menu"
        >
          <Menu size={20} />
        </button>
        <div>
          <h1 className="text-base font-bold text-slate-900 sm:text-lg">{title}</h1>
          {subtitle && <p className="hidden text-xs text-slate-500 sm:block">{subtitle}</p>}
        </div>
      </div>

      {/* jam live */}
      <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 shadow-card">
        <div className="flex h-2 w-2">
          <span className="relative inline-flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
        </div>
        <div className="leading-tight">
          <p className="tabular-nums text-sm font-extrabold text-slate-800">{time} <span className="text-[10px] font-semibold text-slate-400">WIB</span></p>
          <p className="text-[10.5px] font-medium text-slate-400">{dateShort}</p>
        </div>
      </div>
    </header>
  );
}
