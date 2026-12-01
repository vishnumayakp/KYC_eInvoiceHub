import { alpha, createTheme, type Theme } from '@mui/material/styles';
import {
  COLOR_TOKENS,
  FONT_FAMILY_SYSTEM,
  RADIUS,
  SPACING_BASE,
  type PaletteTokens,
  type ThemeMode,
} from './tokens';

declare module '@mui/material/styles' {
  interface Theme {
    customTokens: {
      surfaceVariant: string;
      focusRing: string;
      inkCanvas: string;
      brandGradientAdmin: string;
      brandGradientSupplier: string;
      radius: typeof RADIUS;
      elevations: PaletteTokens['elevations'];
    };
  }
  interface ThemeOptions {
    customTokens?: {
      surfaceVariant: string;
      focusRing: string;
      inkCanvas: string;
      brandGradientAdmin: string;
      brandGradientSupplier: string;
      radius: typeof RADIUS;
      elevations: PaletteTokens['elevations'];
    };
  }
}

export const getTheme = (mode: ThemeMode): Theme => {
  const isLight = mode === 'light';
  const tokens = COLOR_TOKENS[mode];

  return createTheme({
    spacing: SPACING_BASE,
    palette: {
      mode,
      primary: tokens.primary,
      secondary: tokens.secondary,
      success: tokens.success,
      warning: tokens.warning,
      error: tokens.error,
      info: tokens.info,
      background: {
        default: tokens.background.default,
        paper: tokens.background.paper,
      },
      text: {
        primary: tokens.text.primary,
        secondary: tokens.text.secondary,
      },
      divider: tokens.divider,
    },
    customTokens: {
      surfaceVariant: tokens.background.surfaceVariant,
      focusRing: tokens.focusRing,
      inkCanvas: tokens.inkCanvas,
      brandGradientAdmin: tokens.brandGradientAdmin,
      brandGradientSupplier: tokens.brandGradientSupplier,
      radius: RADIUS,
      elevations: tokens.elevations,
    },
    typography: {
      fontFamily: FONT_FAMILY_SYSTEM,
      h1: { fontSize: '2.25rem', fontWeight: 800, lineHeight: 1.2, letterSpacing: '-0.025em' },
      h2: { fontSize: '1.875rem', fontWeight: 700, lineHeight: 1.25, letterSpacing: '-0.02em' },
      h3: { fontSize: '1.5rem', fontWeight: 700, lineHeight: 1.3, letterSpacing: '-0.015em' },
      h4: { fontSize: '1.375rem', fontWeight: 700, lineHeight: 1.3, letterSpacing: '-0.015em' },
      h5: { fontSize: '1.15rem', fontWeight: 700, lineHeight: 1.35, letterSpacing: '-0.01em' },
      h6: { fontSize: '1rem', fontWeight: 600, lineHeight: 1.4 },
      subtitle1: { fontSize: '1rem', fontWeight: 500, lineHeight: 1.5 },
      subtitle2: { fontSize: '0.875rem', fontWeight: 600, lineHeight: 1.45 },
      body1: { fontSize: '0.95rem', lineHeight: 1.55 },
      body2: { fontSize: '0.875rem', lineHeight: 1.5 },
      caption: { fontSize: '0.775rem', lineHeight: 1.4 },
      overline: { fontSize: '0.725rem', fontWeight: 700, letterSpacing: '0.1em', lineHeight: 1.4 },
      button: { textTransform: 'none', fontWeight: 600, letterSpacing: '0.01em' },
    },
    shape: {
      borderRadius: RADIUS.md,
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          html: {
            scrollBehavior: 'smooth',
          },
          body: {
            overflowX: 'hidden',
          },
          'a:focus-visible, button:focus-visible, input:focus-visible, select:focus-visible, textarea:focus-visible, [tabindex]:focus-visible':
            {
              outline: `2px solid ${tokens.focusRing}`,
              outlineOffset: '2px',
            },
          '@media (prefers-reduced-motion: reduce)': {
            '*, *::before, *::after': {
              animationDuration: '0.01ms !important',
              animationIterationCount: '1 !important',
              transitionDuration: '0.01ms !important',
              scrollBehavior: 'auto !important',
            },
          },
        },
      },
      MuiButton: {
        defaultProps: {
          disableElevation: true,
        },
        styleOverrides: {
          root: {
            borderRadius: RADIUS.sm,
            minHeight: 38,
            padding: '7px 16px',
            boxShadow: 'none',
            transition: 'background-color 160ms ease, border-color 160ms ease, transform 140ms ease',
            '&:hover': {
              boxShadow: 'none',
            },
            '&:focus-visible': {
              outline: `2px solid ${tokens.focusRing}`,
              outlineOffset: 2,
            },
          },
          sizeSmall: {
            minHeight: 32,
            padding: '5px 12px',
            fontSize: '0.825rem',
          },
          sizeLarge: {
            minHeight: 44,
            padding: '10px 22px',
            fontSize: '0.95rem',
          },
        },
      },
      MuiIconButton: {
        styleOverrides: {
          root: {
            borderRadius: RADIUS.sm,
            '&:focus-visible': {
              outline: `2px solid ${tokens.focusRing}`,
              outlineOffset: 2,
            },
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
            borderRadius: RADIUS.md,
            transition: 'background-color 200ms ease, border-color 200ms ease, box-shadow 200ms ease',
          },
        },
      },
      MuiCard: {
        defaultProps: {
          elevation: 0,
        },
        styleOverrides: {
          root: {
            borderRadius: RADIUS.md,
            border: `1px solid ${tokens.divider}`,
            boxShadow: isLight ? tokens.elevations.flat : tokens.elevations.flat,
          },
        },
      },
      MuiTextField: {
        defaultProps: {
          variant: 'outlined',
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: RADIUS.sm,
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
              borderWidth: 2,
            },
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            borderRadius: RADIUS.sm,
            fontWeight: 600,
          },
        },
      },
      MuiTableHead: {
        styleOverrides: {
          root: {
            '& .MuiTableCell-head': {
              backgroundColor: tokens.background.surfaceVariant,
              color: tokens.text.primary,
              fontWeight: 700,
              borderBottom: `1px solid ${tokens.divider}`,
              whiteSpace: 'nowrap',
            },
          },
        },
      },
      MuiTableRow: {
        styleOverrides: {
          root: {
            '&:nth-of-type(even)': {
              backgroundColor: alpha(tokens.background.surfaceVariant, isLight ? 0.35 : 0.25),
            },
            '&.MuiTableRow-hover:hover': {
              backgroundColor: alpha(tokens.primary.main, isLight ? 0.06 : 0.12),
            },
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            borderRadius: RADIUS.lg,
            border: isLight ? 'none' : `1px solid ${tokens.divider}`,
            boxShadow: tokens.elevations.overlay,
          },
        },
      },
      MuiTabs: {
        styleOverrides: {
          indicator: {
            height: 3,
            borderRadius: '3px 3px 0 0',
          },
        },
      },
      MuiTab: {
        styleOverrides: {
          root: {
            textTransform: 'none',
            fontWeight: 600,
            minHeight: 44,
          },
        },
      },
      MuiTooltip: {
        defaultProps: {
          arrow: true,
        },
        styleOverrides: {
          tooltip: {
            borderRadius: RADIUS.sm,
            fontSize: '0.78rem',
            fontWeight: 500,
          },
        },
      },
      MuiSnackbar: {
        defaultProps: {
          anchorOrigin: { vertical: 'bottom', horizontal: 'center' },
        },
      },
      MuiAlert: {
        styleOverrides: {
          root: {
            borderRadius: RADIUS.sm,
          },
        },
      },
      MuiSkeleton: {
        defaultProps: {
          animation: 'wave',
        },
        styleOverrides: {
          rounded: {
            borderRadius: RADIUS.sm,
          },
        },
      },
      MuiDrawer: {
        styleOverrides: {
          paper: {
            borderRadius: 0,
          },
        },
      },
      MuiAppBar: {
        defaultProps: {
          elevation: 0,
        },
        styleOverrides: {
          root: {
            borderRadius: 0,
          },
        },
      },
    },
  });
};

export default getTheme;
