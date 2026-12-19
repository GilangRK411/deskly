import { useCallback, useEffect, useState } from 'react';
import {
  Users,
  UserCheck,
  Timer,
  LogOut,
  CalendarRange,
  CalendarClock,
  Eye,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import StatCard from '../../components/features/StatCard.jsx';
import Card, { CardHeader } from '../../components/ui/Card.jsx';
import Badge from '../../components/ui/Badge.jsx';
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

/**
 * Monitoring Absensi (admin HRD) - kontrol VIEW ONLY:
 * statistik, rekap per tanggal, foto bukti, dan riwayat lengkap
 * per karyawan. Tidak ada aksi ubah/hapus terhadap data absensi.
 */
export default function AdminDashboardPage() {
  const toast = useToast();
  const [tanggal, setTanggal] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [riwayatUser, setRiwayatUser] = useState(null); // karyawan yang riwayatnya dibuka

  const muat = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.attendances({ date: tanggal, page: 1, limit: 20 });
      setData(res.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [tanggal, toast]);

  useEffect(() => {
    muat();
  }, [muat]);

  const statistik = (() => {
    const items = data?.items || [];
    const masuk = items.filter((i) => i.clockIn);
    const pulang = items.filter((i) => i.clockOut);
    return {
      total: data?.total ?? 0,
      masuk: masuk.length,
      bekerja: masuk.length - pulang.length,
      pulang: pulang.length,
    };
  })();

  return (
    <DashboardLayout title="Monitoring Absensi" subtitle="Pantau kehadiran seluruh karyawan WFH">
      {/* statistik */}
      <div className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        <StatCard icon={Users} tone="brand" label="Absensi tercatat" value={statistik.total} sub={`Tanggal ${data?.date || '-'}`} loading={loading} />
        <StatCard icon={UserCheck} tone="emerald" label="Sudah absen masuk" value={statistik.masuk} loading={loading} />
        <StatCard icon={Timer} tone="sky" label="Sedang bekerja" value={statistik.bekerja} sub="Belum absen pulang" loading={loading} />
        <StatCard icon={LogOut} tone="rose" label="Sudah absen pulang" value={statistik.pulang} sub="Menyelesaikan hari kerja" loading={loading} />
      </div>

      {/* tabel */}
      <Card className="mt-6">
        <CardHeader
          title="Rekap Absensi Harian"
          subtitle="Data seluruh karyawan pada tanggal terpilih — view only"
          action={
            <div className="flex items-center gap-2.5">
              <Input
                type="date"
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="w-40"
              />
              {tanggal && (
                <Button variant="ghost" size="sm" onClick={() => setTanggal('')}>
                  Reset
                </Button>
              )}
            </div>
          }
        />

        {loading ? (
          <div className="flex h-56 items-center justify-center">
            <Spinner size={26} />
          </div>
        ) : !data?.items?.length ? (
          <EmptyState
            icon={CalendarRange}
            title="Belum ada absensi"
            description="Belum ada karyawan yang absen pada tanggal ini."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-left text-[11px] uppercase tracking-wide text-slate-400">
                    <th className="px-5 py-3 font-bold">Karyawan</th>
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
                              {(r.jabatan || r.divisi) && `${[r.jabatan, r.divisi].filter(Boolean).join(' · ')} — `}
                              {tanggalStr(r.workDate)}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="tabular-nums whitespace-nowrap px-3 py-3.5 text-slate-600">{jamStr(r.clockIn)}</td>
                      <td className="tabular-nums whitespace-nowrap px-3 py-3.5 text-slate-600">{jamStr(r.clockOut)}</td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-slate-600">{durasiStr(r.workDuration)}</td>
                      <td className="px-3 py-3.5">{r.status ? <Badge kind={r.status} /> : <Badge kind="belum" />}</td>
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
            <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onChange={() => muat()} />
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
