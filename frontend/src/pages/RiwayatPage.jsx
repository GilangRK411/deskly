import { useCallback, useEffect, useRef, useState } from 'react';
import { History, Download, CalendarOff, Search } from 'lucide-react';
import dayjs from 'dayjs';
import DashboardLayout from '../components/layout/DashboardLayout.jsx';
import Card, { CardHeader } from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import Select from '../components/ui/Select.jsx';
import StatusBadge from '../components/ui/StatusBadge.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import { PhotoThumb } from '../components/features/PhotoLightbox.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { attendanceApi } from '../api/index.js';
import { getErrorMessage } from '../api/client.js';
import { jamStr, tanggalStr, durasiStr, opsiBulan } from '../utils/format.js';

const FILTER_STATUS = [
  { value: '', label: 'Semua Status' },
  { value: 'tepat_waktu', label: 'Tepat Waktu' },
  { value: 'terlambat', label: 'Terlambat' },
];

export default function RiwayatPage() {
  const toast = useToast();
  const [bulan, setBulan] = useState(dayjs().format('YYYY-MM'));
  const [status, setStatus] = useState('');
  const [data, setData] = useState({ items: [], total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [halaman, setHalaman] = useState(1);
  const reqSeq = useRef(0); // penanda request terbaru (cegah respons basi menimpa data baru)

  const muat = useCallback(async () => {
    const seq = ++reqSeq.current;
    setLoading(true);
    try {
      const res = await attendanceApi.history({ month: bulan, page: halaman, limit: 10 });
      if (seq !== reqSeq.current) return; // sudah ada filter lebih baru - abaikan respons lama
      // filter status di sisi klien (jumlah data per halaman kecil)
      let items = res.data.items || [];
      if (status) items = items.filter((i) => i.status === status);
      setData({ ...res.data, items });
    } catch (err) {
      if (seq === reqSeq.current) toast.error(getErrorMessage(err));
    } finally {
      if (seq === reqSeq.current) setLoading(false);
    }
  }, [bulan, halaman, status, toast]);

  useEffect(() => {
    muat();
  }, [muat]);

  useEffect(() => {
    setHalaman(1);
  }, [bulan, status]);

  /** Export CSV dari data yang sedang difilter */
  const exportCsv = async () => {
    try {
      // ambil semua data bulan terpilih (tanpa pagination) untuk export
      const res = await attendanceApi.history({ month: bulan, page: 1, limit: 50 });
      let rows = res.data.items || [];
      if (status) rows = rows.filter((i) => i.status === status);
      if (!rows.length) {
        toast.error('Tidak ada data untuk diekspor');
        return;
      }
      const kepala = ['Tanggal', 'Jam Masuk', 'Jam Pulang', 'Durasi (menit)', 'Status', 'Catatan Masuk', 'Catatan Pulang'];
      const isi = rows.map((r) => [
        r.workDate,
        jamStr(r.clockIn),
        jamStr(r.clockOut),
        r.workDuration ?? '',
        r.status === 'tepat_waktu' ? 'Tepat Waktu' : 'Terlambat',
        (r.noteIn || '').replace(/;/g, ','),
        (r.noteOut || '').replace(/;/g, ','),
      ]);
      const csv = [kepala, ...isi].map((l) => l.join(';')).join('\n');
      const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `riwayat-absensi-${bulan}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Berhasil mengekspor ${rows.length} baris riwayat`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <DashboardLayout title="Riwayat Absensi" subtitle="Rekapitulasi kehadiran Anda per bulan">
      <Card>
        <CardHeader
          title="Daftar Absensi"
          subtitle={data.total ? `${data.total} data pada filter ini` : ''}
          action={
            <div className="flex flex-wrap items-center gap-2.5">
              <Select
                value={bulan}
                onChange={(e) => setBulan(e.target.value)}
                options={opsiBulan()}
                className="w-40"
              />
              <Select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                options={FILTER_STATUS}
                className="w-36"
              />
              <Button variant="secondary" size="md" icon={Download} onClick={exportCsv}>
                <span className="hidden sm:inline">Export CSV</span>
              </Button>
            </div>
          }
        />

        {loading ? (
          <div className="flex h-56 items-center justify-center">
            <Spinner size={26} />
          </div>
        ) : data.items.length === 0 ? (
          <EmptyState
            icon={CalendarOff}
            title="Tidak ada data absensi"
            description="Belum ada riwayat pada bulan/filter yang dipilih. Coba ganti bulan atau reset filter."
            action={
              <Button variant="secondary" size="sm" icon={Search} onClick={() => { setBulan(dayjs().format('YYYY-MM')); setStatus(''); }}>
                Reset Filter
              </Button>
            }
          />
        ) : (
          <>
            {/* tabel (desktop) */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-left text-[11px] uppercase tracking-wide text-slate-400">
                    <th className="px-5 py-3 font-bold">Tanggal</th>
                    <th className="px-3 py-3 font-bold">Masuk</th>
                    <th className="px-3 py-3 font-bold">Pulang</th>
                    <th className="px-3 py-3 font-bold">Durasi</th>
                    <th className="px-3 py-3 font-bold">Status</th>
                    <th className="px-3 py-3 font-bold">Foto</th>
                    <th className="px-5 py-3 font-bold">Catatan</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((r) => (
                    <tr key={r.id} className="border-b border-slate-50 align-top last:border-0 hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-slate-700">{tanggalStr(r.workDate, true)}</td>
                      <td className="tabular-nums whitespace-nowrap px-3 py-3.5 text-slate-600">{jamStr(r.clockIn)}</td>
                      <td className="tabular-nums whitespace-nowrap px-3 py-3.5 text-slate-600">{jamStr(r.clockOut)}</td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-slate-600">{durasiStr(r.workDuration)}</td>
                      <td className="px-3 py-3.5"><StatusBadge status={r.status} lateMinutes={r.lateMinutes} /></td>
                      <td className="px-3 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <PhotoThumb src={r.clockInPhoto} caption={`Masuk ${tanggalStr(r.workDate, true)}`} />
                          <PhotoThumb src={r.clockOutPhoto} caption={`Pulang ${tanggalStr(r.workDate, true)}`} />
                        </div>
                      </td>
                      <td className="max-w-[180px] px-5 py-3.5 text-xs leading-relaxed text-slate-500">
                        {r.noteIn && <p>▸ {r.noteIn}</p>}
                        {r.noteOut && <p className="mt-0.5">◂ {r.noteOut}</p>}
                        {!r.noteIn && !r.noteOut && <span className="text-slate-300">-</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* kartu (mobile) */}
            <div className="divide-y divide-slate-100 md:hidden">
              {data.items.map((r) => (
                <div key={r.id} className="px-5 py-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-slate-700">{tanggalStr(r.workDate, true)}</p>
                    <StatusBadge status={r.status} lateMinutes={r.lateMinutes} />
                  </div>
                  <div className="mt-2 flex items-center gap-4 text-xs text-slate-600">
                    <span>Masuk <b className="tabular-nums">{jamStr(r.clockIn)}</b></span>
                    <span>Pulang <b className="tabular-nums">{jamStr(r.clockOut)}</b></span>
                    <span>{durasiStr(r.workDuration)}</span>
                  </div>
                  <div className="mt-2 flex items-center gap-1.5">
                    <PhotoThumb src={r.clockInPhoto} caption={`Masuk ${tanggalStr(r.workDate, true)}`} size="sm" />
                    <PhotoThumb src={r.clockOutPhoto} caption={`Pulang ${tanggalStr(r.workDate, true)}`} size="sm" />
                    {(r.noteIn || r.noteOut) && (
                      <p className="ml-1 truncate text-[11px] text-slate-400">{r.noteIn || r.noteOut}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              total={data.total}
              onChange={setHalaman}
            />
          </>
        )}
      </Card>
    </DashboardLayout>
  );
}
