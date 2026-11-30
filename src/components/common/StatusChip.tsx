import React from 'react';
import { Chip, type ChipProps } from '@mui/material';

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

export const StatusChip: React.FC<StatusChipProps> = ({ status, size = 'small' }) => {
  let label = status;
  let color: ChipProps['color'] = 'default';

  switch (status) {
    case 'Draft':
      label = 'Draft';
      color = 'default';
      break;
    case 'FormCompleted':
      label = 'Form Completed';
      color = 'info';
      break;
    case 'FormSubmitted':
      label = 'Submitted';
      color = 'primary';
      break;
    case 'UnderAdminReview':
      label = 'Under Review';
      color = 'warning';
      break;
    case 'AdditionalInformationRequired':
      label = 'Action Required';
      color = 'error';
      break;
    case 'Approved':
      label = 'Approved';
      color = 'success';
      break;
    case 'Rejected':
      label = 'Rejected';
      color = 'error';
      break;
    default:
      label = status;
      color = 'default';
  }

  return <Chip label={label} color={color} size={size} sx={{ fontWeight: 600 }} />;
};

export default StatusChip;
