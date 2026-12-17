import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Mail, Lock, LogIn, LifeBuoy } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import LogoMark from '../components/ui/Logo.jsx';
import { getErrorMessage } from '../api/client.js';
import loginIllustration from '../assets/login-illustration.png';

/**
 * Nama perusahaan fiksi yang tampil di portal (bisa diganti sesuai kebutuhan).
 */
const NAMA_PERUSAHAAN = 'PT XYZ Indonesia';

export default function LoginPage() {
  const { user, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (user) return <Navigate to={location.state?.from || '/'} replace />;

  const submit = async (e) => {
    e?.preventDefault();
    setError('');
    if (!email || !password) {
      setError('Email dan password wajib diisi');
      return;
    }
    setLoading(true);
    try {
      const u = await login(email, password);
      toast.success(`Selamat datang, ${u.fullName.split(' ')[0]}!`);
      navigate(u.role === 'admin' ? '/admin' : '/', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* ===== panel kiri: branding perusahaan (disembunyikan di mobile) ===== */}
      <div className="relative hidden w-[46%] overflow-hidden bg-navy-900 lg:flex lg:flex-col lg:justify-between lg:p-12">
        {/* pola grid korporat */}
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
        {/* aksen cahaya lembut */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-brand-600/25 blur-3xl" />
          <div className="absolute -bottom-40 -right-24 h-[26rem] w-[26rem] rounded-full bg-sky-500/10 blur-3xl" />
        </div>
        {/* garis aksen atas */}
        <div className="absolute left-0 top-0 h-[3px] w-full bg-gradient-to-r from-brand-500 via-brand-400 to-transparent" />

        <div className="relative flex items-center gap-3">
          <LogoMark size={44} radius={14} />
          <div>
            <p className="text-lg font-extrabold tracking-tight text-white">Deskly</p>
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-navy-200">
              Workforce Management
            </p>
          </div>
        </div>

        {/* ilustrasi perusahaan */}
        <div className="relative">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-brand-300">
            {NAMA_PERUSAHAAN}
          </p>
          <div className="mt-5 overflow-hidden rounded-2xl shadow-2xl ring-1 ring-white/15">
            <img
              src={loginIllustration}
              alt="Ilustrasi karyawan bekerja dari rumah"
              className="block w-full"
              draggable={false}
            />
          </div>
        </div>

        <div className="relative flex items-center justify-between border-t border-white/10 pt-5 text-[11px] text-navy-300/80">
          <p>&copy; 2026 {NAMA_PERUSAHAAN}. Seluruh hak cipta dilindungi.</p>
          <p className="font-semibold tracking-widest text-navy-300/60">v1.0</p>
        </div>
      </div>

      {/* ===== panel kanan: form login ===== */}
      <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md animate-slide-up">
          {/* logo mobile */}
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <LogoMark size={40} />
            <div>
              <p className="text-lg font-extrabold tracking-tight text-slate-900">Deskly</p>
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                Workforce Management
              </p>
            </div>
          </div>

          <h2 className="text-[1.65rem] font-extrabold tracking-tight text-slate-900">
            Selamat datang kembali
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
            Masuk menggunakan email kerja Anda untuk mengakses portal kehadiran{' '}
            {NAMA_PERUSAHAAN}.
          </p>

          {error && (
            <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 animate-fade-in">
              {error}
            </div>
          )}

          <form onSubmit={submit} className="mt-7 space-y-4">
            <Input
              label="Email Perusahaan"
              type="email"
              placeholder="nama@ptxyz.co.id"
              icon={Mail}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
            <Input
              label="Password"
              type="password"
              placeholder="&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;"
              icon={Lock}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
            <Button type="submit" size="lg" className="w-full" loading={loading} icon={LogIn}>
              {loading ? 'Memverifikasi...' : 'Masuk'}
            </Button>
          </form>

          {/* dukungan IT */}
          <div className="mt-8 flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3.5 shadow-card">
            <LifeBuoy size={15} className="mt-0.5 shrink-0 text-slate-400" />
            <p className="text-xs leading-relaxed text-slate-500">
              Mengalami kendala saat masuk? Silakan hubungi{' '}
              <span className="font-semibold text-slate-600">divisi IT {NAMA_PERUSAHAAN}</span> untuk
              bantuan pemulihan akses.
            </p>
          </div>

          <p className="mt-6 text-center text-[11px] text-slate-400 lg:hidden">
            &copy; 2026 {NAMA_PERUSAHAAN}. Seluruh hak cipta dilindungi.
          </p>
        </div>
      </div>
    </div>
  );
}
