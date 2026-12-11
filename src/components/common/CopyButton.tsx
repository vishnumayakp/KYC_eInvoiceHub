import React, { useState } from 'react';
import { Button, IconButton, Tooltip } from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import CheckIcon from '@mui/icons-material/Check';
import { copyToClipboard } from '../../utils/clipboard';

interface CopyButtonProps {
  value: string;
  label?: string;
  ariaLabel?: string;
  size?: 'small' | 'medium';
  variant?: 'icon' | 'button';
}

export const CopyButton: React.FC<CopyButtonProps> = ({
  value,
  label = 'Copy',
  ariaLabel,
  size = 'small',
  variant = 'icon',
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const ok = await copyToClipboard(value);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const tooltipTitle = copied ? 'Copied!' : ariaLabel || label;

  if (variant === 'button') {
    return (
      <Button
        size={size}
        variant="outlined"
        color={copied ? 'success' : 'primary'}
        startIcon={copied ? <CheckIcon fontSize="small" /> : <ContentCopyIcon fontSize="small" />}
        onClick={() => void handleCopy()}
        aria-label={tooltipTitle}
      >
        {copied ? 'Copied' : label}
      </Button>
    );
  }

  return (
    <Tooltip title={tooltipTitle}>
      <IconButton
        size={size}
        color={copied ? 'success' : 'default'}
        onClick={() => void handleCopy()}
        aria-label={tooltipTitle}
      >
        {copied ? <CheckIcon fontSize="small" /> : <ContentCopyIcon fontSize="small" />}
      </IconButton>
    </Tooltip>
  );
};

export default CopyButton;
