
import Box from '@mui/material/Box';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';

// Деструктуризация
export default function AppDialog({
  open,
  onClose,
  title,
  subtitle,
  icon,
  iconColor = '#0B7768',
  iconBackground = '#E5F5F0',
  maxWidth = 'sm',
  children,
  actions,
  onSubmit,
  loading = false,
  fullScreen = false,
}) {
  const handleClose = () => {
    if (!loading) onClose?.();
  };
  return (
    <Dialog
      open={open}
      onClose={handleClose}
      fullWidth
      maxWidth={maxWidth}
      fullScreen={fullScreen}
      aria-labelledby="app-dialog-title"
      slotProps={{ paper: { sx: { m: { xs: 1.5, sm: 3 }, width: { xs: 'calc(100% - 24px)', sm: '100%' } } } }}
    >
      <DialogTitle id="app-dialog-title" sx={{ p: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.6, px: { xs: 2.2, sm: 3 }, pt: 2.8, pb: 1 }}>
          {icon && (
            <Box
              aria-hidden="true"
              sx={{
                width: 44,
                height: 44,
                borderRadius: '14px',
                display: 'grid',
                placeItems: 'center',
                bgcolor: iconBackground,
                color: iconColor,
                flexShrink: 0,
                '& svg': { fontSize: 23 },
              }}
            >
              {icon}
            </Box>
          )}
          <Box sx={{ flexGrow: 1, minWidth: 0, pt: 0.1 }}>
            <Typography variant="h5" component="h2" sx={{ lineHeight: 1.25 }}>
              {title}
            </Typography>
            {subtitle && (
              <Typography color="text.secondary" sx={{ mt: 0.55, fontSize: '0.84rem' }}>
                {subtitle}
              </Typography>
            )}
          </Box>
          <IconButton aria-label="Закрыть окно" onClick={handleClose} disabled={loading} size="small" sx={{ mt: -0.3, mr: -0.6 }}>
            <CloseRoundedIcon fontSize="small" />
          </IconButton>
        </Box>
      </DialogTitle>
      <Box
        component="form"
        noValidate
        onSubmit={onSubmit}
        sx={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1, overflow: 'hidden' }}
      >
        <DialogContent sx={{ px: { xs: 2.2, sm: 3 }, pt: '12px !important', pb: '10px !important', overflowY: 'auto' }}>
          {children}
        </DialogContent>
        {actions && (
          <DialogActions sx={{ px: { xs: 2.2, sm: 3 }, pb: { xs: 2.2, sm: 2.8 }, pt: 1.5 }}>
            {actions}
          </DialogActions>
        )}
      </Box>
    </Dialog>
  );
}
