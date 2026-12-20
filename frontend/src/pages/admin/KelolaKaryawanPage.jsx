import { useCallback, useEffect, useRef, useState } from 'react';
import {
  UserPlus,
  Search,
  Pencil,
  Trash2,
  KeyRound,
  Users,
  Mail,
  Phone,
  ShieldCheck,
  CalendarClock,
  Briefcase,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import Card, { CardHeader } from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import Select from '../../components/ui/Select.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Avatar from '../../components/ui/Avatar.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Spinner from '../../components/ui/Spinner.jsx';
import Pagination from '../../components/ui/Pagination.jsx';
import Modal from '../../components/ui/Modal.jsx';
import ConfirmModal from '../../components/ui/ConfirmModal.jsx';
import UserAttendanceModal from '../../components/features/UserAttendanceModal.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { usersApi } from '../../api/index.js';
import { getErrorMessage } from '../../api/client.js';

const ROLE_OPTS = [
  { value: 'karyawan', label: 'Karyawan' },
  { value: 'admin', label: 'Admin' },
];

const STATUS_OPTS = [
  { value: 'aktif', label: 'Aktif' },
  { value: 'nonaktif', label: 'Nonaktif' },
];

const FORM_KOSONG = {
  fullName: '',
  email: '',
  phone: '',
  nip: '',
  jabatan: '',
  divisi: '',
  tanggalMasuk: '',
  role: 'karyawan',
  status: 'aktif',
  password: '',
};

export default function KelolaKaryawanPage() {
  const toast = useToast();
  const { user: saya } = useAuth();

  const [cari, setCari] = useState('');
  const [halaman, setHalaman] = useState(1);
  const [data, setData] = useState({ items: [], total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  // form tambah/edit
  const [formOpen, setFormOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(FORM_KOSONG);
  const [formError, setFormError] = useState('');
  const [menyimpan, setMenyimpan] = useState(false);

  // reset password
  const [resetUser, setResetUser] = useState(null);
  const [pwdBaru, setPwdBaru] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  // hapus
  const [hapusUser, setHapusUser] = useState(null);
  const [hapusLoading, setHapusLoading] = useState(false);

  // riwayat absensi per karyawan (view only)
  const [riwayatUser, setRiwayatUser] = useState(null);

  const reqSeq = useRef(0); // penanda request terbaru (cegah respons basi menimpa data baru)

  const muat = useCallback(async () => {
    const seq = ++reqSeq.current;
    setLoading(true);
    try {
      const res = await usersApi.list({ search: cari, page: halaman, limit: 8 });
      if (seq !== reqSeq.current) return; // sudah ada request lebih baru - abaikan respons lama
      setData(res.data);
    } catch (err) {
      if (seq === reqSeq.current) toast.error(getErrorMessage(err));
    } finally {
      if (seq === reqSeq.current) setLoading(false);
    }
  }, [cari, halaman, toast]);

  useEffect(() => {
    const t = setTimeout(muat, cari ? 350 : 0); // debounce pencarian
    return () => clearTimeout(t);
  }, [muat, cari]);

  useEffect(() => {
    setHalaman(1);
  }, [cari]);

  // ============ TAMBAH / EDIT ============
  const bukaTambah = () => {
    setEditId(null);
    setForm(FORM_KOSONG);
    setFormError('');
    setFormOpen(true);
  };

  const bukaEdit = (u) => {
    setEditId(u.id);
    setForm({
      fullName: u.fullName,
      email: u.email,
      phone: u.phone || '',
      nip: u.nip || '',
      jabatan: u.jabatan || '',
      divisi: u.divisi || '',
      tanggalMasuk: u.tanggalMasuk || '',
      role: u.role,
      status: u.isActive ? 'aktif' : 'nonaktif',
      password: '',
    });
    setFormError('');
    setFormOpen(true);
  };

  const simpan = async (e) => {
    e?.preventDefault();
    setFormError('');
    if (!form.fullName.trim() || form.fullName.trim().length < 3) {
      setFormError('Nama lengkap minimal 3 karakter');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      setFormError('Format email tidak valid');
      return;
    }
    if (form.nip.trim() && !/^[A-Za-z0-9-]{3,20}$/.test(form.nip.trim())) {
      setFormError('NIP 3-20 karakter (huruf, angka, tanda hubung)');
      return;
    }
    if (!editId && form.password.length < 6) {
      setFormError('Password minimal 6 karakter');
      return;
    }
    setMenyimpan(true);
    try {
      const dataMaster = {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || null,
        nip: form.nip.trim() || null,
        jabatan: form.jabatan.trim() || null,
        divisi: form.divisi.trim() || null,
        tanggalMasuk: form.tanggalMasuk || null,
        role: form.role,
      };
      if (editId) {
        await usersApi.update(editId, { ...dataMaster, isActive: form.status === 'aktif' });
        toast.success('Data karyawan berhasil diperbarui');
      } else {
        await usersApi.create({ ...dataMaster, password: form.password });
        toast.success('Karyawan baru berhasil ditambahkan');
      }
      setFormOpen(false);
      muat();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setMenyimpan(false);
    }
  };

  // ============ RESET PASSWORD ============
  const kirimReset = async () => {
    if (pwdBaru.length < 6) {
      toast.error('Password baru minimal 6 karakter');
      return;
    }
    setResetLoading(true);
    try {
      await usersApi.resetPassword(resetUser.id, pwdBaru);
      toast.success(`Password ${resetUser.fullName} berhasil direset`);
      setResetUser(null);
      setPwdBaru('');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setResetLoading(false);
    }
  };

  // ============ HAPUS ============
  const konfirmasiHapus = async () => {
    setHapusLoading(true);
    try {
      await usersApi.remove(hapusUser.id);
      toast.success(`Akun ${hapusUser.fullName} berhasil dihapus`);
      setHapusUser(null);
      muat();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setHapusLoading(false);
    }
  };

  return (
    <DashboardLayout title="Kelola Karyawan" subtitle="Tambah, ubah, dan kelola akun karyawan WFH">
      <Card>
        <CardHeader
          title="Daftar Akun"
          subtitle={`${data.total} akun terdaftar`}
          action={
            <div className="flex flex-wrap items-center gap-2.5">
              <Input
                placeholder="Cari nama / email..."
                icon={Search}
                value={cari}
                onChange={(e) => setCari(e.target.value)}
                className="w-56"
              />
              <Button icon={UserPlus} onClick={bukaTambah}>
                Tambah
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
            icon={Users}
            title="Tidak ada akun"
            description={cari ? `Tidak ditemukan akun dengan kata kunci "${cari}".` : 'Belum ada karyawan terdaftar.'}
            action={
              <Button size="sm" icon={UserPlus} onClick={bukaTambah}>
                Tambah Karyawan
              </Button>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-left text-[11px] uppercase tracking-wide text-slate-400">
                    <th className="px-5 py-3 font-bold">Karyawan</th>
                    <th className="px-3 py-3 font-bold">Kontak</th>
                    <th className="px-3 py-3 font-bold">Jabatan / Divisi</th>
                    <th className="px-3 py-3 font-bold">Role</th>
                    <th className="px-3 py-3 font-bold">Status</th>
                    <th className="px-5 py-3 text-right font-bold">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((u) => (
                    <tr key={u.id} className={`border-b border-slate-50 last:border-0 hover:bg-slate-50/70 ${!u.isActive ? 'opacity-50' : ''}`}>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar nama={u.fullName} size="md" />
                          <div>
                            <p className="font-semibold text-slate-700">
                              {u.fullName}
                              {u.id === saya?.id && <span className="ml-1.5 rounded-md bg-brand-50 px-1.5 py-0.5 text-[10px] font-bold text-brand-600">Anda</span>}
                            </p>
                            <p className="text-[11px] text-slate-400">{u.nip ? `NIP ${u.nip}` : `ID #${u.id}`}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3.5">
                        <p className="flex items-center gap-1.5 text-xs text-slate-600"><Mail size={12} className="text-slate-400" />{u.email}</p>
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400"><Phone size={12} />{u.phone || '-'}</p>
                      </td>
                      <td className="px-3 py-3.5">
                        {u.jabatan || u.divisi ? (
                          <>
                            <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-600"><Briefcase size={12} className="text-slate-400" />{u.jabatan || '-'}</p>
                            <p className="mt-0.5 pl-[18px] text-[11px] text-slate-400">{u.divisi || '-'}{u.tanggalMasuk ? ` · sejak ${u.tanggalMasuk.split('-').reverse().join('/')}` : ''}</p>
                          </>
                        ) : (
                          <span className="text-xs text-slate-300">-</span>
                        )}
                      </td>
                      <td className="px-3 py-3.5">
                        <Badge kind={u.role === 'admin' ? 'selesai' : 'bekerja'}>
                          {u.role === 'admin' ? 'Admin' : 'Karyawan'}
                        </Badge>
                      </td>
                      <td className="px-3 py-3.5">
                        <span className={`inline-flex items-center gap-1.5 text-xs font-bold ${u.isActive ? 'text-emerald-600' : 'text-slate-400'}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${u.isActive ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                          {u.isActive ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => setRiwayatUser(u)} className="rounded-lg p-2 text-slate-400 transition hover:bg-sky-50 hover:text-sky-600" title="Riwayat absensi (view only)">
                            <CalendarClock size={15} />
                          </button>
                          <button onClick={() => bukaEdit(u)} className="rounded-lg p-2 text-slate-400 transition hover:bg-brand-50 hover:text-brand-600" title="Edit data">
                            <Pencil size={15} />
                          </button>
                          <button onClick={() => setResetUser(u)} className="rounded-lg p-2 text-slate-400 transition hover:bg-amber-50 hover:text-amber-600" title="Reset password">
                            <KeyRound size={15} />
                          </button>
                          <button
                            onClick={() => setHapusUser(u)}
                            disabled={u.id === saya?.id}
                            className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-30"
                            title={u.id === saya?.id ? 'Tidak dapat menghapus akun sendiri' : 'Hapus akun'}
                          >
                            <Trash2 size={15} />
                          </button>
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
      </Card>

      {/* ==== modal tambah/edit ==== */}
      <Modal
        open={formOpen}
        onClose={menyimpan ? () => {} : () => setFormOpen(false)}
        title={editId ? 'Edit Karyawan' : 'Tambah Karyawan'}
        subtitle={editId ? 'Perbarui data akun karyawan' : 'Akun baru dapat langsung login ke aplikasi'}
      >
        <form onSubmit={simpan} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700">
              {formError}
            </div>
          )}

          <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">Identitas</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Nama Lengkap" value={form.fullName} onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))} placeholder="mis. Rina Marlina" required />
            <Input label="NIP" value={form.nip} onChange={(e) => setForm((f) => ({ ...f, nip: e.target.value }))} placeholder="mis. EMP-005" hint="3-20 karakter, unik, boleh kosong" />
          </div>

          <p className="pt-1 text-[10.5px] font-bold uppercase tracking-wider text-slate-400">Kepegawaian</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Jabatan" value={form.jabatan} onChange={(e) => setForm((f) => ({ ...f, jabatan: e.target.value }))} placeholder="mis. Staff IT" />
            <Input label="Divisi" value={form.divisi} onChange={(e) => setForm((f) => ({ ...f, divisi: e.target.value }))} placeholder="mis. Teknologi" />
            <Input label="Tanggal Masuk" type="date" value={form.tanggalMasuk} onChange={(e) => setForm((f) => ({ ...f, tanggalMasuk: e.target.value }))} />
            <Select label="Role" value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))} options={ROLE_OPTS} />
          </div>

          <p className="pt-1 text-[10.5px] font-bold uppercase tracking-wider text-slate-400">Kontak & Akun</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Email" type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="nama@perusahaan.id" required />
            <Input label="No. Telepon" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="08xx-xxxx-xxxx" />
            {editId ? (
              <Select label="Status Akun" value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))} options={STATUS_OPTS} />
            ) : (
              <div />
            )}
          </div>
          {!editId && (
            <Input
              label="Password Awal"
              type="password"
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              placeholder="Minimal 6 karakter"
              hint="Password ini diberikan ke karyawan untuk login pertama"
              required
            />
          )}
          <div className="flex justify-end gap-2.5 pt-1">
            <Button type="button" variant="secondary" onClick={() => setFormOpen(false)} disabled={menyimpan}>
              Batal
            </Button>
            <Button type="submit" icon={editId ? Pencil : UserPlus} loading={menyimpan}>
              {editId ? 'Simpan Perubahan' : 'Tambah Karyawan'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ==== modal reset password ==== */}
      <Modal
        open={!!resetUser}
        onClose={resetLoading ? () => {} : () => setResetUser(null)}
        title="Reset Password"
        subtitle={resetUser ? `Atur password baru untuk ${resetUser.fullName}` : ''}
        size="sm"
      >
        <div className="space-y-4">
          <Input
            label="Password Baru"
            type="password"
            icon={KeyRound}
            value={pwdBaru}
            onChange={(e) => setPwdBaru(e.target.value)}
            placeholder="Minimal 6 karakter"
          />
          <div className="flex justify-end gap-2.5">
            <Button variant="secondary" onClick={() => setResetUser(null)} disabled={resetLoading}>
              Batal
            </Button>
            <Button onClick={kirimReset} loading={resetLoading} icon={ShieldCheck}>
              Reset Password
            </Button>
          </div>
        </div>
      </Modal>

      {/* ==== modal hapus ==== */}
      <ConfirmModal
        open={!!hapusUser}
        onClose={() => setHapusUser(null)}
        onConfirm={konfirmasiHapus}
        loading={hapusLoading}
        title="Hapus Akun"
        confirmLabel="Ya, Hapus"
        message={`Hapus akun ${hapusUser?.fullName || ''} (${hapusUser?.email || ''})? Seluruh riwayat absensi akun ini juga akan terhapus.`}
      />

      {/* ==== modal riwayat absensi (view only) ==== */}
      <UserAttendanceModal user={riwayatUser} open={!!riwayatUser} onClose={() => setRiwayatUser(null)} />
    </DashboardLayout>
  );
}
