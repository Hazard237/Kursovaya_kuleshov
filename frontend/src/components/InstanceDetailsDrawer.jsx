import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import LinearProgress from '@mui/material/LinearProgress';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';
import ArchiveOutlinedIcon from '@mui/icons-material/ArchiveOutlined';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import DevicesOtherRoundedIcon from '@mui/icons-material/DevicesOtherRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import NotesRoundedIcon from '@mui/icons-material/NotesRounded';
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import SupportAgentRoundedIcon from '@mui/icons-material/SupportAgentRounded';
import VerifiedUserRoundedIcon from '@mui/icons-material/VerifiedUserRounded';
import { api } from '../api/client';
import { WARRANTY_STATUS } from '../constants';
import { useApi } from '../hooks/useApi';
import { daysBetween, daysText, formatDate, formatMoney, shortDaysText } from '../utils/format';
import DemoChip from './DemoChip';
import EmptyState from './EmptyState';
import ErrorState from './ErrorState';
import StatusChip from './StatusChip';

function DetailItem({ label, icon, children, span = 1 }) {
  return (
    <Box
      sx={{
        gridColumn: { xs: 'span 1', sm: `span ${span}` },
        p: 1.6,
        borderRadius: '14px',
        border: '1px solid #E8EEF3',
        backgroundColor: '#FBFCFD',
        minWidth: 0,
      }}
    >
      <Typography sx={{ display: 'flex', alignItems: 'center', gap: 0.6, fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.075em', fontWeight: 800, color: '#8192A3', mb: 0.5 }}>
        {icon}
        {label}
      </Typography>
      <Box sx={{ fontSize: '0.85rem', fontWeight: 650, lineHeight: 1.5, color: 'text.primary', overflowWrap: 'anywhere' }}>{children}</Box>
    </Box>
  );
}

function DrawerSkeleton() {
  return (
    <Box sx={{ p: 3 }}>
      <Skeleton variant="rounded" height={112} sx={{ borderRadius: '18px', mb: 2 }} />
      <Skeleton variant="rounded" height={172} sx={{ borderRadius: '18px', mb: 2 }} />
      <Skeleton variant="rounded" height={180} sx={{ borderRadius: '18px' }} />
    </Box>
  );
}

export default function InstanceDetailsDrawer({ instanceId, open, onClose, onEdit, onDelete, onCreateAppeal }) {
  const { data: item, loading, error, reload } = useApi(
    () => (open && instanceId ? api.getInstance(instanceId) : Promise.resolve(null)),
    [open, instanceId],
  );

  const style = WARRANTY_STATUS[item?.status] || {};
  const totalDays = item ? daysBetween(item.purchase_date, item.warranty_end_date) : 0;
  const elapsedDays = item ? Math.max(0, totalDays - Math.max(0, item.days_remaining)) : 0;
  const progress = totalDays > 0 ? Math.min(100, Math.max(0, (elapsedDays / totalDays) * 100)) : 0;

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={loading ? undefined : onClose}
      sx={{ zIndex: (theme) => theme.zIndex.drawer + 10 }}
      slotProps={{
        paper: {
          sx: {
            width: { xs: '100%', sm: 590 },
            maxWidth: '100vw',
            borderTopLeftRadius: { xs: 0, sm: '26px' },
            borderBottomLeftRadius: { xs: 0, sm: '26px' },
            overflow: 'hidden',
            boxShadow: '-24px 0 70px rgba(8, 28, 45, 0.17)',
          },
        },
      }}
    >
      {open && instanceId && (
        <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <Box sx={{ p: { xs: 2.2, sm: 2.8 }, pb: 2.1, borderBottom: '1px solid #E7EDF2', display: 'flex', alignItems: 'flex-start', gap: 1.4 }}>
            <Box
              aria-hidden="true"
              sx={{ width: 46, height: 46, borderRadius: '14px', display: 'grid', placeItems: 'center', bgcolor: '#EEF0FF', color: '#4F46E5', flexShrink: 0 }}
            >
              <DevicesOtherRoundedIcon sx={{ fontSize: 24 }} />
            </Box>
            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
              <Typography variant="overline" component="p" sx={{ color: 'text.secondary', mb: 0.25 }}>
                Карточка экземпляра · №{instanceId}
              </Typography>
              <Typography variant="h5" component="h2" sx={{ fontSize: { xs: '1.08rem', sm: '1.2rem' }, lineHeight: 1.35 }}>
                {item ? item.product_name : 'Загрузка…'}
              </Typography>
              {item && (
                <Typography color="text.secondary" sx={{ fontSize: '0.78rem', mt: 0.35 }}>
                  {item.manufacturer} · {item.model}
                </Typography>
              )}
              {item && (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.8, mt: 1.1 }}>
                  <Chip
                    size="small"
                    icon={<LocalOfferOutlinedIcon sx={{ fontSize: '14px !important' }} />}
                    label={item.category_name}
                    sx={{ bgcolor: '#F0F4F7', color: '#3C5369', border: '1px solid #E1E9F0', '& .MuiChip-icon': { color: '#637C91', ml: '7px', mr: '-2px' }, '& .MuiChip-label': { pl: '5px' } }}
                  />
                  {item.product_is_archived && (
                    <Chip size="small" icon={<ArchiveOutlinedIcon sx={{ fontSize: '14px !important' }} />} label="Товар в архиве" sx={{ bgcolor: '#FFF4DF', color: '#8A4B08', border: '1px solid #F1D7A7', '& .MuiChip-icon': { color: '#A35A08', ml: '7px', mr: '-2px' } }} />
                  )}
                  {item.is_demo && <DemoChip label="Учебные данные" />}
                </Box>
              )}
            </Box>
            <IconButton aria-label="Закрыть карточку" onClick={onClose} size="small" disabled={loading} sx={{ mt: -0.4, mr: -0.5 }}>
              <CloseRoundedIcon fontSize="small" />
            </IconButton>
          </Box>

          <Box className="nice-scrollbar" sx={{ flexGrow: 1, overflowY: 'auto', p: { xs: 2.2, sm: 2.8 }, backgroundColor: '#FBFCFD' }}>
            {loading && !item && <DrawerSkeleton />}
            {error && !item && <ErrorState error={error} onRetry={reload} />}
            {error && item && <ErrorState compact error={error} onRetry={reload} />}
            {!loading && !error && !item && <Alert severity="info">Экземпляр не найден.</Alert>}
            {item && (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.4 }}>
                <Box
                  sx={{
                    p: { xs: 2, sm: 2.3 },
                    borderRadius: '19px',
                    border: `1px solid ${style.border}`,
                    background: `linear-gradient(135deg, ${style.soft} 0%, #FFFFFF 100%)`,
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1.5, flexWrap: 'wrap' }}>
                    <Box>
                      <Typography variant="overline" component="p" sx={{ color: style.color, mb: 0.7 }}>
                        Гарантийный срок
                      </Typography>
                      <StatusChip status={item.status} size="medium" />
                    </Box>
                    <Box sx={{ textAlign: 'right' }}>
                      <Typography className="mono" sx={{ fontSize: item.days_remaining < 0 ? '0.98rem' : '1.16rem', fontWeight: 800, color: style.color, lineHeight: 1.35 }}>
                        {item.days_remaining >= 0 ? shortDaysText(item.days_remaining) : daysText(item.days_remaining)}
                      </Typography>
                      <Typography sx={{ fontSize: '0.68rem', color: 'text.secondary', mt: 0.2 }}>
                        {item.days_remaining >= 0 ? 'до окончания гарантии' : 'гарантийный срок завершён'}
                      </Typography>
                    </Box>
                  </Box>

                  <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 1.5, mt: 2.1 }}>
                    <Box>
                      <Typography sx={{ fontSize: '0.65rem', fontWeight: 700, color: 'text.secondary', mb: 0.35 }}>Дата покупки</Typography>
                      <Typography className="mono" sx={{ fontSize: '0.83rem', fontWeight: 750 }}>{formatDate(item.purchase_date)}</Typography>
                    </Box>
                    <Box>
                      <Typography sx={{ fontSize: '0.65rem', fontWeight: 700, color: 'text.secondary', mb: 0.35 }}>Срок гарантии</Typography>
                      <Typography className="mono" sx={{ fontSize: '0.83rem', fontWeight: 750 }}>{item.warranty_months} мес.</Typography>
                    </Box>
                    <Box>
                      <Typography sx={{ fontSize: '0.65rem', fontWeight: 700, color: 'text.secondary', mb: 0.35 }}>Действует до</Typography>
                      <Typography className="mono" sx={{ fontSize: '0.83rem', fontWeight: 800, color: style.color }}>{formatDate(item.warranty_end_date)}</Typography>
                    </Box>
                  </Box>

                  <Box sx={{ mt: 1.9 }}>
                    <LinearProgress variant="determinate" value={progress} sx={{ '& .MuiLinearProgress-bar': { backgroundColor: style.solid } }} />
                    <Typography sx={{ mt: 0.6, fontSize: '0.66rem', color: 'text.secondary' }}>
                      {item.status === 'expired' ? 'Срок гарантии полностью завершён' : `Прошло ${Math.round(progress)} % гарантийного срока`}
                    </Typography>
                  </Box>
                </Box>

                <Box component="section">
                  <Typography variant="h6" component="h3" sx={{ mb: 1.1, display: 'flex', alignItems: 'center', gap: 0.8 }}>
                    <VerifiedUserRoundedIcon sx={{ fontSize: 19, color: '#0B7768' }} />
                    Сведения о покупке
                  </Typography>
                  <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 1.15 }}>
                    <DetailItem label="Продавец" icon={<StorefrontOutlinedIcon sx={{ fontSize: 13 }} />} span={2}>
                      {item.seller}
                    </DetailItem>
                    <DetailItem label="Серийный номер">{item.serial_number || 'Не указан'}</DetailItem>
                    <DetailItem label="Стоимость">{item.price_cents === null ? 'Не указана' : formatMoney(item.price_cents)}</DetailItem>
                    <DetailItem label="Номер чека" icon={<ReceiptLongRoundedIcon sx={{ fontSize: 13 }} />}>
                      {item.receipt_number || 'Не указан'}
                    </DetailItem>
                    <DetailItem label="Экземпляр в учёте">
                      Добавлен {formatDate(item.created_at?.slice(0, 10))}
                    </DetailItem>
                    <DetailItem label="Примечание" icon={<NotesRoundedIcon sx={{ fontSize: 13 }} />} span={2}>
                      {item.note || 'Нет примечания'}
                    </DetailItem>
                  </Box>
                </Box>

                <Box component="section">
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 1.1 }}>
                    <Typography variant="h6" component="h3" sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
                      <SupportAgentRoundedIcon sx={{ fontSize: 19, color: '#1D4ED8' }} />
                      Обращения
                      <Box component="span" sx={{ ml: 0.2, px: 0.8, py: 0.1, borderRadius: '7px', bgcolor: '#EDF2F6', color: '#50687D', fontSize: '0.71rem', fontWeight: 800 }}>
                        {item.appeals?.length || 0}
                      </Box>
                    </Typography>
                  </Box>
                  {item.appeals?.length ? (
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.1 }}>
                      {item.appeals.map((appeal) => (
                        <Box key={appeal.id} sx={{ p: 1.6, borderRadius: '15px', border: '1px solid #E6EDF2', backgroundColor: '#FFFFFF' }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 0.7, flexWrap: 'wrap' }}>
                            <StatusChip status={appeal.status} type="appeal" />
                            <Typography className="mono" sx={{ fontSize: '0.7rem', color: 'text.secondary', fontWeight: 650 }}>
                              {formatDate(appeal.appeal_date)} · №{appeal.id}
                            </Typography>
                          </Box>
                          <Typography sx={{ fontSize: '0.8rem', lineHeight: 1.55, color: '#253D53' }}>{appeal.problem_description}</Typography>
                          {appeal.result && (
                            <Box sx={{ mt: 1, pt: 1, borderTop: '1px dashed #E2E9EF' }}>
                              <Typography sx={{ fontSize: '0.64rem', textTransform: 'uppercase', letterSpacing: '0.07em', fontWeight: 800, color: '#8192A3', mb: 0.3 }}>
                                Результат рассмотрения
                              </Typography>
                              <Typography sx={{ fontSize: '0.78rem', lineHeight: 1.55, color: '#385268' }}>{appeal.result}</Typography>
                            </Box>
                          )}
                        </Box>
                      ))}
                    </Box>
                  ) : (
                    <Box sx={{ border: '1px dashed #D8E2EA', borderRadius: '15px', backgroundColor: '#FFFFFF' }}>
                      <EmptyState
                        compact
                        icon={<SupportAgentRoundedIcon />}
                        title="Обращений пока нет"
                        description="История обращений по этому экземпляру появится здесь."
                      />
                    </Box>
                  )}
                </Box>
              </Box>
            )}
          </Box>

          {item && (onEdit || onDelete || onCreateAppeal) && (
            <Box sx={{ px: { xs: 2.2, sm: 2.8 }, py: 2, borderTop: '1px solid #E7EDF2', backgroundColor: '#FFFFFF', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
              {onCreateAppeal && (
                <Button variant="contained" startIcon={<SupportAgentRoundedIcon />} onClick={() => onCreateAppeal(item)}>
                  Создать обращение
                </Button>
              )}
              <Box sx={{ flexGrow: 1 }} />
              {onEdit && (
                <Button variant="outlined" startIcon={<EditRoundedIcon />} onClick={() => onEdit(item)}>
                  Изменить
                </Button>
              )}
              {onDelete && (
                <Button color="error" startIcon={<DeleteOutlineRoundedIcon />} onClick={() => onDelete(item)}>
                  Удалить
                </Button>
              )}
            </Box>
          )}
        </Box>
      )}
    </Drawer>
  );
}
