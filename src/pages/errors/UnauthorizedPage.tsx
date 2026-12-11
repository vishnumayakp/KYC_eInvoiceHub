import { Box, Button, Card, CardContent, Typography } from '@mui/material';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { Link as RouterLink } from 'react-router-dom';
import BrandLogo from '../../components/common/BrandLogo';
import PageFooter from '../../components/common/PageFooter';
import { useAuth } from '../../context/AuthContext';
import { isAdminPortalRole } from '../../auth/permissions';
import usePageTitle from '../../hooks/usePageTitle';

export default function UnauthorizedPage() {
  usePageTitle('Access Restricted | SupplierKYC Connect');
  const { isAuthenticated, role } = useAuth();

  const isAdminPortal = isAdminPortalRole(role);
  const homePath = isAuthenticated
    ? isAdminPortal
      ? '/admin/dashboard'
      : '/supplier/dashboard'
    : '/login';
  const homeLabel = isAuthenticated
    ? isAdminPortal
      ? 'Back to Dashboard'
      : 'Return to My Portal'
    : 'Go to Sign In';

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'background.default',
      }}
    >
      <Box
        component="main"
        id="main-content"
        sx={{
          flexGrow: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          p: 3,
        }}
      >
        <Box sx={{ mb: 3 }}>
          <BrandLogo portal={isAdminPortal ? 'admin' : 'supplier'} />
        </Box>
        <Card variant="outlined" sx={{ maxWidth: 460, width: '100%', textAlign: 'center' }}>
          <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
            <Box
              sx={{
                width: 60,
                height: 60,
                borderRadius: '50%',
                bgcolor: 'warning.main',
                color: 'warning.contrastText',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                mx: 'auto',
                mb: 2,
              }}
              aria-hidden="true"
            >
              <LockOutlinedIcon fontSize="large" />
            </Box>
            <Typography variant="overline" color="warning.main">
              Error 403
            </Typography>
            <Typography variant="h4" component="h1" sx={{ fontWeight: 700, mt: 0.5, mb: 1 }}>
              {role === 'User' ? 'Access restricted' : 'Not authorized'}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              You do not have permission to view this page with your current account role. Contact an administrator if you need elevated access.
            </Typography>
            <Button
              component={RouterLink}
              to={homePath}
              variant="contained"
              startIcon={<ArrowBackIcon />}
              size="large"
            >
              {homeLabel}
            </Button>
          </CardContent>
        </Card>
      </Box>
      <PageFooter />
    </Box>
  );
}
