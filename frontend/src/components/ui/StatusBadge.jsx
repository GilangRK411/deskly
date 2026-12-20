import Badge from './Badge.jsx';
import { terlambatStr, durasiStr } from '../../utils/format.js';

/**
 * StatusBadge - badge status absensi dengan keterangan ringkas
 * keterlambatan (berapa menit) bila status terlambat.
 *
 * Teks badge tetap satu baris ringkas, mis. "Terlambat 15 mnt"
 * atau "Terlambat 1 j 35 m"; rincian lengkap ada di tooltip
 * (atribut title) agar tidak merusak tata letak tabel.
 *
 * props: status ('tepat_waktu' | 'terlambat' | null), lateMinutes (number | null)
 */
export default function StatusBadge({ status, lateMinutes, className = '' }) {
  if (status === 'terlambat') {
    const ringkas = terlambatStr(lateMinutes);
    return (
      <Badge
        kind="terlambat"
        title={ringkas ? `Terlambat ${durasiStr(lateMinutes)} dari jam masuk 08:00 WIB` : undefined}
        className={className}
      >
        {ringkas ? `Terlambat ${ringkas}` : undefined}
      </Badge>
    );
  }
  return <Badge kind={status || 'belum'} className={className} />;
}
