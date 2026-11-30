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
        transition: 'transform 200ms ease, box-shadow 200ms ease',
        '&:hover': {
          transform: 'translateY(-2px)',
          boxShadow: (theme) =>
            theme.palette.mode === 'light'
              ? '0 6px 20px rgba(0,0,0,0.06)'
              : '0 6px 20px rgba(0,0,0,0.4)',
        },
      }}
    >
      <CardContent
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          p: 2.5,
          '&:last-child': { pb: 2.5 },
        }}
      >
        <Box>
          <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
            {label}
          </Typography>
          <Typography variant="h4" sx={{ fontWeight: 700, mt: 0.5, color: 'text.primary' }}>
            {value}
          </Typography>
        </Box>
        <Box
          sx={{
            width: 48,
            height: 48,
            borderRadius: 2.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: (theme) =>
              theme.palette.mode === 'light'
                ? `${color}.light`
                : `${color}.dark`,
            color: '#FFFFFF',
            opacity: 0.9,
          }}
        >
          {icon}
        </Box>
      </CardContent>
    </Card>
  );
};

export default KpiCard;
