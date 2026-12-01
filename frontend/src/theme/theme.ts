import { createTheme } from '@mui/material/styles';

export const createClipMindTheme = (mode: 'light' | 'dark') => {
  const isLight = mode === 'light';

  return createTheme({
    palette: {
      mode,
      primary: {
        main: isLight ? '#1a73e8' : '#8ab4f8',
        light: '#e8f0fe',
        dark: '#1557b0',
        contrastText: isLight ? '#ffffff' : '#0b192e',
      },
      secondary: {
        main: isLight ? '#5f6368' : '#9aa0a6',
      },
      background: {
        default: isLight ? '#f8f9fa' : '#111317',
        paper: isLight ? '#ffffff' : '#1a1d24',
      },
      text: {
        primary: isLight ? '#1f1f1f' : '#e8eaed',
        secondary: isLight ? '#5f6368' : '#9aa0a6',
      },
      divider: isLight ? '#e3e6ea' : '#2d3139',
      success: {
        main: isLight ? '#1e8e3e' : '#81c995',
      },
      warning: {
        main: isLight ? '#f29900' : '#fdd663',
      },
      error: {
        main: isLight ? '#d93025' : '#f28b82',
      },
    },
    shape: {
      borderRadius: 12,
    },
    typography: {
      fontFamily: `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`,
      h4: {
        fontFamily: `'Plus Jakarta Sans', 'Inter', sans-serif`,
        fontWeight: 600,
        letterSpacing: '-0.02em',
      },
      h5: {
        fontFamily: `'Plus Jakarta Sans', 'Inter', sans-serif`,
        fontWeight: 600,
        letterSpacing: '-0.015em',
      },
      h6: {
        fontFamily: `'Plus Jakarta Sans', 'Inter', sans-serif`,
        fontWeight: 600,
      },
      button: {
        textTransform: 'none',
        fontWeight: 500,
      },
    },
    components: {
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 9999,
            paddingLeft: 20,
            paddingRight: 20,
            boxShadow: 'none',
            '&:hover': {
              boxShadow: 'none',
            },
          },
          containedPrimary: {
            '&:hover': {
              backgroundColor: isLight ? '#1765cc' : '#aecbfa',
            },
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            borderRadius: 16,
            border: `1px solid ${isLight ? '#e3e6ea' : '#2d3139'}`,
            boxShadow: isLight
              ? '0 1px 2px rgba(60, 64, 67, 0.06), 0 1px 3px rgba(60, 64, 67, 0.04)'
              : '0 1px 3px rgba(0, 0, 0, 0.35)',
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            fontWeight: 500,
          },
        },
      },
    },
  });
};
