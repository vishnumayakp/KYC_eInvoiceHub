import React from 'react';
import { Box, Typography } from '@mui/material';
import { APP_VERSION } from '../../theme/tokens';

export const PageFooter: React.FC = () => {
  return (
    <Box
      component="footer"
      sx={{
        py: 2,
        px: 2.5,
        mt: 'auto',
        borderTop: 1,
        borderColor: 'divider',
        bgcolor: 'background.paper',
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 1,
        pb: 'calc(16px + env(safe-area-inset-bottom, 0px))',
      }}
    >
      <Typography variant="caption" color="text.secondary">
        Safari Hypermarket LLC &bull; SupplierKYC Connect &mdash; UAE e-Invoicing &amp; KYC Onboarding
      </Typography>
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
        v{APP_VERSION}
      </Typography>
    </Box>
  );
};

export default PageFooter;
