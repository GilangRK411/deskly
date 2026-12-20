import { useCallback, useEffect, useState } from 'react';
import {
  LogIn,
  LogOut,
  Camera,
  CalendarCheck,
  Timer,
  Clock8,
  TrendingUp,
  History,
  Sun,
} from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout.jsx';
import StatCard from '../components/features/StatCard.jsx';
import WeeklyChart from '../components/features/WeeklyChart.jsx';
import PhotoCaptureModal from '../components/features/PhotoCaptureModal.jsx';
import { PhotoThumb } from '../components/features/PhotoLightbox.jsx';
import StatusBadge from '../components/ui/StatusBadge.jsx';
import Button from '../components/ui/Button.jsx';
import Card, { CardHeader } from '../components/ui/Card.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useClock, parseWib } from '../hooks/useClock.js';
import { attendanceApi } from '../api/index.js';
import { getErrorMessage } from '../api/client.js';
import { jamStr, tanggalStr, durasiStr, jamDesimal, sapaan, STATUS, terlambatStr } from '../utils/format.js';

export default function DashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const { time, date, now } = useClock();

  const [today, setToday] = useState(null);
  const [summary, setSummary] = useState(null);
  const [weekly, setWeekly] = useState([]);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // 'in' | 'out' | null

  const muatData = useCallback(async () => {
    try {
      const [t, s, w, r] = await Promise.all([
        attendanceApi.today(),
        attendanceApi.summary(),
        attendanceApi.weekly(),
        attendanceApi.history({ limit: 5, page: 1 }),
      ]);
      setToday(t.data && t.data.id ? t.data : null);
      setSummary(s.data);
      setWeekly(Array.isArray(w.data) ? w.data : []);
      setRecent(r.data?.items || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    muatData();
  }, [muatData]);

  /** durasi kerja berjalan (menit) bila sudah absen masuk tapi belum pulang */
  const durasiLive = (() => {
    if (!today?.clockIn || today?.clockOut) return null;
    const mulai = parseWib(today.clockIn);
    if (!mulai) return null;
    return Math.max(0, now.diff(mulai, 'minute'));
  })();

  const statusHariIni = !today
    ? 'belum'
    : today.clockOut
      ? 'selesai'
      : 'bekerja';

  const kirimAbsen = async (file, note) => {
    try {
      if (modal === 'in') {
        await attendanceApi.clockIn(file, note);
        toast.success('Berhasil absen masuk. Selamat bekerja!');
      } else {
        await attendanceApi.clockOut(file, note);
        toast.success('Berhasil absen pulang. Terima kasih hari ini!');
      }
      await muatData();
    } catch (err) {
      toast.error(getErrorMessage(err));
      throw err; // agar modal tetap terbuka utk perbaikan
    }
  };

  return (
    <DashboardLayout title="Dashboard" subtitle={`${sapaan()}, ${user?.fullName?.split(' ')[0] || ''}`}>
      {/* ============ KARTU ABSEN HARI INI ============ */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-600 via-brand-600 to-violet-600 p-6 text-white shadow-glow sm:p-8">
        {/* dekorasi */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-sky-400/10 blur-2xl" />
        </div>

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          {/* kiri: tanggal & jam */}
          <div>
            <div className="flex items-center gap-2 text-brand-100">
              <Sun size={15} />
              <p className="text-xs font-bold uppercase tracking-wider">Absensi Hari Ini</p>
            </div>
            <p className="mt-1.5 text-sm font-medium text-brand-100">{date}</p>
            <p className="tabular-nums mt-1 text-5xl font-extrabold tracking-tight sm:text-6xl">{time}<span className="ml-2 align-top text-sm font-bold text-brand-200">WIB</span></p>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold ${statusHariIni === 'belum' ? 'bg-white/15 text-white' : statusHariIni === 'bekerja' ? 'bg-sky-400/25 text-sky-100' : 'bg-emerald-400/25 text-emerald-100'}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${statusHariIni === 'belum' ? 'bg-white/60' : 'bg-current animate-pulse'}`} />
                {STATUS[statusHariIni].label}
              </span>
              {today?.status && (
                <span
                  className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold"
                  title={
                    today.status === 'terlambat' && terlambatStr(today.lateMinutes)
                      ? `Terlambat ${durasiStr(today.lateMinutes)} dari jam masuk 08:00 WIB`
                      : undefined
                  }
                >
                  {today.status === 'terlambat' && terlambatStr(today.lateMinutes)
                    ? `Terlambat ${terlambatStr(today.lateMinutes)}`
                    : STATUS[today.status].label}
                </span>
              )}
              <span className="text-[11px] font-medium text-brand-200">Jam kerja mulai 08:00 WIB</span>
            </div>
          </div>

          {/* kanan: status & aksi */}
          <div className="w-full max-w-xs rounded-2xl bg-white/10 p-5 backdrop-blur-sm ring-1 ring-white/15">
            {!today && (
              <>
                <p className="text-xs font-medium text-brand-100">Anda belum absen masuk hari ini</p>
                <Button variant="success" size="lg" className="mt-3 w-full" icon={LogIn} onClick={() => setModal('in')}>
                  Absen Masuk
                </Button>
                <p className="mt-2.5 flex items-center justify-center gap-1.5 text-[11px] text-brand-200">
                  <Camera size={12} /> Foto bukti WFH diperlukan
                </p>
              </>
            )}

            {today && !today.clockOut && (
              <>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[10.5px] font-semibold uppercase tracking-wide text-brand-200">Masuk pukul</p>
                    <p className="tabular-nums text-xl font-extrabold">{jamStr(today.clockIn)}</p>
                  </div>
                  {today.clockInPhoto && <PhotoThumb src={today.clockInPhoto} caption="Foto absen masuk" />}
                </div>
                <div className="mt-3 rounded-xl bg-white/10 px-3.5 py-2.5">
                  <p className="text-[10.5px] font-semibold uppercase tracking-wide text-brand-200">Durasi bekerja</p>
                  <p className="tabular-nums text-lg font-extrabold">{durasiLive != null ? durasiStr(durasiLive) : '-'}</p>
                </div>
                <Button variant="danger" size="lg" className="mt-3 w-full" icon={LogOut} onClick={() => setModal('out')}>
                  Absen Pulang
                </Button>
              </>
            )}

            {today?.clockOut && (
              <>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[10.5px] font-semibold uppercase tracking-wide text-brand-200">Masuk</p>
                    <p className="tabular-nums font-extrabold">{jamStr(today.clockIn)}</p>
                  </div>
                  {today.clockInPhoto && <PhotoThumb src={today.clockInPhoto} caption="Foto absen masuk" />}
                </div>
                <div className="mt-2 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[10.5px] font-semibold uppercase tracking-wide text-brand-200">Pulang</p>
                    <p className="tabular-nums font-extrabold">{jamStr(today.clockOut)}</p>
                  </div>
                  {today.clockOutPhoto && <PhotoThumb src={today.clockOutPhoto} caption="Foto absen pulang" />}
                </div>
                <div className="mt-3 rounded-xl bg-emerald-400/20 px-3.5 py-2.5 ring-1 ring-emerald-300/30">
                  <p className="text-[10.5px] font-semibold uppercase tracking-wide text-emerald-100">Total hari ini</p>
                  <p className="tabular-nums text-lg font-extrabold">{durasiStr(today.workDuration)}</p>
                </div>
                <p className="mt-3 text-center text-[11px] font-medium text-brand-200">Absensi hari ini selesai. Sampai jumpa besok!</p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ============ STATISTIK BULAN INI ============ */}
      <div className="mt-6 grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        <StatCard icon={CalendarCheck} tone="brand" label="Hadir bulan ini" value={summary ? `${summary.hadir} hari` : '-'} sub={summary ? `${summary.tepatWaktu} tepat waktu` : ''} loading={!summary} />
        <StatCard icon={Clock8} tone="amber" label="Terlambat" value={summary ? `${summary.terlambat}x` : '-'} sub="Masuk setelah 08:00 WIB" loading={!summary} />
        <StatCard icon={Timer} tone="emerald" label="Total jam kerja" value={summary ? `${jamDesimal(summary.totalMenit)} jam` : '-'} sub={summary ? `Rata-rata ${durasiStr(summary.rataRataMenit)}/hari` : ''} loading={!summary} />
        <StatCard icon={TrendingUp} tone="sky" label="Grafik mingguan" value={weekly.length ? `${weekly.filter((d) => d.masuk).length}/7 hari` : '-'} sub="Kehadiran 7 hari terakhir" loading={loading} />
      </div>

      {/* ============ GRAFIK + TABEL TERAKHIR ============ */}
      <div className="mt-6 grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader title="Jam Kerja 7 Hari" subtitle="Durasi kerja per hari" />
          <WeeklyChart data={weekly} loading={loading} />
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader
            title="Absensi Terakhir"
            subtitle="5 aktivitas terbaru"
            action={<Button variant="ghost" size="sm" icon={History} onClick={() => (window.location.href = '/riwayat')}>Lihat Semua</Button>}
          />
          {loading ? (
            <div className="flex h-48 items-center justify-center"><Spinner /></div>
          ) : recent.length === 0 ? (
            <EmptyState icon={CalendarCheck} title="Belum ada riwayat" description="Riwayat absensi Anda akan tampil di sini setelah absen pertama." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-left text-[11px] uppercase tracking-wide text-slate-400">
                    <th className="px-4 py-2.5 font-bold">Tanggal</th>
                    <th className="px-2.5 py-2.5 font-bold">Masuk</th>
                    <th className="px-2.5 py-2.5 font-bold">Pulang</th>
                    <th className="px-2.5 py-2.5 font-bold">Status</th>
                    <th className="px-4 py-2.5 text-right font-bold">Foto</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((r) => (
                    <tr key={r.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-700">{tanggalStr(r.workDate)}</td>
                      <td className="tabular-nums whitespace-nowrap px-2.5 py-3 text-slate-600">{jamStr(r.clockIn)}</td>
                      <td className="tabular-nums whitespace-nowrap px-2.5 py-3 text-slate-600">{jamStr(r.clockOut)}</td>
                      <td className="px-2.5 py-3"><StatusBadge status={r.status} lateMinutes={r.lateMinutes} /></td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <PhotoThumb src={r.clockInPhoto} caption={`Masuk ${tanggalStr(r.workDate, true)}`} size="sm" />
                          {r.clockOutPhoto && <PhotoThumb src={r.clockOutPhoto} caption={`Pulang ${tanggalStr(r.workDate, true)}`} size="sm" />}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      {/* modal absen */}
      <PhotoCaptureModal
        mode={modal}
        open={!!modal}
        onClose={() => setModal(null)}
        onSubmit={kirimAbsen}
      />
    </DashboardLayout>
  );
}
