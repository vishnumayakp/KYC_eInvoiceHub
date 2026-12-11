import { Box, CircularProgress } from '@mui/material';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth, type UserRole } from '../context/AuthContext';
import { isAdminPortalRole } from '../auth/permissions';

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
    const isAdminRoute = allowedRoles.includes('Admin') || allowedRoles.includes('User');
    const fallbackLogin = isAdminRoute ? '/admin/login' : '/supplier/login';
    return <Navigate to={fallbackLogin} replace />;
  }

  if (!allowedRoles.includes(role)) {
    // User (non-admin) trying to access an Admin-only route sees a friendly Access Restricted (403) page
    if (role === 'User' && allowedRoles.includes('Admin')) {
      return <Navigate to="/unauthorized" replace />;
    }

    // Cross-portal guard: Admin/Viewer cannot visit supplier routes, Supplier cannot visit admin routes
    return (
      <Navigate
        to={isAdminPortalRole(role) ? '/admin/dashboard' : '/supplier/dashboard'}
        replace
      />
    );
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
