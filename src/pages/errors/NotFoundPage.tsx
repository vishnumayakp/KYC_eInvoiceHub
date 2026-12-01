import { Box, Button, Card, CardContent, Typography } from '@mui/material';
import SearchOffIcon from '@mui/icons-material/SearchOff';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { Link as RouterLink } from 'react-router-dom';
import BrandLogo from '../../components/common/BrandLogo';
import PageFooter from '../../components/common/PageFooter';
import { useAuth } from '../../context/AuthContext';
import usePageTitle from '../../hooks/usePageTitle';

export default function NotFoundPage() {
  usePageTitle('Page Not Found | SupplierKYC Connect');
  const { isAuthenticated, role } = useAuth();

  const homePath = isAuthenticated
    ? role === 'Admin'
      ? '/admin/dashboard'
      : '/supplier/dashboard'
    : '/login';
  const homeLabel = isAuthenticated ? 'Back to Dashboard' : 'Go to Sign In';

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
          <BrandLogo portal={role === 'Admin' ? 'admin' : 'supplier'} />
        </Box>
        <Card variant="outlined" sx={{ maxWidth: 460, width: '100%', textAlign: 'center' }}>
          <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
            <Box
              sx={{
                width: 60,
                height: 60,
                borderRadius: '50%',
                bgcolor: (theme) => theme.customTokens.surfaceVariant,
                color: 'primary.main',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                mx: 'auto',
                mb: 2,
              }}
              aria-hidden="true"
            >
              <SearchOffIcon fontSize="large" />
            </Box>
            <Typography variant="overline" color="primary.main">
              Error 404
            </Typography>
            <Typography variant="h4" component="h1" sx={{ fontWeight: 700, mt: 0.5, mb: 1 }}>
              Page not found
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              The page you requested does not exist or may have been moved.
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
