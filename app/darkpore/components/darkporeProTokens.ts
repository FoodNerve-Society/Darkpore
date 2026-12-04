import { createTheme } from '@mui/material/styles';

export const DP_COLORS = {
  canvas: '#FAF7F1',
  canvasAlt: '#F4EFE4',
  surface: '#FFFFFF',
  surfaceWarm: '#FFFDF8',
  ink: '#16211D',
  inkMuted: '#58645E',
  inkSubtle: '#7B8781',
  deepForest: '#0B1A15',
  deepForestDark: '#07110D',
  deepForestBorder: 'rgba(224, 168, 46, 0.22)',
  emerald: '#065F46',
  emeraldBright: '#047857',
  emeraldSoft: '#ECFDF5',
  emeraldBorder: '#A7F3D0',
  gold: '#C68B17',
  goldBright: '#E0A82E',
  goldSoft: '#FFF8E6',
  goldBorder: '#F3D289',
  borderLight: 'rgba(22, 33, 29, 0.09)',
  borderWarm: '#E6DDD0',
} as const;

export const DP_SERIF_FONT =
  'var(--font-newsreader), var(--font-playfair-display), Georgia, serif';
export const DP_SANS_FONT =
  'var(--font-jakarta), -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
export const DP_BUTTON_FONT =
  'var(--font-quicksand), var(--font-jakarta), sans-serif';

export const darkporeProTheme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: DP_COLORS.emerald,
      dark: '#044735',
      light: '#0D9488',
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: DP_COLORS.gold,
      dark: '#9A6B0E',
      light: DP_COLORS.goldBright,
      contrastText: '#16211D',
    },
    background: {
      default: DP_COLORS.canvas,
      paper: DP_COLORS.surface,
    },
    text: {
      primary: DP_COLORS.ink,
      secondary: DP_COLORS.inkMuted,
    },
  },
  typography: {
    fontFamily: DP_SANS_FONT,
    h1: { fontFamily: DP_SERIF_FONT, fontWeight: 700, letterSpacing: '-0.03em' },
    h2: { fontFamily: DP_SERIF_FONT, fontWeight: 700, letterSpacing: '-0.03em' },
    h3: { fontFamily: DP_SERIF_FONT, fontWeight: 700, letterSpacing: '-0.02em' },
    button: {
      fontFamily: DP_BUTTON_FONT,
      fontWeight: 700,
      textTransform: 'none',
    },
  },
  shape: {
    borderRadius: 16,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          boxShadow: 'none',
          '&:hover': { boxShadow: 'none' },
        },
      },
    },
  },
});

export const primaryHaloButtonSx = {
  position: 'relative',
  isolation: 'isolate',
  minHeight: 50,
  px: { xs: 2.5, sm: 3.5 },
  py: { xs: 1.25, sm: 1.5 },
  borderRadius: '14px',
  border: '1px solid rgba(255, 255, 255, 0.35)',
  background:
    'linear-gradient(180deg, rgba(255,255,255,0.14), transparent 52%), linear-gradient(135deg, #0D8060 0%, #065F46 54%, #044634 100%)',
  color: '#FFFFFF',
  fontFamily: DP_BUTTON_FONT,
  fontWeight: 800,
  fontSize: { xs: '0.9rem', sm: '0.98rem' },
  textTransform: 'none',
  whiteSpace: 'nowrap',
  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22), 0 10px 26px rgba(6, 95, 70, 0.28)',
  '&::before': {
    content: '""',
    position: 'absolute',
    inset: -4,
    borderRadius: '18px',
    border: '1.5px solid rgba(6, 95, 70, 0.42)',
    opacity: 0.24,
    pointerEvents: 'none',
    animation: 'dpReadyHalo 4.6s ease-in-out infinite',
  },
  '@keyframes dpReadyHalo': {
    '0%, 100%': { opacity: 0.14, transform: 'scale(1)' },
    '50%': { opacity: 0.5, transform: 'scale(1.045, 1.12)' },
  },
  '&:hover': {
    background:
      'linear-gradient(180deg, rgba(255,255,255,0.1), transparent 52%), linear-gradient(135deg, #096C50 0%, #04513B 55%, #03392A 100%)',
    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.26), 0 12px 30px rgba(6, 95, 70, 0.34)',
    transform: 'translateY(-1px)',
  },
  '&:hover::before': { animationPlayState: 'paused' },
  transition: 'transform 180ms ease, box-shadow 180ms ease, background 180ms ease',
} as const;

export const secondaryGlassButtonSx = {
  minHeight: 50,
  px: { xs: 2.25, sm: 3 },
  py: { xs: 1.2, sm: 1.45 },
  borderRadius: '14px',
  border: '1.5px solid rgba(22, 33, 29, 0.16)',
  bgcolor: 'rgba(255, 255, 255, 0.78)',
  backdropFilter: 'blur(12px)',
  color: DP_COLORS.ink,
  fontFamily: DP_BUTTON_FONT,
  fontWeight: 800,
  fontSize: { xs: '0.88rem', sm: '0.95rem' },
  textTransform: 'none',
  whiteSpace: 'nowrap',
  '&:hover': {
    bgcolor: '#FFFFFF',
    borderColor: DP_COLORS.emerald,
    color: DP_COLORS.emerald,
    transform: 'translateY(-1px)',
  },
  transition: 'all 180ms ease',
} as const;
