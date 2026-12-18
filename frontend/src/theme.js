import { alpha, createTheme } from '@mui/material/styles';

const ink = '#10243A';
const teal = '#0B7768';
const border = '#E4EAF0';

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: teal, dark: '#075A4F', light: '#3BB8A0', contrastText: '#FFFFFF' },
    secondary: { main: '#E09221', dark: '#A85A08', light: '#F5C46B', contrastText: '#10243A' },
    background: { default: '#F3F6F8', paper: '#FFFFFF' },
    text: { primary: ink, secondary: '#5C6C7D' },
    divider: border,
    success: { main: '#0B7768' },
    warning: { main: '#B8650B' },
    error: { main: '#C22D50' },
    info: { main: '#2563EB' },
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: '"Manrope Variable", "Segoe UI", Arial, sans-serif',
    h1: { fontSize: '2.5rem', fontWeight: 800, lineHeight: 1.15, letterSpacing: '-0.035em' },
    h2: { fontSize: '2rem', fontWeight: 800, lineHeight: 1.2, letterSpacing: '-0.03em' },
    h3: { fontSize: '1.65rem', fontWeight: 800, lineHeight: 1.25, letterSpacing: '-0.025em' },
    h4: { fontSize: '1.65rem', fontWeight: 800, lineHeight: 1.25, letterSpacing: '-0.025em' },
    h5: { fontSize: '1.2rem', fontWeight: 800, lineHeight: 1.3, letterSpacing: '-0.015em' },
    h6: { fontSize: '1rem', fontWeight: 800, lineHeight: 1.35 },
    subtitle1: { fontSize: '0.95rem', fontWeight: 700, lineHeight: 1.5 },
    subtitle2: { fontSize: '0.8rem', fontWeight: 700, lineHeight: 1.5, letterSpacing: '0.01em' },
    body1: { fontSize: '0.925rem', lineHeight: 1.62 },
    body2: { fontSize: '0.825rem', lineHeight: 1.55 },
    button: { fontWeight: 700, textTransform: 'none', letterSpacing: 0 },
    caption: { fontSize: '0.75rem', lineHeight: 1.5 },
    overline: { fontSize: '0.69rem', fontWeight: 800, letterSpacing: '0.11em', lineHeight: 1.5 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        '*': { boxSizing: 'border-box' },
        html: { WebkitFontSmoothing: 'antialiased', MozOsxFontSmoothing: 'grayscale' },
        body: { margin: 0, minWidth: 320, backgroundColor: '#F3F6F8', color: ink },
        button: { fontFamily: 'inherit' },
        '::selection': { backgroundColor: '#BDEBE1', color: ink },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: 12,
          fontWeight: 700,
          padding: '9px 17px',
          minHeight: 40,
          '&.MuiButton-sizeSmall': { padding: '6px 13px', minHeight: 36, borderRadius: 10 },
          '&.MuiButton-sizeLarge': { padding: '12px 22px', minHeight: 48, borderRadius: 14, fontSize: '0.94rem' },
          '&.MuiButton-outlined': { borderColor: '#D4DEE7', '&:hover': { borderColor: '#AFC1CE', backgroundColor: '#F7FAFB' } },
          '&.MuiButton-text': { paddingLeft: 10, paddingRight: 10 },
        },
        containedPrimary: {
          boxShadow: '0 8px 20px rgba(11, 119, 104, 0.18)',
          '&:hover': { boxShadow: '0 10px 24px rgba(11, 119, 104, 0.24)' },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          borderRadius: 11,
          transition: 'background-color 140ms ease, color 140ms ease, transform 140ms ease',
          '&:active': { transform: 'scale(0.96)' },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 22,
          border: `1px solid ${border}`,
          boxShadow: '0 10px 34px rgba(16, 36, 58, 0.045)',
          backgroundImage: 'none',
        },
      },
    },
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
    MuiTextField: { defaultProps: { size: 'small' } },
    MuiFormControl: { defaultProps: { size: 'small' } },
    MuiInputBase: { styleOverrides: { root: { fontSize: '0.9rem' } } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          backgroundColor: '#FFFFFF',
          '& .MuiOutlinedInput-notchedOutline': { borderColor: '#D6E0E8' },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#A8B9C8' },
          '&.Mui-focused': { boxShadow: `0 0 0 3px ${alpha(teal, 0.11)}` },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderWidth: 1.5, borderColor: teal },
          '&.Mui-error .MuiOutlinedInput-notchedOutline': { borderColor: '#D45C76' },
          '&.Mui-disabled': { backgroundColor: '#F3F6F8' },
        },
        input: { paddingTop: 11, paddingBottom: 11 },
        inputMultiline: { paddingTop: 11, paddingBottom: 11 },
      },
    },
    MuiInputLabel: { styleOverrides: { root: { fontSize: '0.9rem', color: '#607182' } } },
    MuiFormHelperText: { styleOverrides: { root: { marginLeft: 3, marginRight: 3, lineHeight: 1.4 } } },
    MuiChip: {
      styleOverrides: {
        root: { borderRadius: 999, fontWeight: 700, height: 28, fontSize: '0.75rem' },
        label: { paddingLeft: 10, paddingRight: 10 },
        sizeSmall: { height: 24, fontSize: '0.72rem' },
      },
    },
    MuiTooltip: {
      defaultProps: { arrow: true },
      styleOverrides: {
        tooltip: { backgroundColor: '#10243A', borderRadius: 10, padding: '8px 11px', fontSize: '0.76rem', fontWeight: 600, maxWidth: 280 },
        arrow: { color: '#10243A' },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: { borderRadius: 24, boxShadow: '0 28px 80px rgba(9, 30, 48, 0.22)', border: '1px solid rgba(255,255,255,0.7)' },
      },
    },
    MuiDialogTitle: { styleOverrides: { root: { padding: '22px 26px 8px' } } },
    MuiDialogContent: { styleOverrides: { root: { padding: '12px 26px 8px' } } },
    MuiDialogActions: { styleOverrides: { root: { padding: '16px 26px 24px', gap: 8 } } },
    MuiMenu: {
      styleOverrides: {
        paper: { borderRadius: 14, marginTop: 6, border: `1px solid ${border}`, boxShadow: '0 18px 55px rgba(16,36,58,0.16)' },
        list: { paddingTop: 6, paddingBottom: 6 },
      },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: { borderRadius: 9, marginLeft: 6, marginRight: 6, fontSize: '0.86rem', minHeight: 38 },
        selected: { backgroundColor: '#EAF6F3 !important', color: '#075A4F', fontWeight: 700 },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          fontWeight: 800,
          fontSize: '0.69rem',
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          color: '#687A8B',
          backgroundColor: '#F7F9FB',
          borderBottom: `1px solid ${border}`,
          padding: '11px 16px',
          whiteSpace: 'nowrap',
        },
        body: { borderBottom: '1px solid #EDF1F5', padding: '14px 16px', verticalAlign: 'middle' },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          '&:last-of-type td': { borderBottom: 0 },
          '&.MuiTableRow-hover:hover': { backgroundColor: '#F8FBFC' },
        },
      },
    },
    MuiTabs: { styleOverrides: { indicator: { height: 3, borderRadius: '3px 3px 0 0' } } },
    MuiTab: {
      styleOverrides: {
        root: { textTransform: 'none', fontWeight: 700, fontSize: '0.84rem', minHeight: 48, paddingLeft: 16, paddingRight: 16 },
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 700,
          borderRadius: 12,
          padding: '9px 15px',
          borderColor: '#D6E0E8',
          '&.Mui-selected': { backgroundColor: '#E9F6F3', color: '#075A4F', borderColor: '#A7DCD0' },
          '&.Mui-selected:hover': { backgroundColor: '#E1F3EF' },
        },
      },
    },
    MuiLinearProgress: {
      styleOverrides: { root: { borderRadius: 99, height: 6, backgroundColor: '#EAF0F5' }, bar: { borderRadius: 99 } },
    },
    MuiSkeleton: { styleOverrides: { root: { borderRadius: 12, backgroundColor: '#E9EEF3' } } },
    MuiAlert: { styleOverrides: { root: { borderRadius: 14, alignItems: 'center' } } },
    MuiDrawer: { styleOverrides: { paper: { backgroundImage: 'none' } } },
    MuiBackdrop: { styleOverrides: { root: { backdropFilter: 'blur(2px)' } } },
  },
});

export default theme;
