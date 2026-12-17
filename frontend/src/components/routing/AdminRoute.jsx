import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { LoadingPage } from '../ui/Spinner.jsx';

/** AdminRoute - hanya untuk role admin */
export default function AdminRoute() {
  const { user, loading } = useAuth();

  if (loading) return <LoadingPage label="Memeriksa sesi..." />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'admin') return <Navigate to="/" replace />;
  return <Outlet />;
}
