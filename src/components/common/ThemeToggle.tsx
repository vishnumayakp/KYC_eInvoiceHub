import React from 'react';
import { IconButton, Tooltip } from '@mui/material';
import LightModeIcon from '@mui/icons-material/LightMode';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import { useThemeMode } from '../../context/ThemeModeContext';

interface ThemeToggleProps {
  size?: 'small' | 'medium' | 'large';
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ size = 'medium' }) => {
  const { mode, toggleMode } = useThemeMode();
  const isDark = mode === 'dark';

  return (
    <Tooltip title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}>
      <IconButton
        onClick={toggleMode}
        color="inherit"
        size={size}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        sx={{
          borderRadius: 2,
          transition: 'transform 200ms ease',
          '&:hover': {
            transform: 'rotate(15deg)',
          },
        }}
      >
        {isDark ? <LightModeIcon fontSize={size} /> : <DarkModeIcon fontSize={size} />}
      </IconButton>
    </Tooltip>
  );
};

export default ThemeToggle;
