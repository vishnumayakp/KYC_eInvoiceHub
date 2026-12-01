import React from 'react';
import { Box, Typography } from '@mui/material';

interface BrandLogoProps {
  portal?: 'admin' | 'supplier';
  inverted?: boolean;
  compact?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  portal = 'supplier',
  inverted = false,
  compact = false,
}) => {
  const accentColor = portal === 'admin' ? 'primary' : 'secondary';

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
      <Box
        sx={{
          width: compact ? 32 : 38,
          height: compact ? 32 : 38,
          borderRadius: 2,
          bgcolor: inverted ? 'background.paper' : `${accentColor}.main`,
          color: inverted ? `${accentColor}.main` : `${accentColor}.contrastText`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontWeight: 800,
          fontSize: compact ? '0.95rem' : '1.1rem',
          flexShrink: 0,
        }}
        aria-hidden="true"
      >
        S
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography
          variant={compact ? 'body2' : 'subtitle1'}
          sx={{
            fontWeight: 800,
            lineHeight: 1.2,
            color: inverted ? 'primary.contrastText' : 'text.primary',
          }}
          noWrap
        >
          SupplierKYC Connect
        </Typography>
        <Typography
          variant="caption"
          sx={{
            display: 'block',
            letterSpacing: '0.04em',
            color: inverted ? 'primary.contrastText' : 'text.secondary',
            opacity: inverted ? 0.85 : 1,
          }}
          noWrap
        >
          Safari Hypermarket LLC
        </Typography>
      </Box>
    </Box>
  );
};

export default BrandLogo;
