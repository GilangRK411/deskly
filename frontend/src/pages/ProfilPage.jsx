import { useState } from 'react';
import { UserCircle, Save, KeyRound, Mail, Phone, User } from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout.jsx';
import Card, { CardHeader } from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import Badge from '../components/ui/Badge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { authApi } from '../api/index.js';
import { getErrorMessage } from '../api/client.js';

export default function ProfilPage() {
  const { user, updateUser, logout } = useAuth();
  const toast = useToast();

  const [nama, setNama] = useState(user?.fullName || '');
  const [telepon, setTelepon] = useState(user?.phone || '');
  const [simpanProfil, setSimpanProfil] = useState(false);

  const [pwdLama, setPwdLama] = useState('');
  const [pwdBaru, setPwdBaru] = useState('');
  const [pwdUlang, setPwdUlang] = useState('');
  const [simpanPwd, setSimpanPwd] = useState(false);

  const simpanProfilFn = async (e) => {
    e?.preventDefault();
    if (!nama || nama.trim().length < 3) {
      toast.error('Nama lengkap minimal 3 karakter');
      return;
    }
    setSimpanProfil(true);
    try {
      const res = await authApi.updateProfile(nama.trim(), telepon.trim() || null);
      updateUser(res.data);
      toast.success('Profil berhasil diperbarui');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSimpanProfil(false);
    }
  };

  const gantiPassword = async (e) => {
    e?.preventDefault();
    if (pwdBaru.length < 6) {
      toast.error('Password baru minimal 6 karakter');
      return;
    }
    if (pwdBaru !== pwdUlang) {
      toast.error('Konfirmasi password tidak sama');
      return;
    }
    setSimpanPwd(true);
    try {
      await authApi.changePassword(pwdLama, pwdBaru);
      toast.success('Password berhasil diganti');
      setPwdLama(''); setPwdBaru(''); setPwdUlang('');
      setTimeout(() => logout(), 1600); // minta login ulang dengan password baru
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSimpanPwd(false);
    }
  };

  return (
    <DashboardLayout title="Profil Saya" subtitle="Kelola data diri dan keamanan akun">
      <div className="grid gap-5 lg:grid-cols-3">
        {/* kartu identitas */}
        <Card className="h-fit p-6 text-center">
          <Avatar nama={user?.fullName} size="xl" className="mx-auto" />
          <h3 className="mt-4 text-lg font-extrabold text-slate-900">{user?.fullName}</h3>
          <p className="mt-0.5 text-xs text-slate-400">{user?.email}</p>
          <div className="mt-3">
            <Badge kind={user?.role === 'admin' ? 'selesai' : 'bekerja'}>
              {user?.role === 'admin' ? 'Administrator' : 'Karyawan WFH'}
            </Badge>
          </div>
          <div className="mt-5 space-y-2.5 border-t border-slate-100 pt-5 text-left">
            <div className="flex items-center gap-2.5 text-sm text-slate-600">
              <Mail size={15} className="text-slate-400" /> {user?.email}
            </div>
            <div className="flex items-center gap-2.5 text-sm text-slate-600">
              <Phone size={15} className="text-slate-400" /> {user?.phone || 'Belum diisi'}
            </div>
          </div>
        </Card>

        <div className="space-y-5 lg:col-span-2">
          {/* data diri */}
          <Card>
            <CardHeader title="Data Diri" subtitle="Perbarui informasi akun Anda" />
            <form onSubmit={simpanProfilFn} className="space-y-4 px-5 py-5">
              <Input
                label="Nama Lengkap"
                icon={User}
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Nama lengkap Anda"
                required
              />
              <Input
                label="Nomor Telepon"
                icon={Phone}
                value={telepon}
                onChange={(e) => setTelepon(e.target.value)}
                placeholder="08xx-xxxx-xxxx"
                hint="Opsional — digunakan untuk keperluan koordinasi tim"
              />
              <div className="flex justify-end">
                <Button type="submit" icon={Save} loading={simpanProfil}>
                  Simpan Perubahan
                </Button>
              </div>
            </form>
          </Card>

          {/* ganti password */}
          <Card>
            <CardHeader title="Ganti Password" subtitle="Untuk keamanan, ganti password secara berkala" />
            <form onSubmit={gantiPassword} className="space-y-4 px-5 py-5">
              <Input
                label="Password Lama"
                type="password"
                icon={KeyRound}
                value={pwdLama}
                onChange={(e) => setPwdLama(e.target.value)}
                placeholder="Password saat ini"
                required
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Password Baru"
                  type="password"
                  icon={KeyRound}
                  value={pwdBaru}
                  onChange={(e) => setPwdBaru(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  required
                />
                <Input
                  label="Ulangi Password Baru"
                  type="password"
                  icon={KeyRound}
                  value={pwdUlang}
                  onChange={(e) => setPwdUlang(e.target.value)}
                  placeholder="Ketik ulang password baru"
                  required
                />
              </div>
              <div className="flex items-center justify-between gap-3">
                <p className="text-[11px] text-slate-400">Anda akan otomatis keluar setelah password diganti.</p>
                <Button type="submit" variant="secondary" icon={UserCircle} loading={simpanPwd}>
                  Ganti Password
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
