import { createTheme } from '@mui/material/styles';

// ------------------------------------------------------------
// Design tokens (from the brief)
// ------------------------------------------------------------
export const tokens = {
  bgPrimary: '#EAF4F6',
  bgSecondary: '#D6EEF3',
  accent: '#A8D5E2',
  buttonPrimary: '#102A43',
  text: '#1A202C',
  card: '#FFFFFF',
  border: '#E2E8F0',
};

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: tokens.buttonPrimary,
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: tokens.accent,
      contrastText: tokens.text,
    },
    background: {
      default: tokens.bgPrimary,
      paper: tokens.card,
    },
    text: {
      primary: tokens.text,
      secondary: '#52606D',
    },
    divider: tokens.border,
  },

  shape: {
    borderRadius: 24,
  },

  typography: {
    fontFamily: '"Inter", system-ui, -apple-system, sans-serif',
    h1: { fontFamily: '"Plus Jakarta Sans", sans-serif', fontWeight: 800, letterSpacing: '-0.02em' },
    h2: { fontFamily: '"Plus Jakarta Sans", sans-serif', fontWeight: 800, letterSpacing: '-0.02em' },
    h3: { fontFamily: '"Plus Jakarta Sans", sans-serif', fontWeight: 700, letterSpacing: '-0.01em' },
    h4: { fontFamily: '"Plus Jakarta Sans", sans-serif', fontWeight: 700, letterSpacing: '-0.01em' },
    h5: { fontFamily: '"Plus Jakarta Sans", sans-serif', fontWeight: 700 },
    h6: { fontFamily: '"Plus Jakarta Sans", sans-serif', fontWeight: 700 },
    subtitle1: { fontWeight: 600 },
    button: { fontWeight: 600, textTransform: 'none' },
    body1: { lineHeight: 1.7 },
    body2: { lineHeight: 1.65 },
  },

  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: tokens.bgPrimary,
          color: tokens.text,
        },
      },
    },

    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: 999, // pill
          paddingInline: 26,
          paddingBlock: 11,
          fontSize: '1rem',
        },
        containedPrimary: {
          boxShadow: '0 10px 24px -12px rgba(16, 42, 67, 0.55)',
          '&:hover': { backgroundColor: '#0B1F33' },
        },
        outlined: {
          borderColor: tokens.border,
          color: tokens.buttonPrimary,
          backgroundColor: tokens.card,
          '&:hover': { borderColor: tokens.accent, backgroundColor: tokens.bgSecondary },
        },
      },
    },

    MuiPaper: {
      styleOverrides: {
        rounded: { borderRadius: 24 },
      },
    },

    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          borderRadius: 24,
          border: `1px solid ${tokens.border}`,
          backgroundColor: tokens.card,
          boxShadow: '0 18px 40px -28px rgba(16, 42, 67, 0.25)',
        },
      },
    },

    MuiChip: {
      styleOverrides: {
        root: { borderRadius: 999, fontWeight: 600 },
      },
    },

    MuiLinearProgress: {
      styleOverrides: {
        root: {
          height: 12,
          borderRadius: 999,
          backgroundColor: tokens.bgSecondary,
        },
        bar: {
          borderRadius: 999,
          backgroundColor: tokens.buttonPrimary,
        },
      },
    },

    MuiAppBar: {
      defaultProps: { elevation: 0, color: 'transparent' },
    },
  },
});

export default theme;
