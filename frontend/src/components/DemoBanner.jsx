import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import ScienceOutlinedIcon from '@mui/icons-material/ScienceOutlined';

export default function DemoBanner() {
  return (
    <Box
      role="note"
      sx={{
        display: 'flex',
        alignItems: { xs: 'flex-start', sm: 'center' },
        gap: 1.3,
        px: { xs: 1.7, sm: 2.1 },
        py: 1.25,
        mb: 2.4,
        borderRadius: '15px',
        border: '1px solid #DDE1FF',
        background: 'linear-gradient(90deg, #F3F4FF 0%, #F7F8FF 100%)',
        color: '#3F3F9A',
      }}
    >
      <ScienceOutlinedIcon sx={{ fontSize: 19, flexShrink: 0, mt: { xs: '1px', sm: 0 } }} />
      <Typography sx={{ fontSize: { xs: '0.77rem', sm: '0.8rem' }, lineHeight: 1.55, fontWeight: 600 }}>
        <strong>Демонстрационный набор.</strong> Товары, производители, продавцы, серийные номера, обращения и результаты вымышлены и обозначены как учебные.
      </Typography>
    </Box>
  );
}
