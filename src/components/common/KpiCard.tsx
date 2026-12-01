import React from 'react';
import { Card, CardContent, Box, Typography } from '@mui/material';

interface KpiCardProps {
  label: string;
  value: number | string;
  icon: React.ReactNode;
  color?: 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info';
}

export const KpiCard: React.FC<KpiCardProps> = ({ label, value, icon, color = 'primary' }) => {
  return (
    <Card
      variant="outlined"
      sx={{
        height: '100%',
        position: 'relative',
        overflow: 'hidden',
        borderLeft: 4,
        borderLeftColor: `${color}.main`,
        transition: 'transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease',
        '&:hover': {
          transform: 'translateY(-2px)',
          boxShadow: (theme) => theme.customTokens?.elevations?.raised ?? theme.shadows[2],
        },
      }}
    >
      <CardContent
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
          p: 2.5,
          '&:last-child': { pb: 2.5 },
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }} noWrap>
            {label}
          </Typography>
          <Typography
            variant="h3"
            component="p"
            sx={{ fontWeight: 800, mt: 0.5, color: 'text.primary', fontVariantNumeric: 'tabular-nums' }}
          >
            {value}
          </Typography>
        </Box>
        <Box
          sx={{
            width: 48,
            height: 48,
            borderRadius: 2,
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            bgcolor: `${color}.main`,
            color: `${color}.contrastText`,
          }}
          aria-hidden="true"
        >
          {icon}
        </Box>
      </CardContent>
    </Card>
  );
};

export default KpiCard;
