import { Chip, type ChipProps } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import EditNoteIcon from '@mui/icons-material/EditNote';
import ErrorOutlinedIcon from '@mui/icons-material/ErrorOutlined';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import SaveIcon from '@mui/icons-material/Save';
import type { ReactElement } from 'react';
import type { SectionDisplayStatus } from '../../types/supplierForm';

interface BadgeConfig {
  label: string;
  color: ChipProps['color'];
  variant: ChipProps['variant'];
  icon: ReactElement;
}

const CONFIG: Record<SectionDisplayStatus, BadgeConfig> = {
  NotStarted: { label: 'Not Started', color: 'default', variant: 'outlined', icon: <RadioButtonUncheckedIcon /> },
  Saved: { label: 'Saved', color: 'info', variant: 'filled', icon: <SaveIcon /> },
  Completed: { label: 'Completed', color: 'success', variant: 'filled', icon: <CheckCircleIcon /> },
  Incomplete: { label: 'Incomplete', color: 'warning', variant: 'filled', icon: <ErrorOutlinedIcon /> },
  Unsaved: { label: 'Unsaved changes', color: 'warning', variant: 'outlined', icon: <EditNoteIcon /> },
};

export const SECTION_STATUS_LABEL: Record<SectionDisplayStatus, string> = {
  NotStarted: CONFIG.NotStarted.label,
  Saved: CONFIG.Saved.label,
  Completed: CONFIG.Completed.label,
  Incomplete: CONFIG.Incomplete.label,
  Unsaved: CONFIG.Unsaved.label,
};

interface SectionStatusBadgeProps {
  status: SectionDisplayStatus;
  size?: ChipProps['size'];
}

/** Icon + text status badge (never colour alone). */
export default function SectionStatusBadge({ status, size = 'small' }: SectionStatusBadgeProps) {
  const cfg = CONFIG[status];
  return (
    <Chip
      icon={cfg.icon}
      label={cfg.label}
      color={cfg.color}
      variant={cfg.variant}
      size={size}
      data-status={status}
      sx={{ fontWeight: 600 }}
    />
  );
}
