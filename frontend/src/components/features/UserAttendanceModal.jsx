import { useCallback, useEffect, useRef, useState } from 'react';
import dayjs from 'dayjs';
import { CalendarRange, Eye } from 'lucide-react';
import Modal from '../ui/Modal.jsx';
import Select from '../ui/Select.jsx';
import StatusBadge from '../ui/StatusBadge.jsx';
import EmptyState from '../ui/EmptyState.jsx';
import Spinner from '../ui/Spinner.jsx';
import Pagination from '../ui/Pagination.jsx';
import Avatar from '../ui/Avatar.jsx';
import { PhotoThumb } from './PhotoLightbox.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { adminApi } from '../../api/index.js';
import { getErrorMessage } from '../../api/client.js';
import { jamStr, tanggalStr, durasiStr, opsiBulan } from '../../utils/format.js';

/**
 * UserAttendanceModal - riwayat absensi LENGKAP satu karyawan (admin HRD).
 * Bersifat VIEW ONLY: admin dapat memeriksa catatan & foto bukti, tetapi
 * tidak dapat mengubah maupun menghapus data absensi karyawan.
 *
 * props: user = { id, fullName, jabatan?, divisi?, nip? }, open, onClose
 */
export default function UserAttendanceModal({ user, open, onClose }) {
  const toast = useToast();
  const [bulan, setBulan] = useState(dayjs().format('YYYY-MM'));
  const [halaman, setHalaman] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const reqSeq = useRef(0); // penanda request terbaru (cegah respons basi menimpa data baru)

  const muat = useCallback(async () => {
    if (!open || !user?.id) return;
    const seq = ++reqSeq.current;
    setLoading(true);
    try {
      const res = await adminApi.userAttendances(user.id, {
        month: bulan,
        page: halaman,
        limit: 10,
      });
      if (seq !== reqSeq.current) return; // sudah ada filter lebih baru - abaikan respons lama
      setData(res.data);
    } catch (err) {
      if (seq === reqSeq.current) toast.error(getErrorMessage(err));
    } finally {
      if (seq === reqSeq.current) setLoading(false);
    }
  }, [open, user, bulan, halaman, toast]);

  useEffect(() => {
    muat();
  }, [muat]);

  // reset ke halaman 1 saat ganti bulan / ganti karyawan
  useEffect(() => {
    setHalaman(1);
  }, [bulan, user?.id]);

  const ringkasan = data?.summary || { hadir: 0, tepatWaktu: 0, terlambat: 0, totalMenit: 0 };

  return (
    <Modal
      open={open && !!user}
      onClose={onClose}
      title="Riwayat Absensi Karyawan"
      subtitle={user ? `${user.fullName}${user.jabatan ? ` — ${user.jabatan}` : ''}${user.divisi ? ` · ${user.divisi}` : ''}` : ''}
      size="lg"
    >
      {user && (
        <div>
          {/* identitas + filter bulan */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Avatar nama={user.fullName} size="md" />
              <div className="min-w-0">
                <p className="font-bold text-slate-800">{user.fullName}</p>
                <p className="text-[11px] text-slate-400">
                  {user.nip ? `NIP ${user.nip}` : `ID #${user.id}`}
                </p>
              </div>
            </div>
            <Select
              value={bulan}
              onChange={(e) => setBulan(e.target.value)}
              options={opsiBulan()}
              className="w-44"
            />
          </div>

          {/* ringkasan bulan terpilih */}
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-center">
              <p className="text-lg font-extrabold text-slate-800">{ringkasan.hadir}</p>
              <p className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-400">Hari Hadir</p>
            </div>
            <div className="rounded-xl bg-emerald-50 px-3.5 py-2.5 text-center">
              <p className="text-lg font-extrabold text-emerald-700">{ringkasan.tepatWaktu}</p>
              <p className="text-[10.5px] font-semibold uppercase tracking-wide text-emerald-600/80">Tepat Waktu</p>
            </div>
            <div className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-center">
              <p className="text-lg font-extrabold text-rose-700">{ringkasan.terlambat}</p>
              <p className="text-[10.5px] font-semibold uppercase tracking-wide text-rose-500/80">Terlambat</p>
            </div>
            <div className="rounded-xl bg-sky-50 px-3.5 py-2.5 text-center">
              <p className="text-lg font-extrabold text-sky-700">{durasiStr(ringkasan.totalMenit)}</p>
              <p className="text-[10.5px] font-semibold uppercase tracking-wide text-sky-600/80">Total Jam Kerja</p>
            </div>
          </div>

          {/* tabel riwayat */}
          <div className="mt-4">
            {loading ? (
              <div className="flex h-40 items-center justify-center">
                <Spinner size={26} />
              </div>
            ) : !data?.items?.length ? (
              <EmptyState
                icon={CalendarRange}
                title="Tidak ada absensi"
                description={`Tidak ditemukan data absensi pada bulan ini.`}
              />
            ) : (
              <>
                <div className="overflow-x-auto rounded-xl border border-slate-100">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/60 text-left text-[11px] uppercase tracking-wide text-slate-400">
                        <th className="px-3.5 py-2.5 font-bold">Tanggal</th>
                        <th className="px-3 py-2.5 font-bold">Masuk</th>
                        <th className="px-3 py-2.5 font-bold">Pulang</th>
                        <th className="px-3 py-2.5 font-bold">Durasi</th>
                        <th className="px-3 py-2.5 font-bold">Status</th>
                        <th className="px-3.5 py-2.5 font-bold">Foto Bukti</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.items.map((r) => (
                        <tr key={r.id} className="border-b border-slate-50 last:border-0">
                          <td className="whitespace-nowrap px-3.5 py-2.5 font-semibold text-slate-700">{tanggalStr(r.workDate)}</td>
                          <td className="tabular-nums whitespace-nowrap px-3 py-2.5 text-slate-600">{jamStr(r.clockIn)}</td>
                          <td className="tabular-nums whitespace-nowrap px-3 py-2.5 text-slate-600">{jamStr(r.clockOut)}</td>
                          <td className="whitespace-nowrap px-3 py-2.5 text-slate-600">{durasiStr(r.workDuration)}</td>
                          <td className="px-3 py-2.5"><StatusBadge status={r.status} lateMinutes={r.lateMinutes} /></td>
                          <td className="px-3.5 py-2.5">
                            <div className="flex items-center gap-1.5">
                              <PhotoThumb src={r.clockInPhoto} caption={`${user.fullName} — masuk`} size="sm" />
                              <PhotoThumb src={r.clockOutPhoto} caption={`${user.fullName} — pulang`} size="sm" />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onChange={setHalaman} />
              </>
            )}
          </div>

          <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[11px] text-slate-400">
            <Eye size={12} /> Data absensi bersifat lihat-saja (view only) — admin HRD tidak dapat mengubahnya.
          </p>
        </div>
      )}
    </Modal>
  );
}
