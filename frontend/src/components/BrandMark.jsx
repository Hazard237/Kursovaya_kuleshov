import Box from '@mui/material/Box';
import VerifiedUserRoundedIcon from '@mui/icons-material/VerifiedUserRounded';

export default function BrandMark({ size = 42, glow = false }) {
  return (
    <Box
      aria-hidden="true"
      sx={{
        width: size,
        height: size,
        flex: '0 0 auto',
        display: 'grid',
        placeItems: 'center',
        borderRadius: `${Math.round(size * 0.29)}px`,
        color: '#063C36',
        background: 'linear-gradient(145deg, #6EE7D0 0%, #34C9AE 50%, #189C88 100%)',
        boxShadow: glow ? '0 10px 28px rgba(52, 201, 174, 0.3)' : 'inset 0 1px 0 rgba(255,255,255,.4)',
        '& svg': { fontSize: size * 0.58 },
      }}
    >
      <VerifiedUserRoundedIcon />
    </Box>
  );
}
