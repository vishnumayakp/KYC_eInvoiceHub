import { createTheme, type Theme } from '@mui/material/styles';

export const getTheme = (mode: 'light' | 'dark'): Theme => {
  const isLight = mode === 'light';

  return createTheme({
    palette: {
      mode,
      primary: {
        main: isLight ? '#0B5FA5' : '#4DA8EE',
        light: isLight ? '#2980B9' : '#73BEF4',
        dark: isLight ? '#084B82' : '#2B8BD6',
        contrastText: '#FFFFFF',
      },
      secondary: {
        main: isLight ? '#00897B' : '#26A69A',
        light: isLight ? '#26A69A' : '#4DB6AC',
        dark: isLight ? '#00695C' : '#00796B',
        contrastText: '#FFFFFF',
      },
      background: {
        default: isLight ? '#F4F7FB' : '#0B111A',
        paper: isLight ? '#FFFFFF' : '#131C28',
      },
      text: {
        primary: isLight ? '#1A2332' : '#F0F4F8',
        secondary: isLight ? '#5F6C7B' : '#9BA8B8',
      },
      divider: isLight ? '#E3E8EE' : '#1F2C3D',
      success: {
        main: isLight ? '#2E7D32' : '#66BB6A',
      },
      warning: {
        main: isLight ? '#ED6C02' : '#FFA726',
      },
      error: {
        main: isLight ? '#D32F2F' : '#F44336',
      },
      info: {
        main: isLight ? '#0288D1' : '#29B6F6',
      },
    },
    typography: {
      fontFamily: '"Inter", "Roboto", "Segoe UI", "Helvetica", "Arial", sans-serif',
      h4: {
        fontWeight: 700,
        letterSpacing: '-0.02em',
      },
      h5: {
        fontWeight: 700,
        letterSpacing: '-0.01em',
      },
      h6: {
        fontWeight: 600,
      },
      subtitle1: {
        fontSize: '1rem',
      },
      subtitle2: {
        fontSize: '0.875rem',
      },
      button: {
        textTransform: 'none',
        fontWeight: 600,
      },
    },
    shape: {
      borderRadius: 12,
    },
    components: {
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 10,
            padding: '8px 18px',
            boxShadow: 'none',
            '&:hover': {
              boxShadow: 'none',
            },
          },
          contained: {
            '&:hover': {
              boxShadow: 'none',
            },
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
            borderRadius: 12,
            transition: 'background-color 250ms ease, box-shadow 250ms ease',
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            borderRadius: 12,
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 10,
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            fontWeight: 600,
          },
        },
      },
    },
  });
};

export default getTheme;
