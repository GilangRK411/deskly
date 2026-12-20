import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import id from 'dayjs/locale/id';

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.locale('id');

/** Kumpulan util format & label yang dipakai lintas halaman */

/** "2026-12-15 07:52:14" -> "07:52:14" */
export function jamStr(dt) {
  if (!dt) return '-';
  return dayjs(dt).format('HH:mm:ss');
}

/** "2026-12-15" -> "Senin, 15 Des 2026" */
export function tanggalStr(tgl, panjang = false) {
  if (!tgl) return '-';
  return dayjs(tgl).format(panjang ? 'dddd, D MMMM YYYY' : 'ddd, D MMM YYYY');
}

/** menit -> "7 jam 32 menit" */
export function durasiStr(menit) {
  if (menit == null || isNaN(menit)) return '-';
  const m = Math.max(0, Math.round(menit));
  const j = Math.floor(m / 60);
  const sisa = m % 60;
  if (j === 0) return `${sisa} menit`;
  if (sisa === 0) return `${j} jam`;
  return `${j} jam ${sisa} menit`;
}

/** menit -> "7,5 jam" */
export function jamDesimal(menit) {
  if (menit == null || isNaN(menit)) return '0';
  return (menit / 60).toLocaleString('id-ID', { maximumFractionDigits: 1 });
}

/**
 * menit keterlambatan -> keterangan ringkas untuk badge,
 * mis. 15 -> "15 mnt", 60 -> "1 j", 95 -> "1 j 35 m".
 * Mengembalikan string kosong bila menit tidak valid.
 */
export function terlambatStr(menit) {
  if (menit == null || isNaN(menit) || menit < 1) return '';
  const m = Math.round(menit);
  const j = Math.floor(m / 60);
  const sisa = m % 60;
  if (j === 0) return `${sisa} mnt`;
  if (sisa === 0) return `${j} j`;
  return `${j} j ${sisa} m`;
}

/** inisial nama untuk avatar, mis. "Budi Santoso" -> "BS" */
export function inisial(nama) {
  if (!nama) return '?';
  return nama
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((k) => k[0].toUpperCase())
    .join('');
}

/** sapaan sesuai jam WIB */
export function sapaan() {
  const h = dayjs().tz('Asia/Jakarta').hour();
  if (h < 11) return 'Selamat pagi';
  if (h < 15) return 'Selamat siang';
  if (h < 19) return 'Selamat sore';
  return 'Selamat malam';
}

/** info lengkap status absensi untuk badge */
export const STATUS = {
  tepat_waktu: { label: 'Tepat Waktu', color: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500' },
  terlambat: { label: 'Terlambat', color: 'bg-amber-100 text-amber-700', dot: 'bg-amber-500' },
  belum: { label: 'Belum Absen', color: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400' },
  bekerja: { label: 'Sedang Bekerja', color: 'bg-sky-100 text-sky-700', dot: 'bg-sky-500' },
  selesai: { label: 'Selesai', color: 'bg-indigo-100 text-indigo-700', dot: 'bg-indigo-500' },
};

/** bulan pilihan untuk filter: 6 bulan terakhir (YYYY-MM) */
export function opsiBulan() {
  const list = [];
  const now = dayjs();
  for (let i = 0; i < 6; i++) {
    const d = now.subtract(i, 'month');
    list.push({ value: d.format('YYYY-MM'), label: d.format('MMMM YYYY') });
  }
  return list;
}
