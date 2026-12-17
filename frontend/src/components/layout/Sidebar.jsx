import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  History,
  UserCircle,
  ShieldCheck,
  Users,
  LogOut,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import Avatar from '../ui/Avatar.jsx';

/**
 * Sidebar - navigasi utama (gelap). Di layar kecil tampil sebagai drawer.
 */
export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();

  const menuKaryawan = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/riwayat', label: 'Riwayat Absensi', icon: History },
    { to: '/profil', label: 'Profil Saya', icon: UserCircle },
  ];

  const menuAdmin = [
    { to: '/admin', label: 'Monitoring', icon: ShieldCheck, end: true },
    { to: '/admin/karyawan', label: 'Kelola Karyawan', icon: Users },
  ];

  const item = (m) => (
    <NavLink
      key={m.to}
      to={m.to}
      end={m.end}
      onClick={onClose}
      className={({ isActive }) =>
        `group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
          isActive
            ? 'bg-brand-600 text-white shadow-glow-sm'
            : 'text-slate-400 hover:bg-slate-800/70 hover:text-white'
        }`
      }
    >
      <m.icon size={18} strokeWidth={2.1} className="shrink-0" />
      {m.label}
    </NavLink>
  );

  return (
    <>
      {/* overlay mobile */}
      {open && <div className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-[2px] lg:hidden" onClick={onClose} />}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col bg-slate-900 transition-transform duration-200 lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* logo */}
        <div className="flex items-center justify-between px-5 pb-5 pt-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 shadow-glow">
              <svg viewBox="0 0 24 24" className="h-5.5 w-5.5" fill="white">
                <path d="M12 4a3.4 3.4 0 1 1 0 6.8A3.4 3.4 0 0 1 12 4zm-8 15.2C4 15 7.6 11.6 12 11.6s8 3.4 8 7.6v1.2H4v-1.2z" />
              </svg>
            </div>
            <div>
              <p className="text-[15px] font-extrabold tracking-tight text-white">AbsensiKu</p>
              <p className="text-[10.5px] font-medium text-slate-500">Work From Home</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-800 hover:text-white lg:hidden" aria-label="Tutup menu">
            <X size={18} />
          </button>
        </div>

        {/* menu */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3.5 py-2">
          <p className="px-3.5 pb-1.5 pt-3 text-[10px] font-bold uppercase tracking-wider text-slate-600">
            Menu Utama
          </p>
          {menuKaryawan.map(item)}

          {user?.role === 'admin' && (
            <>
              <p className="px-3.5 pb-1.5 pt-5 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                Administrasi
              </p>
              {menuAdmin.map(item)}
            </>
          )}
        </nav>

        {/* user & logout */}
        <div className="border-t border-slate-800 p-3.5">
          <div className="mb-2.5 flex items-center gap-3 rounded-xl bg-slate-800/60 p-3">
            <Avatar nama={user?.fullName} size="md" />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white">{user?.fullName}</p>
              <p className="truncate text-[11px] capitalize text-slate-400">
                {user?.role === 'admin' ? 'Administrator' : 'Karyawan'}
              </p>
            </div>
          </div>
          <button
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-400"
          >
            <LogOut size={18} strokeWidth={2.1} />
            Keluar
          </button>
        </div>
      </aside>
    </>
  );
}
