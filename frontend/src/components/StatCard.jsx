import Card from '@mui/material/Card';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router-dom';

export default function StatCard({
  label,
  value,
  helper,
  icon,
  color = '#0B7768',
  background = '#E5F5F0',
  to,
  highlight = false,
}) {
  const Icon = icon;
  return (
    <Card
      component={RouterLink}
      to={to}
      aria-label={`${label}: ${value}. ${helper}`}
      sx={{
        p: { xs: 2.1, xl: 2.3 },
        minHeight: 164,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        textDecoration: 'none',
        color: highlight ? '#FFFFFF' : 'text.primary',
        position: 'relative',
        overflow: 'hidden',
        background: highlight
          ? 'linear-gradient(145deg, #0E2B43 0%, #123A4D 55%, #0D5F58 125%)'
          : '#FFFFFF',
        border: highlight ? '1px solid rgba(255,255,255,0.08)' : '1px solid #E4EAF0',
        boxShadow: highlight ? '0 16px 38px rgba(11, 36, 55, 0.18)' : '0 9px 30px rgba(16,36,58,.04)',
        transition: 'transform 170ms ease, box-shadow 170ms ease, border-color 170ms ease',
        '&:hover': {
          transform: 'translateY(-3px)',
          borderColor: highlight ? 'rgba(255,255,255,0.15)' : '#CEDAE4',
          boxShadow: highlight ? '0 19px 44px rgba(11,36,55,.23)' : '0 14px 34px rgba(16,36,58,.08)',
        },
        '&:focus-visible': { outline: '3px solid rgba(11,119,104,.35)', outlineOffset: 2 },
      }}
    >
      {highlight && (
        <Box
          aria-hidden="true"
          sx={{
            position: 'absolute',
            width: 155,
            height: 155,
            borderRadius: '50%',
            right: -55,
            bottom: -62,
            border: '28px solid rgba(108,228,206,0.07)',
            pointerEvents: 'none',
          }}
        />
      )}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative' }}>
        <Typography
          sx={{
            fontSize: '0.77rem',
            fontWeight: 700,
            color: highlight ? 'rgba(233,247,246,0.76)' : 'text.secondary',
            lineHeight: 1.35,
            maxWidth: 160,
          }}
        >
          {label}
        </Typography>
        <Box
          aria-hidden="true"
          sx={{
            width: 37,
            height: 37,
            display: 'grid',
            placeItems: 'center',
            borderRadius: '12px',
            bgcolor: highlight ? 'rgba(97,224,204,0.14)' : background,
            color: highlight ? '#73E8D4' : color,
            flexShrink: 0,
            '& svg': { fontSize: 20 },
          }}
        >
          <Icon />
        </Box>
      </Box>
      <Box sx={{ position: 'relative', mt: 1.3 }}>
        <Typography
          component="p"
          className="mono"
          sx={{
            fontSize: '2.22rem',
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: '-0.045em',
            color: highlight ? '#FFFFFF' : 'text.primary',
          }}
        >
          {value}
        </Typography>
        <Typography
          sx={{
            mt: 0.7,
            fontSize: '0.7rem',
            lineHeight: 1.45,
            fontWeight: 600,
            color: highlight ? 'rgba(222,241,242,0.58)' : 'text.secondary',
          }}
        >
          {helper}
        </Typography>
      </Box>
    </Card>
  );
}
