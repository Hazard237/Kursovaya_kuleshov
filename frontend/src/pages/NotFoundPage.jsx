import { Link as RouterLink } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import HomeRoundedIcon from '@mui/icons-material/HomeRounded';
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded';

export default function NotFoundPage() {
  return (
    <Box
      sx={{
        minHeight: '62vh',
        display: 'grid',
        placeItems: 'center',
        textAlign: 'center',
      }}
    >
      <Box sx={{ maxWidth: 460 }}>
        <Box sx={{ width: 64, height: 64, mx: 'auto', display: 'grid', placeItems: 'center', borderRadius: '20px', bgcolor: '#EEF0FF', color: '#4F46E5', mb: 2 }}>
          <SearchOffRoundedIcon sx={{ fontSize: 31 }} />
        </Box>
        <Typography variant="h5" component="h1" sx={{ mb: 1 }}>
          Страница не найдена
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          Такого раздела нет в приложении. Вернитесь на главную панель или в учёт приобретений.
        </Typography>
        <Button component={RouterLink} to="/" variant="contained" startIcon={<HomeRoundedIcon />}>
          На главную панель
        </Button>
      </Box>
    </Box>
  );
}
