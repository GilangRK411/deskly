import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  History,
  UserCircle,
  BookOpenText,
  ShieldCheck,
  Users,
  LogOut,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import Avatar from '../ui/Avatar.jsx';
import LogoMark from '../ui/Logo.jsx';

/**
 * Sidebar - navigasi utama (gelap). Di layar kecil tampil sebagai drawer.
 */
export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();

  const menuKaryawan = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/riwayat', label: 'Riwayat Absensi', icon: History },
    { to: '/profil', label: 'Profil Saya', icon: UserCircle },
    { to: '/bantuan', label: 'Bantuan', icon: BookOpenText },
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
            : 'text-navy-200 hover:bg-white/[0.06] hover:text-white'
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
      {open && <div className="fixed inset-0 z-40 bg-navy-950/70 backdrop-blur-[2px] lg:hidden" onClick={onClose} />}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col bg-navy-900 transition-transform duration-200 lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* logo */}
        <div className="flex items-center justify-between px-5 pb-5 pt-6">
          <div className="flex items-center gap-3">
            <LogoMark size={40} />
            <div>
              <p className="text-[15px] font-extrabold tracking-tight text-white">Deskly</p>
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-navy-300">
                Workforce Management
              </p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-navy-300 hover:bg-white/10 hover:text-white lg:hidden" aria-label="Tutup menu">
            <X size={18} />
          </button>
        </div>

        {/* menu */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3.5 py-2">
          <p className="px-3.5 pb-1.5 pt-3 text-[10px] font-bold uppercase tracking-wider text-navy-400/70">
            Menu Utama
          </p>
          {menuKaryawan.map(item)}

          {user?.role === 'admin' && (
            <>
              <p className="px-3.5 pb-1.5 pt-5 text-[10px] font-bold uppercase tracking-wider text-navy-400/70">
                Administrasi
              </p>
              {menuAdmin.map(item)}
            </>
          )}
        </nav>

        {/* user & logout */}
        <div className="border-t border-white/10 p-3.5">
          <div className="mb-2.5 flex items-center gap-3 rounded-xl bg-white/[0.05] p-3">
            <Avatar nama={user?.fullName} size="md" />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white">{user?.fullName}</p>
              <p className="truncate text-[11px] capitalize text-navy-300">
                {user?.role === 'admin' ? 'Administrator' : 'Karyawan'}
              </p>
            </div>
          </div>
          <button
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-navy-300 transition hover:bg-rose-500/10 hover:text-rose-400"
          >
            <LogOut size={18} strokeWidth={2.1} />
            Keluar
          </button>
        </div>
      </aside>
    </>
  );
}
