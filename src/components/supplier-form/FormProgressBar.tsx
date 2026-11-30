import { Box, LinearProgress, Typography } from '@mui/material';

interface FormProgressBarProps {
  percent: number;
  completedCount: number;
  totalSections: number;
}

export const clampPercent = (value: number): number => Math.min(100, Math.max(0, Math.round(value)));

export default function FormProgressBar({ percent, completedCount, totalSections }: FormProgressBarProps) {
  const value = clampPercent(percent);
  return (
    <Box sx={{ minWidth: 180, flexGrow: 1 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mb: 0.5, gap: 1 }}>
        <Typography variant="caption" color="text.secondary" data-testid="progress-count">
          {completedCount} of {totalSections} sections complete
        </Typography>
        <Typography variant="caption" sx={{ fontWeight: 700, color: 'primary.main' }} data-testid="progress-percent">
          {value}%
        </Typography>
      </Box>
      <LinearProgress
        variant="determinate"
        value={value}
        aria-label={`Form completion ${value}%`}
        sx={{ height: 6, borderRadius: 3, bgcolor: 'action.hover' }}
      />
    </Box>
  );
}
