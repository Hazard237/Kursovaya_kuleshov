import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';

export default function ConfirmDialog({
  open,
  title,
  description,
  children,
  confirmLabel = 'Удалить',
  cancelLabel = 'Отмена',
  onClose,
  onConfirm,
  loading = false,
  tone = 'danger',
}) {
  const isDanger = tone === 'danger';
  return (
    <Dialog open={open} onClose={loading ? undefined : onClose} maxWidth="xs" fullWidth aria-labelledby="confirm-dialog-title">
      <DialogTitle id="confirm-dialog-title" sx={{ pb: 1 }}>
        <Box
          sx={{
            width: 48,
            height: 48,
            display: 'grid',
            placeItems: 'center',
            borderRadius: '15px',
            bgcolor: isDanger ? '#FFE7EE' : '#FFF1D6',
            color: isDanger ? '#B42345' : '#A85A08',
            mb: 1.8,
          }}
        >
          <WarningAmberRoundedIcon />
        </Box>
        {title}
      </DialogTitle>
      <DialogContent sx={{ pt: '4px !important' }}>
        <Typography color="text.secondary" sx={{ fontSize: '0.9rem' }}>
          {description}
        </Typography>
        {children && <Box sx={{ mt: 1.5 }}>{children}</Box>}
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose} disabled={loading}>
          {cancelLabel}
        </Button>
        <Button
          variant="contained"
          color={isDanger ? 'error' : 'primary'}
          onClick={onConfirm}
          disabled={loading}
          startIcon={loading ? <CircularProgress size={16} color="inherit" /> : null}
        >
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
