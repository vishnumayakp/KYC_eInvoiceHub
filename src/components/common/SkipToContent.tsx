import React from 'react';
import { Link } from '@mui/material';

interface SkipToContentProps {
  targetId?: string;
}

/** Accessible keyboard-only skip link that reveals on focus. */
export const SkipToContent: React.FC<SkipToContentProps> = ({ targetId = 'main-content' }) => {
  return (
    <Link
      href={`#${targetId}`}
      underline="none"
      sx={{
        position: 'fixed',
        top: -100,
        left: 16,
        zIndex: (theme) => theme.zIndex.tooltip + 20,
        px: 2,
        py: 1,
        borderRadius: 1,
        bgcolor: 'primary.main',
        color: 'primary.contrastText',
        fontWeight: 700,
        fontSize: '0.875rem',
        '&:focus': {
          top: 12,
        },
      }}
    >
      Skip to main content
    </Link>
  );
};

export default SkipToContent;
