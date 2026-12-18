import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';
import CloudOffRoundedIcon from '@mui/icons-material/CloudOffRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import BrandMark from './BrandMark';

export default function BootScreen({ error, onRetry }) {
  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        px: 3,
        background:
          'radial-gradient(circle at 20% 10%, rgba(52,201,174,.16), transparent 34%), radial-gradient(circle at 80% 90%, rgba(59,110,232,.10), transparent 32%), #F3F6F8',
      }}
    >
      <Box sx={{ textAlign: 'center', maxWidth: 460 }}>
        <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.4, mb: 3 }}>
          <BrandMark size={50} glow />
          <Typography component="span" sx={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.035em', color: '#10243A' }}>
            Гарант<span style={{ color: '#0B7768' }}>Контроль</span>
          </Typography>
        </Box>
        {error ? (
          <>
            <Box
              sx={{
                width: 58,
                height: 58,
                display: 'grid',
                placeItems: 'center',
                bgcolor: '#FFE7EE',
                color: '#B42345',
                borderRadius: '18px',
                mx: 'auto',
                mb: 2,
              }}
            >
              <CloudOffRoundedIcon />
            </Box>
            <Typography variant="h5" sx={{ mb: 1 }}>
              Приложение недоступно
            </Typography>
            <Typography color="text.secondary" sx={{ mb: 3 }}>
              {error.message || 'Не удалось подключиться к локальному серверу.'}
            </Typography>
            {onRetry && (
              <Button variant="contained" startIcon={<RefreshRoundedIcon />} onClick={onRetry}>
                Повторить подключение
              </Button>
            )}
          </>
        ) : (
          <>
            <CircularProgress size={28} thickness={4} sx={{ color: '#0B7768', mb: 2 }} />
            <Typography color="text.secondary" sx={{ fontWeight: 600 }}>
              Подготавливаем рабочее пространство…
            </Typography>
          </>
        )}
      </Box>
    </Box>
  );
}
