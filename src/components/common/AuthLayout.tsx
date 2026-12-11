import React, { useEffect, useState } from 'react';
import { Box, Card, Chip, Typography } from '@mui/material';
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord';
import ThemeToggle from './ThemeToggle';
import BrandLogo from './BrandLogo';
import SkipToContent from './SkipToContent';
import axiosInstance from '../../api/axiosInstance';
import { APP_VERSION } from '../../theme/tokens';

interface AuthLayoutProps {
  children: React.ReactNode;
  heading: string;
  subtitle?: string;
  portal?: 'admin' | 'supplier';
  showStatusFooter?: boolean;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({
  children,
  heading,
  subtitle,
  portal = 'supplier',
  showStatusFooter = true,
}) => {
  const [apiStatus, setApiStatus] = useState<'checking' | 'online' | 'offline'>('checking');

  useEffect(() => {
    if (!showStatusFooter) return;
    let mounted = true;
    axiosInstance
      .get('/api/health', { timeout: 3500 })
      .then(() => {
        if (mounted) setApiStatus('online');
      })
      .catch(() => {
        if (mounted) setApiStatus('offline');
      });
    return () => {
      mounted = false;
    };
  }, [showStatusFooter]);

  const isAdmin = portal === 'admin';
  const portalLabel = isAdmin ? 'Admin Portal' : 'Supplier Portal';

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        bgcolor: 'background.default',
        p: { xs: 2.5, sm: 4 },
        position: 'relative',
      }}
    >
      <SkipToContent targetId="auth-main-content" />

      {/* Theme Mode Toggle (Top Right) */}
      <Box
        sx={{
          position: 'absolute',
          top: { xs: 14, sm: 22 },
          right: { xs: 14, sm: 24 },
        }}
      >
        <ThemeToggle />
      </Box>

      {/* Centered Login Card */}
      <Box
        component="main"
        id="auth-main-content"
        sx={{
          width: '100%',
          maxWidth: 440,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <Card
          elevation={0}
          sx={{
            width: '100%',
            p: { xs: 3, sm: 4 },
            border: 1,
            borderColor: 'divider',
            bgcolor: 'background.paper',
            boxShadow: (theme) => theme.customTokens?.elevations?.raised ?? theme.shadows[2],
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1.5,
              mb: 3,
              pb: 2,
              borderBottom: 1,
              borderColor: 'divider',
            }}
          >
            <BrandLogo portal={portal} compact />
            <Chip
              label={portalLabel}
              size="small"
              color={isAdmin ? 'primary' : 'secondary'}
              variant="outlined"
              sx={{ fontWeight: 700 }}
            />
          </Box>

          <Box sx={{ mb: 3 }}>
            <Typography
              variant="h4"
              component="h1"
              sx={{ fontWeight: 700, color: 'text.primary' }}
            >
              {heading}
            </Typography>
            {subtitle && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {subtitle}
              </Typography>
            )}
          </Box>

          {children}
        </Card>

        {/* Unobtrusive API Health & Version Indicator */}
        {showStatusFooter && (
          <Box
            sx={{
              mt: 2.5,
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
            }}
            aria-live="polite"
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <FiberManualRecordIcon
                sx={{
                  fontSize: 10,
                  color:
                    apiStatus === 'online'
                      ? 'success.main'
                      : apiStatus === 'offline'
                        ? 'warning.main'
                        : 'text.secondary',
                }}
              />
              <Typography variant="caption" color="text.secondary">
                {apiStatus === 'online'
                  ? 'Service online'
                  : apiStatus === 'offline'
                    ? 'Service status unavailable'
                    : 'Checking service status...'}
              </Typography>
            </Box>
            <Typography variant="caption" color="text.secondary">
              &bull; v{APP_VERSION}
            </Typography>
          </Box>
        )}
      </Box>
    </Box>
  );
};

export default AuthLayout;
