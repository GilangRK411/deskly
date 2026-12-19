import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import ProtectedRoute from './components/routing/ProtectedRoute.jsx';
import AdminRoute from './components/routing/AdminRoute.jsx';
import LoginPage from './pages/LoginPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import RiwayatPage from './pages/RiwayatPage.jsx';
import ProfilPage from './pages/ProfilPage.jsx';
import HelpPage from './pages/HelpPage.jsx';
import AdminDashboardPage from './pages/admin/AdminDashboardPage.jsx';
import KelolaKaryawanPage from './pages/admin/KelolaKaryawanPage.jsx';

/**
 * Struktur route:
 * /login                 -> publik
 * /  /riwayat  /profil  /bantuan -> butuh login (karyawan & admin)
 * /admin  /admin/karyawan -> khusus role admin
 */
export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/riwayat" element={<RiwayatPage />} />
            <Route path="/profil" element={<ProfilPage />} />
            <Route path="/bantuan" element={<HelpPage />} />

            <Route element={<AdminRoute />}>
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/admin/karyawan" element={<KelolaKaryawanPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </ToastProvider>
  );
}
