import React from 'react';
import { Box, Card, Typography, Container } from '@mui/material';
import ThemeToggle from './ThemeToggle';

interface AuthLayoutProps {
  children: React.ReactNode;
  heading: string;
  subtitle?: string;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({ children, heading, subtitle }) => {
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
      {/* Theme Mode Toggle (Top Right) */}
      <Box
        sx={{
          position: 'absolute',
          top: { xs: 16, sm: 24 },
          right: { xs: 16, sm: 24 },
        }}
      >
        <ThemeToggle />
      </Box>

      {/* Centered Login Card */}
      <Container maxWidth="xs" disableGutters sx={{ width: '100%' }}>
        <Card
          elevation={0}
          sx={{
            p: { xs: 3.5, sm: 4.5 },
            border: 1,
            borderColor: 'divider',
            bgcolor: 'background.paper',
            borderRadius: 3,
            boxShadow: (theme) =>
              theme.palette.mode === 'light'
                ? '0 10px 30px rgba(0, 0, 0, 0.05)'
                : '0 10px 30px rgba(0, 0, 0, 0.35)',
          }}
        >
          <Box sx={{ mb: 3, textAlign: 'center' }}>
            <Typography
              variant="overline"
              sx={{
                letterSpacing: '0.12em',
                fontWeight: 700,
                color: 'primary.main',
                display: 'block',
              }}
            >
              SAFARI HYPERMARKET LLC
            </Typography>
            <Typography
              variant="h5"
              component="h1"
              sx={{ fontWeight: 700, color: 'text.primary', mt: 0.5 }}
            >
              {heading}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {subtitle}
            </Typography>
          </Box>

          {children}
        </Card>
      </Container>
    </Box>
  );
};

export default AuthLayout;
