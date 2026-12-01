import { Box, CircularProgress, Typography } from '@mui/material';
import { clampPercent } from './FormProgressBar';

interface ProgressRingProps {
  percent: number;
  size?: number;
  label?: string;
}

/** Circular progress with the percentage in the centre. */
export default function ProgressRing({ percent, size = 112, label = 'complete' }: ProgressRingProps) {
  const value = clampPercent(percent);
  return (
    <Box
      sx={{ position: 'relative', display: 'inline-flex', width: size, height: size }}
      role="img"
      aria-label={`Form ${value}% ${label}`}
    >
      <CircularProgress
        variant="determinate"
        value={100}
        size={size}
        thickness={4}
        aria-hidden="true"
        sx={{ color: 'action.hover', position: 'absolute', inset: 0 }}
      />
      <CircularProgress
        variant="determinate"
        value={value}
        size={size}
        thickness={4}
        aria-label={`Form ${value}% ${label}`}
        color={value === 100 ? 'success' : 'primary'}
        sx={{ position: 'absolute', inset: 0, '& circle': { strokeLinecap: 'round' } }}
      />
      <Box sx={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <Typography variant="h5" component="span" sx={{ fontWeight: 800, lineHeight: 1 }} data-testid="progress-ring-value">
          {value}%
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {label}
        </Typography>
      </Box>
    </Box>
  );
}
