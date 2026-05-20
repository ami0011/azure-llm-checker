'use client';

import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#00E5FF',
      light: '#6EFFFF',
      dark: '#00B2CC',
      contrastText: '#000',
    },
    secondary: {
      main: '#FF6B35',
      light: '#FF9A6C',
      dark: '#C73E00',
    },
    background: {
      default: '#0A0E14',
      paper: '#121A24',
    },
    text: {
      primary: '#F2F6FA',
      secondary: '#A8B8CC',
    },
    divider: 'rgba(0, 229, 255, 0.14)',
    success: { main: '#00E676' },
    error: { main: '#FF5252' },
    warning: { main: '#FFB300' },
  },
  typography: {
    fontFamily: 'var(--font-sans), "DM Sans", system-ui, sans-serif',
    fontSize: 15,
    h4: {
      fontWeight: 700,
      fontSize: '1.5rem',
      letterSpacing: '-0.02em',
      lineHeight: 1.2,
    },
    h6: {
      fontWeight: 600,
      fontSize: '0.8125rem',
      letterSpacing: '0.06em',
      textTransform: 'uppercase',
      color: '#A8B8CC',
    },
    body1: {
      fontSize: '0.9375rem',
      lineHeight: 1.55,
    },
    body2: {
      fontSize: '0.875rem',
      lineHeight: 1.5,
    },
    caption: {
      fontSize: '0.75rem',
      letterSpacing: '0.02em',
      lineHeight: 1.4,
    },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        '*': { boxSizing: 'border-box' },
        body: {
          background: '#0A0E14',
          WebkitFontSmoothing: 'antialiased',
          MozOsxFontSmoothing: 'grayscale',
        },
        '::-webkit-scrollbar': { width: 6 },
        '::-webkit-scrollbar-track': { background: '#0A0E14' },
        '::-webkit-scrollbar-thumb': {
          background: 'rgba(0, 229, 255, 0.35)',
          borderRadius: 3,
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          border: '1px solid rgba(0, 229, 255, 0.14)',
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiInputLabel-root': {
            fontSize: '0.875rem',
            fontWeight: 500,
          },
          '& .MuiOutlinedInput-input': {
            fontSize: '0.9375rem',
            lineHeight: 1.5,
          },
          '& .MuiOutlinedInput-root': {
            '& fieldset': { borderColor: 'rgba(0, 229, 255, 0.22)' },
            '&:hover fieldset': { borderColor: 'rgba(0, 229, 255, 0.45)' },
            '&.Mui-focused fieldset': { borderColor: '#00E5FF' },
          },
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          fontWeight: 600,
          fontSize: '0.875rem',
          letterSpacing: '0.04em',
          textTransform: 'none',
        },
        containedPrimary: {
          background: 'linear-gradient(135deg, #00E5FF 0%, #00B2CC 100%)',
          color: '#000',
          '&:hover': {
            background: 'linear-gradient(135deg, #6EFFFF 0%, #00E5FF 100%)',
            boxShadow: '0 0 20px rgba(0, 229, 255, 0.35)',
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontSize: '0.8125rem',
          fontWeight: 500,
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          fontWeight: 600,
          fontSize: '0.75rem',
          color: '#A8B8CC',
        },
        body: {
          fontSize: '0.8125rem',
        },
      },
    },
  },
});

/** Tabular numbers for metrics, vectors, and codes. */
export const monoSx = {
  fontFamily: 'var(--font-mono), "JetBrains Mono", monospace',
  fontVariantNumeric: 'tabular-nums',
} as const;
