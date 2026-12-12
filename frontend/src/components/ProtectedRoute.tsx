import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../context/auth';

// Convenience for the user only. The API enforces the real permissions.
export function ProtectedRoute({ adminOnly = false }: { adminOnly?: boolean }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (adminOnly && user.role !== 'admin') return <Navigate to="/" replace />;
  return <Outlet />;
}
