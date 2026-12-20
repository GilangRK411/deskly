import { useCallback, useEffect, useRef, useState } from 'react';
import dayjs from 'dayjs';
import {
  Users,
  UserCheck,
  Timer,
  LogOut,
  CalendarRange,
  CalendarCheck,
  CalendarDays,
  CalendarSearch,
  History,
  CalendarClock,
  Eye,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import StatCard from '../../components/features/StatCard.jsx';
import Card, { CardHeader } from '../../components/ui/Card.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Spinner from '../../components/ui/Spinner.jsx';
import Pagination from '../../components/ui/Pagination.jsx';
import Avatar from '../../components/ui/Avatar.jsx';
import UserAttendanceModal from '../../components/features/UserAttendanceModal.jsx';
import { PhotoThumb } from '../../components/features/PhotoLightbox.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { adminApi } from '../../api/index.js';
import { getErrorMessage } from '../../api/client.js';
import { jamStr, tanggalStr, durasiStr } from '../../utils/format.js';

/** Pilihan mode periode rekap absensi */
const MODE_FILTERS = [
  { value: 'today', label: 'Hari Ini', icon: CalendarCheck },
  { value: '7d', label: '7 Hari Terakhir', icon: CalendarRange },
  { value: '30d', label: '30 Hari Terakhir', icon: CalendarDays },
  { value: 'all', label: 'Semuanya', icon: History },
  { value: 'manual', label: 'Pilih Tanggal', icon: CalendarSearch },
];

/**
 * Monitoring Absensi (admin HRD) - kontrol VIEW ONLY:
 * rekap absensi seluruh karyawan dengan mode periode (hari ini,
 * 7/30 hari terakhir, semuanya, atau rentang tanggal manual),
 * statistik, foto bukti, dan riwayat lengkap per karyawan.
 * Tidak ada aksi ubah/hapus terhadap data absensi.
 */
export default function AdminDashboardPage() {
  const toast = useToast();
  const [mode, setMode] = useState('today');
  const [dariTanggal, setDariTanggal] = useState(() => dayjs().format('YYYY-MM-DD'));
  const [sampaiTanggal, setSampaiTanggal] = useState(() => dayjs().format('YYYY-MM-DD'));
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [riwayatUser, setRiwayatUser] = useState(null); // karyawan yang riwayatnya dibuka
  const reqSeq = useRef(0); // penanda request terbaru (cegah respons basi menimpa data baru)

  const muat = useCallback(async () => {
    const seq = ++reqSeq.current;
    setLoading(true);
    try {
      const params = { mode, page, limit: 20 };
      if (mode === 'manual') {
        if (dariTanggal) params.start = dariTanggal;
        if (sampaiTanggal) params.end = sampaiTanggal;
      }
      const res = await adminApi.attendances(params);
      if (seq !== reqSeq.current) return; // sudah ada filter lebih baru - abaikan respons lama
      setData(res.data);
      // deteksi backend lama: respon tanpa "stats"/"startDate" berarti service
      // belum di-build ulang sehingga parameter mode tidak dikenal (selalu hari ini)
      if (res.data && res.data.stats === undefined) {
        toast.show({
          type: 'info',
          duration: 7000,
          message: 'Backend belum versi terbaru: mode filter belum aktif. Jalankan npm run build lalu restart service backend.',
        });
      }
    } catch (err) {
      if (seq === reqSeq.current) toast.error(getErrorMessage(err));
    } finally {
      if (seq === reqSeq.current) setLoading(false);
    }
  }, [mode, page, dariTanggal, sampaiTanggal, toast]);

  useEffect(() => {
    muat();
  }, [muat]);

  /** label periode aktif sesuai respon server */
  const labelPeriode = (() => {
    if (!data) return '-';
    if (!data.startDate && !data.endDate) return 'Semua data';
    if (data.startDate === data.endDate) return tanggalStr(data.startDate);
    return `${tanggalStr(data.startDate)} – ${tanggalStr(data.endDate)}`;
  })();

  /** statistik dihitung server untuk seluruh periode (bukan hanya halaman aktif) */
  const statistik = {
    total: data?.stats?.total ?? 0,
    masuk: data?.stats?.masuk ?? 0,
    bekerja: data?.stats?.bekerja ?? 0,
    pulang: data?.stats?.pulang ?? 0,
  };

  const gantiMode = (m) => {
    setMode(m);
    setPage(1);
  };

  return (
    <DashboardLayout title="Monitoring Absensi" subtitle="Pantau kehadiran seluruh karyawan WFH">
      {/* statistik */}
      <div className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        <StatCard icon={Users} tone="brand" label="Absensi tercatat" value={statistik.total} sub={`Periode ${labelPeriode}`} loading={loading} />
        <StatCard icon={UserCheck} tone="emerald" label="Sudah absen masuk" value={statistik.masuk} loading={loading} />
        <StatCard icon={Timer} tone="sky" label="Sedang bekerja" value={statistik.bekerja} sub="Belum absen pulang" loading={loading} />
        <StatCard icon={LogOut} tone="rose" label="Sudah absen pulang" value={statistik.pulang} sub="Menyelesaikan hari kerja" loading={loading} />
      </div>

      {/* tabel */}
      <Card className="mt-6">
        <CardHeader
          title="Rekap Absensi Karyawan"
          subtitle="Atur untuk melihat rekap absensi seluruh karyawan pada tanggal atau mode terpilih"
          action={
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700">
              <CalendarRange size={14} />
              {labelPeriode}
            </div>
          }
        />

        {/* pilihan mode periode + filter tanggal manual */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-5 py-3.5">
          {MODE_FILTERS.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              onClick={() => gantiMode(value)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 ${
                mode === value
                  ? 'bg-brand-600 text-white shadow-sm hover:bg-brand-700'
                  : 'border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-800'
              }`}
            >
              <Icon size={14} strokeWidth={2.2} />
              {label}
            </button>
          ))}
        </div>

        {mode === 'manual' && (
          <div className="flex flex-wrap items-end gap-3 border-b border-slate-100 bg-slate-50/60 px-5 py-3.5">
            <Input
              type="date"
              label="Dari Tanggal"
              value={dariTanggal}
              max={sampaiTanggal || undefined}
              onChange={(e) => {
                setDariTanggal(e.target.value);
                setPage(1);
              }}
              className="w-44"
            />
            <Input
              type="date"
              label="Sampai Tanggal"
              value={sampaiTanggal}
              min={dariTanggal || undefined}
              onChange={(e) => {
                setSampaiTanggal(e.target.value);
                setPage(1);
              }}
              className="w-44"
            />
            <p className="pb-2.5 text-[11px] text-slate-400">
              Pilih rentang tanggal, rekap diperbarui otomatis.
            </p>
          </div>
        )}

        {loading ? (
          <div className="flex h-56 items-center justify-center">
            <Spinner size={26} />
          </div>
        ) : !data?.items?.length ? (
          <EmptyState
            icon={CalendarRange}
            title={mode === 'today' ? 'Belum ada absen masuk hari ini' : 'Belum ada absensi pada periode ini'}
            description={
              mode === 'today'
                ? 'Belum ada karyawan yang absen masuk hari ini. Daftar absensi karyawan lain tetap dapat dilihat pada periode sebelumnya.'
                : 'Belum ada karyawan yang absen pada periode ini. Coba ubah rentang tanggal atau lihat seluruh data.'
            }
            action={
              <div className="flex flex-wrap items-center justify-center gap-2">
                {mode !== '7d' && (
                  <Button variant="secondary" size="sm" onClick={() => gantiMode('7d')}>
                    <CalendarRange size={14} /> Lihat 7 Hari Terakhir
                  </Button>
                )}
                {mode !== 'all' && (
                  <Button variant="secondary" size="sm" onClick={() => gantiMode('all')}>
                    <History size={14} /> Lihat Semuanya
                  </Button>
                )}
              </div>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-left text-[11px] uppercase tracking-wide text-slate-400">
                    <th className="px-5 py-3 font-bold">Karyawan</th>
                    <th className="px-3 py-3 font-bold">Tanggal</th>
                    <th className="px-3 py-3 font-bold">Masuk</th>
                    <th className="px-3 py-3 font-bold">Pulang</th>
                    <th className="px-3 py-3 font-bold">Durasi</th>
                    <th className="px-3 py-3 font-bold">Status</th>
                    <th className="px-3 py-3 font-bold">Foto</th>
                    <th className="px-5 py-3 text-right font-bold">Riwayat</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((r) => (
                    <tr key={r.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <Avatar nama={r.fullName} size="sm" />
                          <div>
                            <p className="font-semibold text-slate-700">{r.fullName}</p>
                            <p className="text-[11px] text-slate-400">
                              {(r.jabatan || r.divisi) && [r.jabatan, r.divisi].filter(Boolean).join(' · ')}
                              {r.nip ? ` · ${r.nip}` : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-slate-600">{tanggalStr(r.workDate)}</td>
                      <td className="tabular-nums whitespace-nowrap px-3 py-3.5 text-slate-600">{jamStr(r.clockIn)}</td>
                      <td className="tabular-nums whitespace-nowrap px-3 py-3.5 text-slate-600">{jamStr(r.clockOut)}</td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-slate-600">{durasiStr(r.workDuration)}</td>
                      <td className="px-3 py-3.5"><StatusBadge status={r.status} lateMinutes={r.lateMinutes} /></td>
                      <td className="px-3 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <PhotoThumb src={r.clockInPhoto} caption={`${r.fullName} - masuk`} size="sm" />
                          <PhotoThumb src={r.clockOutPhoto} caption={`${r.fullName} - pulang`} size="sm" />
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          onClick={() => setRiwayatUser({ id: r.userId, fullName: r.fullName, nip: r.nip, jabatan: r.jabatan, divisi: r.divisi })}
                          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-sky-600 transition hover:bg-sky-50"
                          title="Lihat riwayat absensi lengkap karyawan ini"
                        >
                          <CalendarClock size={14} />
                          Lihat
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onChange={(p) => setPage(p)} />
          </>
        )}
      </Card>

      <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-xs text-slate-400">
        <Eye size={13} /> Kontrol absensi bersifat lihat-saja (view only) — data absensi karyawan tidak dapat diubah oleh admin HRD.
      </p>

      {/* modal riwayat lengkap per karyawan (view only) */}
      <UserAttendanceModal user={riwayatUser} open={!!riwayatUser} onClose={() => setRiwayatUser(null)} />
    </DashboardLayout>
  );
}
