import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import InboxRoundedIcon from '@mui/icons-material/InboxRounded';

export default function EmptyState({
  icon,
  title = 'Здесь пока пусто',
  description,
  action,
  compact = false,
}) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        py: compact ? 4 : 7,
        px: 2,
      }}
    >
      <Box
        sx={{
          width: compact ? 48 : 64,
          height: compact ? 48 : 64,
          display: 'grid',
          placeItems: 'center',
          borderRadius: compact ? '15px' : '20px',
          backgroundColor: '#EEF5F4',
          color: '#0B7768',
          mb: compact ? 1.2 : 2,
          '& svg': { fontSize: compact ? 25 : 31 },
        }}
      >
        {icon || <InboxRoundedIcon />}
      </Box>
      <Typography variant={compact ? 'subtitle1' : 'h6'} sx={{ mb: description ? 0.6 : 0 }}>
        {title}
      </Typography>
      {description && (
        <Typography color="text.secondary" sx={{ maxWidth: 470, fontSize: '0.86rem' }}>
          {description}
        </Typography>
      )}
      {action && <Box sx={{ mt: 2.2 }}>{action}</Box>}
    </Box>
  );
}
