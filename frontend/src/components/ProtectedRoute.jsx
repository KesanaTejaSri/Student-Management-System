import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import LoadingSpinner from './LoadingSpinner';

export default function ProtectedRoute({ allowedRoles }) {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return <LoadingSpinner label="Verifying session..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const normalizedRole = user.role === 'FACULTY' ? 'TEACHER' : user.role;
  if (allowedRoles && !allowedRoles.includes(normalizedRole)) {
    const fallback = normalizedRole === 'STUDENT' ? '/profile' : '/dashboard';
    return <Navigate to={fallback} replace />;
  }

  return <Outlet />;
}
