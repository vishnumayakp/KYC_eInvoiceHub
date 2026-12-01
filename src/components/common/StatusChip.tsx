import React from 'react';
import { Chip, type ChipProps } from '@mui/material';
import EditNoteIcon from '@mui/icons-material/EditNote';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import SendIcon from '@mui/icons-material/Send';
import HourglassTopIcon from '@mui/icons-material/HourglassTop';
import PriorityHighIcon from '@mui/icons-material/PriorityHigh';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';

export type SubmissionStatus =
  | 'Draft'
  | 'FormCompleted'
  | 'FormSubmitted'
  | 'UnderAdminReview'
  | 'AdditionalInformationRequired'
  | 'Approved'
  | 'Rejected';

interface StatusChipProps {
  status: SubmissionStatus | string;
  size?: ChipProps['size'];
}

interface StatusConfig {
  label: string;
  color: ChipProps['color'];
  icon: React.ReactElement;
}

export const getStatusChipConfig = (status: string): StatusConfig => {
  switch (status) {
    case 'Draft':
      return { label: 'Draft', color: 'default', icon: <EditNoteIcon fontSize="small" /> };
    case 'FormCompleted':
      return { label: 'Form Completed', color: 'info', icon: <TaskAltIcon fontSize="small" /> };
    case 'FormSubmitted':
      return { label: 'Submitted', color: 'primary', icon: <SendIcon fontSize="small" /> };
    case 'UnderAdminReview':
      return { label: 'Under Review', color: 'warning', icon: <HourglassTopIcon fontSize="small" /> };
    case 'AdditionalInformationRequired':
      return { label: 'Action Required', color: 'error', icon: <PriorityHighIcon fontSize="small" /> };
    case 'Approved':
      return { label: 'Approved', color: 'success', icon: <CheckCircleIcon fontSize="small" /> };
    case 'Rejected':
      return { label: 'Rejected', color: 'error', icon: <CancelIcon fontSize="small" /> };
    default:
      return { label: status, color: 'default', icon: <InfoOutlinedIcon fontSize="small" /> };
  }
};

/** Single canonical status indicator across the app — always pairs icon + text. */
export const StatusChip: React.FC<StatusChipProps> = ({ status, size = 'small' }) => {
  const { label, color, icon } = getStatusChipConfig(status);
  return (
    <Chip
      icon={icon}
      label={label}
      color={color}
      size={size}
      sx={{ fontWeight: 600 }}
      data-testid={`status-chip-${status}`}
    />
  );
};

export default StatusChip;
