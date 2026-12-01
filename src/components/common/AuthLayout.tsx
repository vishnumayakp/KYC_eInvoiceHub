import React, { useEffect, useState } from 'react';
import { Box, Card, Chip, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import SpeedOutlinedIcon from '@mui/icons-material/SpeedOutlined';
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
}

const FEATURES_BY_PORTAL = {
  supplier: [
    {
      icon: <ReceiptLongOutlinedIcon fontSize="small" />,
      text: 'UAE e-Invoicing & Peppol readiness capture',
    },
    {
      icon: <VerifiedUserOutlinedIcon fontSize="small" />,
      text: 'Guided KYC sections with automatic draft saving',
    },
    {
      icon: <SpeedOutlinedIcon fontSize="small" />,
      text: 'Secure document upload & real-time status tracking',
    },
  ],
  admin: [
    {
      icon: <VerifiedUserOutlinedIcon fontSize="small" />,
      text: 'Centralized supplier KYC & compliance verification',
    },
    {
      icon: <SpeedOutlinedIcon fontSize="small" />,
      text: 'Automated risk flags & audit-ready review history',
    },
    {
      icon: <ReceiptLongOutlinedIcon fontSize="small" />,
      text: 'Bulk Excel onboarding & credential management',
    },
  ],
} as const;

export const AuthLayout: React.FC<AuthLayoutProps> = ({
  children,
  heading,
  subtitle,
  portal = 'supplier',
}) => {
  const [apiStatus, setApiStatus] = useState<'checking' | 'online' | 'offline'>('checking');

  useEffect(() => {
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
  }, []);

  const isAdmin = portal === 'admin';
  const portalLabel = isAdmin ? 'Admin Portal' : 'Supplier Portal';
  const features = FEATURES_BY_PORTAL[portal];

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: { xs: 'column', md: 'row' },
        bgcolor: 'background.default',
      }}
    >
      <SkipToContent targetId="auth-main-content" />

      {/* Brand Panel (full split on desktop, compact header on mobile) */}
      <Box
        component="aside"
        aria-label="Product overview"
        sx={{
          flex: { md: '0 0 44%', lg: '0 0 46%' },
          background: (theme) =>
            isAdmin
              ? theme.customTokens.brandGradientAdmin
              : theme.customTokens.brandGradientSupplier,
          color: 'primary.contrastText',
          p: { xs: 2.5, sm: 3.5, md: 5 },
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Geometric CSS shapes illustration (no external images) */}
        <Box
          aria-hidden="true"
          sx={{
            position: 'absolute',
            top: -80,
            right: -80,
            width: 260,
            height: 260,
            borderRadius: '50%',
            bgcolor: (theme) => alpha(theme.palette.common.white, 0.08),
            pointerEvents: 'none',
          }}
        />
        <Box
          aria-hidden="true"
          sx={{
            position: 'absolute',
            bottom: -60,
            left: -40,
            width: 220,
            height: 220,
            borderRadius: 6,
            transform: 'rotate(24deg)',
            bgcolor: (theme) => alpha(theme.palette.common.white, 0.06),
            pointerEvents: 'none',
            display: { xs: 'none', md: 'block' },
          }}
        />

        {/* Top Brand Header */}
        <Box
          sx={{
            position: 'relative',
            zIndex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1.5,
          }}
        >
          <BrandLogo portal={portal} inverted />
          <Chip
            label={portalLabel}
            size="small"
            sx={{
              bgcolor: (theme) => alpha(theme.palette.common.white, 0.18),
              color: 'primary.contrastText',
              fontWeight: 700,
              border: 1,
              borderColor: (theme) => alpha(theme.palette.common.white, 0.3),
            }}
          />
        </Box>

        {/* Middle Value Statement & Features (Desktop) */}
        <Box sx={{ position: 'relative', zIndex: 1, my: { xs: 2, md: 4 }, display: { xs: 'none', md: 'block' } }}>
          <Typography variant="h3" component="p" sx={{ fontWeight: 800, mb: 1.5, color: 'inherit' }}>
            {isAdmin
              ? 'Streamlined Supplier Compliance & Verification'
              : 'Fast, Transparent Supplier KYC & e-Invoicing Onboarding'}
          </Typography>
          <Typography variant="body1" sx={{ opacity: 0.9, mb: 3.5, maxWidth: 440 }}>
            Safari Hypermarket LLC&apos;s unified portal for UAE e-Invoicing readiness, due diligence,
            and compliance verification.
          </Typography>

          <Stack spacing={2}>
            {features.map((feat) => (
              <Box key={feat.text} sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Box
                  sx={{
                    width: 34,
                    height: 34,
                    borderRadius: 1.5,
                    bgcolor: (theme) => alpha(theme.palette.common.white, 0.16),
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                  aria-hidden="true"
                >
                  {feat.icon}
                </Box>
                <Typography variant="body2" sx={{ fontWeight: 500, opacity: 0.95 }}>
                  {feat.text}
                </Typography>
              </Box>
            ))}
          </Stack>
        </Box>

        {/* Bottom Copyright & Version */}
        <Box
          sx={{
            position: 'relative',
            zIndex: 1,
            display: { xs: 'none', md: 'flex' },
            justifyContent: 'space-between',
            alignItems: 'center',
            opacity: 0.8,
          }}
        >
          <Typography variant="caption">Safari Hypermarket LLC &bull; UAE</Typography>
          <Typography variant="caption">v{APP_VERSION}</Typography>
        </Box>
      </Box>

      {/* Right Form Panel */}
      <Box
        component="main"
        id="auth-main-content"
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          p: { xs: 2.5, sm: 4 },
          position: 'relative',
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            top: { xs: 12, sm: 20 },
            right: { xs: 12, sm: 24 },
          }}
        >
          <ThemeToggle />
        </Box>

        <Card
          elevation={0}
          sx={{
            width: '100%',
            maxWidth: 430,
            p: { xs: 3, sm: 4 },
            border: 1,
            borderColor: 'divider',
            bgcolor: 'background.paper',
            boxShadow: (theme) => theme.customTokens.elevations.raised,
          }}
        >
          <Box sx={{ mb: 3 }}>
            <Typography
              variant="overline"
              sx={{
                color: isAdmin ? 'primary.main' : 'secondary.main',
                display: 'block',
              }}
            >
              {portalLabel}
            </Typography>
            <Typography variant="h4" component="h1" sx={{ fontWeight: 700, color: 'text.primary', mt: 0.25 }}>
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

        {/* Unobtrusive API Health Indicator */}
        <Box
          sx={{
            mt: 2.5,
            display: 'flex',
            alignItems: 'center',
            gap: 0.75,
          }}
          aria-live="polite"
        >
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
      </Box>
    </Box>
  );
};

export default AuthLayout;
