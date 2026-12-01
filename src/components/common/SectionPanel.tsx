import React from 'react';
import { Box, Card, CardContent, Divider, Typography } from '@mui/material';

interface SectionPanelProps {
  title: string;
  description?: string;
  status?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

/** Reusable content section card with consistent title, status, and actions header. */
export const SectionPanel: React.FC<SectionPanelProps> = ({
  title,
  description,
  status,
  actions,
  children,
}) => {
  return (
    <Card variant="outlined">
      <CardContent sx={{ p: { xs: 2, sm: 3 }, '&:last-child': { pb: { xs: 2, sm: 3 } } }}>
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: { xs: 'flex-start', sm: 'center' },
            flexDirection: { xs: 'column', sm: 'row' },
            gap: 1.5,
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
              <Typography variant="h6" component="h2" sx={{ fontWeight: 700 }}>
                {title}
              </Typography>
              {status}
            </Box>
            {description && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {description}
              </Typography>
            )}
          </Box>
          {actions && <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>{actions}</Box>}
        </Box>
        <Divider sx={{ my: 2 }} />
        {children}
      </CardContent>
    </Card>
  );
};

export default SectionPanel;
