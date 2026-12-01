import React from 'react';
import { Box, Grid, Typography } from '@mui/material';

export interface FieldGridItem {
  label: string;
  value: React.ReactNode;
  fullWidth?: boolean;
}

interface FieldGridProps {
  items: FieldGridItem[];
  columns?: 2 | 3;
}

export const FieldGrid: React.FC<FieldGridProps> = ({ items, columns = 2 }) => {
  const mdSize = columns === 3 ? 4 : 6;

  return (
    <Grid container spacing={2}>
      {items.map((item) => {
        const isEmpty =
          item.value === null ||
          item.value === undefined ||
          (typeof item.value === 'string' && item.value.trim() === '');

        return (
          <Grid size={{ xs: 12, sm: item.fullWidth ? 12 : 6, md: item.fullWidth ? 12 : mdSize }} key={item.label}>
            <Box
              sx={{
                p: 1.5,
                borderRadius: 1.5,
                bgcolor: (theme) => theme.customTokens.surfaceVariant,
                height: '100%',
              }}
            >
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: 'block' }}>
                {item.label}
              </Typography>
              <Typography
                variant="body2"
                component="div"
                sx={{
                  mt: 0.5,
                  fontWeight: isEmpty ? 400 : 500,
                  color: isEmpty ? 'text.secondary' : 'text.primary',
                  fontStyle: isEmpty ? 'italic' : 'normal',
                  wordBreak: 'break-word',
                }}
              >
                {isEmpty ? 'Not provided' : item.value}
              </Typography>
            </Box>
          </Grid>
        );
      })}
    </Grid>
  );
};

export default FieldGrid;
