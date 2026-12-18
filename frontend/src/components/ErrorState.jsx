import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';

export default function ErrorState({ error, onRetry, compact = false }) {
  if (compact) {
    return (
      <Alert
        severity="error"
        action={
          onRetry ? (
            <Button color="inherit" size="small" startIcon={<RefreshRoundedIcon />} onClick={onRetry}>
              Повторить
            </Button>
          ) : null
        }
        sx={{ mb: 2 }}
      >
        {error?.message || 'Не удалось загрузить данные.'}
      </Alert>
    );
  }
  return (
    <Box sx={{ py: 3 }}>
      <Alert
        severity="error"
        action={
          onRetry ? (
            <Button color="inherit" size="small" startIcon={<RefreshRoundedIcon />} onClick={onRetry}>
              Повторить
            </Button>
          ) : null
        }
      >
        <AlertTitle sx={{ fontWeight: 800 }}>Не удалось загрузить данные</AlertTitle>
        {error?.message || 'Произошла ошибка при обращении к серверу. Повторите попытку.'}
      </Alert>
    </Box>
  );
}
