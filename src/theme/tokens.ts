/**
 * Centralized Design System Tokens for SupplierKYC Connect (Safari Hypermarket LLC).
 * ALL raw color hex/rgba values in the entire frontend live exclusively in this file.
 */

export type ThemeMode = 'light' | 'dark';

export interface PaletteTokens {
  primary: { main: string; light: string; dark: string; contrastText: string };
  secondary: { main: string; light: string; dark: string; contrastText: string };
  success: { main: string; light: string; dark: string; contrastText: string };
  warning: { main: string; light: string; dark: string; contrastText: string };
  error: { main: string; light: string; dark: string; contrastText: string };
  info: { main: string; light: string; dark: string; contrastText: string };
  background: { default: string; paper: string; surfaceVariant: string };
  text: { primary: string; secondary: string };
  divider: string;
  focusRing: string;
  inkCanvas: string;
  brandGradientAdmin: string;
  brandGradientSupplier: string;
  elevations: {
    flat: string;
    raised: string;
    overlay: string;
  };
}

export const COLOR_TOKENS: Record<ThemeMode, PaletteTokens> = {
  light: {
    primary: {
      main: '#0B5FA5',
      light: '#1D74BD',
      dark: '#08477D',
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: '#006E63',
      light: '#008275',
      dark: '#004F47',
      contrastText: '#FFFFFF',
    },
    success: {
      main: '#1B6E24',
      light: '#2E7D32',
      dark: '#124F19',
      contrastText: '#FFFFFF',
    },
    warning: {
      main: '#9A4B00',
      light: '#B85D00',
      dark: '#753800',
      contrastText: '#FFFFFF',
    },
    error: {
      main: '#C62828',
      light: '#D32F2F',
      dark: '#8E0000',
      contrastText: '#FFFFFF',
    },
    info: {
      main: '#015F92',
      light: '#0277BD',
      dark: '#00446B',
      contrastText: '#FFFFFF',
    },
    background: {
      default: '#F4F7FB',
      paper: '#FFFFFF',
      surfaceVariant: '#EBF1F8',
    },
    text: {
      primary: '#131C28',
      secondary: '#475569',
    },
    divider: '#D8E0EA',
    focusRing: '#0B5FA5',
    inkCanvas: '#131C28',
    brandGradientAdmin: 'linear-gradient(145deg, #08477D 0%, #0B5FA5 55%, #1D74BD 100%)',
    brandGradientSupplier: 'linear-gradient(145deg, #004F47 0%, #006E63 55%, #0B5FA5 100%)',
    elevations: {
      flat: 'none',
      raised: '0 4px 16px rgba(19, 28, 40, 0.06)',
      overlay: '0 12px 32px rgba(19, 28, 40, 0.14)',
    },
  },
  dark: {
    primary: {
      main: '#64B5F6',
      light: '#90CAF9',
      dark: '#42A5F5',
      contrastText: '#0B111A',
    },
    secondary: {
      main: '#4DB6AC',
      light: '#80CBC4',
      dark: '#26A69A',
      contrastText: '#0B111A',
    },
    success: {
      main: '#66BB6A',
      light: '#81C784',
      dark: '#4CAF50',
      contrastText: '#0B111A',
    },
    warning: {
      main: '#FFB74D',
      light: '#FFCC80',
      dark: '#FFA726',
      contrastText: '#0B111A',
    },
    error: {
      main: '#EF7B78',
      light: '#F49795',
      dark: '#E55A56',
      contrastText: '#0B111A',
    },
    info: {
      main: '#4FC3F7',
      light: '#81D4FA',
      dark: '#29B6F6',
      contrastText: '#0B111A',
    },
    background: {
      default: '#0B111A',
      paper: '#131C28',
      surfaceVariant: '#1B2636',
    },
    text: {
      primary: '#F0F4F8',
      secondary: '#A7B5C6',
    },
    divider: '#253347',
    focusRing: '#90CAF9',
    inkCanvas: '#131C28',
    brandGradientAdmin: 'linear-gradient(145deg, #0D223A 0%, #133861 60%, #1B4F87 100%)',
    brandGradientSupplier: 'linear-gradient(145deg, #0B2A2B 0%, #114744 60%, #175C6B 100%)',
    elevations: {
      flat: 'none',
      raised: '0 0 0 1px rgba(148, 163, 184, 0.14)',
      overlay: '0 12px 32px rgba(0, 0, 0, 0.45)',
    },
  },
};

/** Spacing base = 8px (MUI default spacing(1) = 8px). */
export const SPACING_BASE = 8;

/** Standardized border-radius scale (px). */
export const RADIUS = {
  sm: 8,  // inputs, chips, small buttons
  md: 12, // cards, panels, tables
  lg: 16, // dialogs, split containers
} as const;

/** System font stack (no external font fetches, preserving strict CSP). */
export const FONT_FAMILY_SYSTEM =
  'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

export const APP_VERSION = '1.0.0';

/**
 * Official Safari Hypermarket LLC print & downloadable PDF/HTML template colors.
 * Kept in tokens.ts so all raw color literals remain centralized in one file.
 */
export const PRINT_TEMPLATE_TOKENS = {
  brandCoral: '#C8645B',
  navyBanner: '#1B365D',
  tableHeader: '#1F4E79',
  subsectionText: '#1F4E79',
  internalAlert: '#B71C1C',
  border: '#2D3748',
  lineRule: '#4B5563',
  text: '#111827',
  muted: '#4B5563',
  paper: '#FFFFFF',
  white: '#FFFFFF',
  toolbarBg: '#F1F5F9',
} as const;

