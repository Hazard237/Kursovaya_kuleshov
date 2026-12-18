import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ScheduleRoundedIcon from '@mui/icons-material/ScheduleRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import FiberManualRecordRoundedIcon from '@mui/icons-material/FiberManualRecordRounded';
import AutorenewRoundedIcon from '@mui/icons-material/AutorenewRounded';
import BlockRoundedIcon from '@mui/icons-material/BlockRounded';
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded';
import { APPEAL_STATUS, WARRANTY_STATUS } from '../constants';

const WARRANTY_ICONS = {
  active: CheckCircleRoundedIcon,
  expiring: ScheduleRoundedIcon,
  expired: ErrorOutlineRoundedIcon,
};

const APPEAL_ICONS = {
  new: FiberManualRecordRoundedIcon,
  in_review: AutorenewRoundedIcon,
  satisfied: TaskAltRoundedIcon,
  rejected: BlockRoundedIcon,
};

export default function StatusChip({ status, type = 'warranty', size = 'small', label }) {
  const dictionary = type === 'appeal' ? APPEAL_STATUS : WARRANTY_STATUS;
  const style = dictionary[status] || { label: status || '—', color: '#526577', background: '#EEF2F5', border: '#D9E1E8' };
  const icons = type === 'appeal' ? APPEAL_ICONS : WARRANTY_ICONS;
  const Icon = icons[status];
  return (
    <Chip
      size={size}
      label={label || style.label}
      icon={
        Icon ? (
          <Icon
            sx={{
              fontSize: type === 'appeal' && status === 'new' ? '10px !important' : '16px !important',
              color: `${style.color} !important`,
            }}
          />
        ) : (
          <Box component="span" />
        )
      }
      sx={{
        color: style.color,
        backgroundColor: style.background,
        border: `1px solid ${style.border}`,
        fontWeight: 700,
        whiteSpace: 'nowrap',
        '& .MuiChip-icon': { marginLeft: '8px', marginRight: '-3px' },
        '& .MuiChip-label': { paddingLeft: '6px', paddingRight: '10px' },
      }}
    />
  );
}
