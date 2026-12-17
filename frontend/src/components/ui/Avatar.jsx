import { inisial } from '../../utils/format.js';

/**
 * Avatar - lingkaran inisial nama dengan warna otomatis dari nama.
 * Ukuran: sm (32px) | md (40px) | lg (56px) | xl (72px)
 */
const SIZES = {
  sm: 'h-8 w-8 text-[11px]',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-lg',
  xl: 'h-18 w-18 text-2xl',
};

const PALET = [
  'bg-indigo-100 text-indigo-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
  'bg-sky-100 text-sky-700',
  'bg-rose-100 text-rose-700',
  'bg-violet-100 text-violet-700',
];

export default function Avatar({ nama, size = 'md', className = '' }) {
  const idx = (nama || '').split('').reduce((a, c) => a + c.charCodeAt(0), 0) % PALET.length;
  return (
    <div
      className={`flex shrink-0 select-none items-center justify-center rounded-full font-extrabold ${SIZES[size]} ${PALET[idx]} ${className}`}
      title={nama}
    >
      {inisial(nama)}
    </div>
  );
}
