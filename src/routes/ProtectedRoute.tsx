import { Box, CircularProgress } from '@mui/material';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth, type UserRole } from '../context/AuthContext';

interface ProtectedRouteProps {
  allowedRoles: Array<Exclude<UserRole, null>>;
  requirePasswordChanged?: boolean;
}

export default function ProtectedRoute({
  allowedRoles,
  requirePasswordChanged = true,
}: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, role, isDefaultPassword } = useAuth();

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!isAuthenticated || !role) {
    const fallbackLogin = allowedRoles.includes('Admin') ? '/admin/login' : '/supplier/login';
    return <Navigate to={fallbackLogin} replace />;
  }

  // Cross-role guard: Admin cannot visit supplier routes, Supplier cannot visit admin routes
  if (!allowedRoles.includes(role)) {
    return <Navigate to={role === 'Admin' ? '/admin/dashboard' : '/supplier/dashboard'} replace />;
  }

  // Supplier password guard
  if (role === 'Supplier') {
    if (requirePasswordChanged && isDefaultPassword) {
      return <Navigate to="/supplier/change-password" replace />;
    }

    if (!requirePasswordChanged && !isDefaultPassword) {
      return <Navigate to="/supplier/dashboard" replace />;
    }
  }

  return <Outlet />;
}
