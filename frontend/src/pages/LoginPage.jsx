import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Mail, Lock, LogIn, Camera, ShieldCheck, Clock } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import { getErrorMessage } from '../api/client.js';

/** Akun demo (klik untuk mengisi otomatis) */
const AKUN_DEMO = [
  { label: 'Karyawan', email: 'budi@absensi.id', password: 'Karyawan#123' },
  { label: 'Admin', email: 'admin@absensi.id', password: 'Admin#123' },
];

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

  const pakaiDemo = (a) => {
    setEmail(a.email);
    setPassword(a.password);
    setError('');
  };

  return (
    <div className="flex min-h-screen bg-slate-100">
      {/* ===== panel kiri: branding ( disembunyikan di mobile ) ===== */}
      <div className="relative hidden w-[46%] overflow-hidden bg-slate-950 lg:flex lg:flex-col lg:justify-between lg:p-12">
        {/* dekorasi */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-brand-600/30 blur-3xl" />
          <div className="absolute -bottom-32 -right-16 h-96 w-96 rounded-full bg-violet-600/25 blur-3xl" />
          <div className="absolute left-1/3 top-1/2 h-64 w-64 rounded-full bg-sky-500/10 blur-3xl" />
        </div>

        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-violet-600 shadow-glow">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="white">
              <path d="M12 4a3.4 3.4 0 1 1 0 6.8A3.4 3.4 0 0 1 12 4zm-8 15.2C4 15 7.6 11.6 12 11.6s8 3.4 8 7.6v1.2H4v-1.2z" />
            </svg>
          </div>
          <div>
            <p className="text-lg font-extrabold tracking-tight text-white">AbsensiKu</p>
            <p className="text-[11px] font-medium text-slate-400">Work From Home</p>
          </div>
        </div>

        <div className="relative">
          <h1 className="max-w-md text-4xl font-extrabold leading-tight tracking-tight text-white">
            Absen WFH jadi{' '}
            <span className="bg-gradient-to-r from-brand-400 to-violet-400 bg-clip-text text-transparent">
              cepat & terpercaya
            </span>
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">
            Masuk untuk melakukan absensi masuk dan pulang dilengkapi foto bukti,
            serta pantau riwayat kehadiran Anda di mana pun berada.
          </p>
          <div className="mt-8 space-y-4">
            {[
              { icon: Camera, teks: 'Absen dengan foto bukti langsung dari kamera' },
              { icon: Clock, teks: 'Tanggal & waktu tercatat otomatis oleh server' },
              { icon: ShieldCheck, teks: 'Data kehadiran tersimpan aman di database' },
            ].map((f) => (
              <div key={f.teks} className="flex items-center gap-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-brand-300">
                  <f.icon size={16} />
                </div>
                <p className="text-sm font-medium text-slate-300">{f.teks}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-[11px] text-slate-500">© 2026 AbsensiKu — Aplikasi Absensi WFH Karyawan</p>
      </div>

      {/* ===== panel kanan: form login ===== */}
      <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md animate-slide-up">
          {/* logo mobile */}
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-600">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="white">
                <path d="M12 4a3.4 3.4 0 1 1 0 6.8A3.4 3.4 0 0 1 12 4zm-8 15.2C4 15 7.6 11.6 12 11.6s8 3.4 8 7.6v1.2H4v-1.2z" />
              </svg>
            </div>
            <p className="text-lg font-extrabold tracking-tight text-slate-900">AbsensiKu</p>
          </div>

          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">Masuk ke akun Anda</h2>
          <p className="mt-1 text-sm text-slate-500">Silakan login untuk mulai absensi hari ini</p>

          {error && (
            <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 animate-fade-in">
              {error}
            </div>
          )}

          <form onSubmit={submit} className="mt-6 space-y-4">
            <Input
              label="Email"
              type="email"
              placeholder="nama@perusahaan.id"
              icon={Mail}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
            <Input
              label="Password"
              type="password"
              placeholder="••••••••"
              icon={Lock}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
            <Button type="submit" size="lg" className="w-full" loading={loading} icon={LogIn}>
              {loading ? 'Memproses...' : 'Masuk'}
            </Button>
          </form>

          {/* akun demo */}
          <div className="mt-7 rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
            <p className="text-xs font-bold text-slate-600">Akun demo — klik untuk mengisi otomatis:</p>
            <div className="mt-2.5 grid grid-cols-2 gap-2.5">
              {AKUN_DEMO.map((a) => (
                <button
                  key={a.email}
                  type="button"
                  onClick={() => pakaiDemo(a)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left transition hover:border-brand-300 hover:bg-brand-50"
                >
                  <p className="text-xs font-bold text-slate-700">{a.label}</p>
                  <p className="mt-0.5 truncate text-[10.5px] text-slate-400">{a.email}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
