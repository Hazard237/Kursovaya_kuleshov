import Chip from '@mui/material/Chip';
import Tooltip from '@mui/material/Tooltip';
import ScienceOutlinedIcon from '@mui/icons-material/ScienceOutlined';

export default function DemoChip({ label = 'Демо', tooltip = 'Учебные данные: запись вымышлена и предназначена для демонстрации' }) {
  return (
    <Tooltip title={tooltip}>
      <Chip
        size="small"
        icon={<ScienceOutlinedIcon sx={{ fontSize: '13px !important' }} />}
        label={label}
        sx={{
          height: 21,
          fontSize: '0.66rem',
          fontWeight: 800,
          letterSpacing: '0.02em',
          color: '#4F46E5',
          backgroundColor: '#EEF0FF',
          border: '1px solid #DDE1FF',
          '& .MuiChip-icon': { color: '#6366F1', marginLeft: '6px', marginRight: '-2px' },
          '& .MuiChip-label': { pl: '4px', pr: '7px' },
        }}
      />
    </Tooltip>
  );
}
