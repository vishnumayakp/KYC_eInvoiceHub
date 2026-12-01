import React, { useEffect, useState } from 'react';
import { Box, LinearProgress } from '@mui/material';
import { useLocation } from 'react-router-dom';

/** Top progress indicator triggered smoothly on route navigation. */
export const RouteProgressBar: React.FC = () => {
  const location = useLocation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(true);
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [location.pathname, location.search]);

  if (!visible) return null;

  return (
    <Box
      role="progressbar"
      aria-label="Navigating to page"
      data-testid="route-progress-bar"
      sx={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: (theme) => theme.zIndex.tooltip + 10,
        pointerEvents: 'none',
      }}
    >
      <LinearProgress color="primary" sx={{ height: 3 }} />
    </Box>
  );
};

export default RouteProgressBar;
