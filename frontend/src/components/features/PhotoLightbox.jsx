import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, ZoomIn } from 'lucide-react';

/**
 * GlobalLightbox - listener event 'buka-lightbox' dari <PhotoThumb/>,
 * dipasang sekali di DashboardLayout.
 */
export function GlobalLightbox() {
  const [state, setState] = useState(null);

  useEffect(() => {
    const handler = (e) => setState(e.detail);
    window.addEventListener('buka-lightbox', handler);
    return () => window.removeEventListener('buka-lightbox', handler);
  }, []);

  return <PhotoLightbox open={!!state} src={state?.src} caption={state?.caption} onClose={() => setState(null)} />;
}

/**
 * PhotoLightbox - perbesar foto absensi (klik thumbnail).
 * Bisa dipakai langsung sebagai tombol via <PhotoThumb/>.
 */
export function PhotoLightbox({ open, src, caption, onClose }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[95] flex items-center justify-center p-4 sm:p-8" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      <div className="relative z-10 max-h-full w-full max-w-2xl animate-slide-up">
        <button
          onClick={onClose}
          className="absolute -top-11 right-0 rounded-lg bg-white/10 p-2 text-white transition hover:bg-white/20"
          aria-label="Tutup"
        >
          <X size={20} />
        </button>
        {src && (
          <img src={src} alt={caption || 'Foto absensi'} className="max-h-[78vh] w-full rounded-2xl object-contain shadow-2xl" />
        )}
        {caption && (
          <p className="mt-3 text-center text-xs font-medium text-slate-300">{caption}</p>
        )}
      </div>
    </div>,
    document.body,
  );
}

/** Thumbnail foto kecil dengan efek hover perbesar */
export function PhotoThumb({ src, caption, size = 'md' }) {
  if (!src) {
    return (
      <div className={`flex items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-slate-300 ${size === 'md' ? 'h-10 w-10' : 'h-9 w-9'}`}>
        <ZoomIn size={14} />
      </div>
    );
  }
  return (
    <button
      onClick={() => {
        const e = new CustomEvent('buka-lightbox', { detail: { src: `/uploads/${src}`, caption } });
        window.dispatchEvent(e);
      }}
      className={`group relative overflow-hidden rounded-lg border border-slate-200 transition hover:border-brand-400 hover:shadow-card-hover ${size === 'md' ? 'h-10 w-10' : 'h-9 w-9'}`}
      title={caption}
    >
      <img src={`/uploads/${src}`} alt={caption || 'Foto absensi'} className="h-full w-full object-cover" loading="lazy" />
      <span className="absolute inset-0 hidden items-center justify-center bg-slate-900/45 text-white group-hover:flex">
        <ZoomIn size={14} />
      </span>
    </button>
  );
}
