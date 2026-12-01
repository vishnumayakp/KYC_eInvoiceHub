import React from 'react';
import { Box, Card, CardContent, Grid, Skeleton, Stack } from '@mui/material';

export type LoadingVariant = 'dashboard' | 'table' | 'detail' | 'form' | 'page';

interface LoadingStateProps {
  variant?: LoadingVariant;
  rows?: number;
}

export const LoadingState: React.FC<LoadingStateProps> = ({ variant = 'page', rows = 5 }) => {
  if (variant === 'dashboard') {
    return (
      <Box aria-busy="true" aria-label="Loading dashboard">
        <Skeleton variant="text" width={240} height={38} sx={{ mb: 1 }} />
        <Skeleton variant="text" width={360} height={22} sx={{ mb: 3 }} />
        <Grid container spacing={2.5} sx={{ mb: 3 }}>
          {Array.from({ length: 4 }).map((_, i) => (
            <Grid size={{ xs: 12, sm: 6, md: 3 }} key={i}>
              <Skeleton variant="rounded" height={106} />
            </Grid>
          ))}
        </Grid>
        <Skeleton variant="rounded" height={140} sx={{ mb: 3 }} />
        <Skeleton variant="rounded" height={240} />
      </Box>
    );
  }

  if (variant === 'table') {
    return (
      <Stack spacing={1.25} sx={{ p: 2 }} aria-busy="true" aria-label="Loading table rows">
        <Skeleton variant="rounded" height={40} />
        {Array.from({ length: rows }).map((_, i) => (
          <Skeleton key={i} variant="rounded" height={48} />
        ))}
      </Stack>
    );
  }

  if (variant === 'detail') {
    return (
      <Box aria-busy="true" aria-label="Loading details">
        <Skeleton variant="rounded" height={84} sx={{ mb: 2.5 }} />
        <Skeleton variant="rounded" height={48} sx={{ mb: 2.5 }} />
        <Card variant="outlined">
          <CardContent>
            <Grid container spacing={2}>
              {Array.from({ length: 6 }).map((_, i) => (
                <Grid size={{ xs: 12, sm: 6 }} key={i}>
                  <Skeleton variant="text" width="40%" height={18} />
                  <Skeleton variant="text" width="80%" height={26} />
                </Grid>
              ))}
            </Grid>
          </CardContent>
        </Card>
      </Box>
    );
  }

  if (variant === 'form') {
    return (
      <Stack spacing={2} aria-busy="true" aria-label="Loading form section">
        <Skeleton variant="text" width="35%" height={28} />
        <Grid container spacing={2}>
          {Array.from({ length: 4 }).map((_, i) => (
            <Grid size={{ xs: 12, sm: 6 }} key={i}>
              <Skeleton variant="rounded" height={44} />
            </Grid>
          ))}
        </Grid>
        <Skeleton variant="rounded" height={88} />
      </Stack>
    );
  }

  return (
    <Box sx={{ p: { xs: 2, sm: 3 } }} aria-busy="true" aria-label="Loading page">
      <Skeleton variant="text" width={220} height={36} sx={{ mb: 1.5 }} />
      <Skeleton variant="rounded" height={180} sx={{ mb: 2 }} />
      <Skeleton variant="rounded" height={240} />
    </Box>
  );
};

export default LoadingState;
