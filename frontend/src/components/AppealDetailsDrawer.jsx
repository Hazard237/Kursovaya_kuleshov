import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Skeleton from '@mui/material/Skeleton';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import SaveRoundedIcon from '@mui/icons-material/SaveRounded';
import SupportAgentRoundedIcon from '@mui/icons-material/SupportAgentRounded';
import { api, ApiError } from '../api/client';
import { APPEAL_ORDER, APPEAL_STATUS, WARRANTY_STATUS } from '../constants';
import { useToast } from '../context/ToastContext';
import { useApi } from '../hooks/useApi';
import { formatDate } from '../utils/format';
import DemoChip from './DemoChip';
import ErrorState from './ErrorState';
import StatusChip from './StatusChip';

const STATUS_HINTS = {
  new: 'Обращение зарегистрировано, работа по нему ещё не начата.',
  in_review: 'Проводится проверка обстоятельств или диагностика товара.',
  satisfied: 'Требование покупателя удовлетворено, зафиксируйте итог.',
  rejected: 'В удовлетворении требования отказано, укажите причину.',
};

function DrawerSkeleton() {
  return (
    <Box sx={{ p: 3 }}>
      <Skeleton variant="rounded" height={110} sx={{ borderRadius: '18px', mb: 2 }} />
      <Skeleton variant="rounded" height={130} sx={{ borderRadius: '18px', mb: 2 }} />
      <Skeleton variant="rounded" height={240} sx={{ borderRadius: '18px' }} />
    </Box>
  );
}

export default function AppealDetailsDrawer({ appealId, open, onClose, onChanged }) {
  const { showToast } = useToast();
  const { data: appeal, loading, error, reload, setData } = useApi(
    () => (open && appealId ? api.getAppeal(appealId) : Promise.resolve(null)),
    [open, appealId],
  );
  const [form, setForm] = useState({ status: 'new', result: '' });
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !appeal) return;
    setForm({ status: appeal.status, result: appeal.result || '' });
    setErrors({});
    setGeneralError('');
  }, [open, appeal]);

  const updateField = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    if (errors[field]) setErrors((previous) => ({ ...previous, [field]: undefined }));
    if (generalError) setGeneralError('');
  };

  const handleSubmit = async (event) => {
    event?.preventDefault();
    if (!appeal) return;
    const nextErrors = {};
    if (!APPEAL_STATUS[form.status]) nextErrors.status = 'Выберите допустимый статус обращения.';
    if (form.result.trim().length > 3000) nextErrors.result = 'Не более 3000 символов.';
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }
    setSaving(true);
    setGeneralError('');
    try {
      const saved = await api.updateAppeal(appeal.id, { status: form.status, result: form.result.trim() || null });
      setData(saved);
      showToast(`Обращение №${saved.id}: статус «${APPEAL_STATUS[saved.status].label}» сохранён`);
      onChanged?.();
    } catch (requestError) {
      if (requestError instanceof ApiError) {
        if (Object.keys(requestError.fields || {}).length) setErrors(requestError.fields);
        else setGeneralError(requestError.message);
      } else {
        setGeneralError('Не удалось сохранить изменения. Повторите попытку.');
      }
    } finally {
      setSaving(false);
    }
  };

  const instance = appeal?.instance;
  const warrantyStyle = WARRANTY_STATUS[instance?.warranty_status] || {};

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={saving ? undefined : onClose}
      sx={{ zIndex: (theme) => theme.zIndex.drawer + 10 }}
      slotProps={{
        paper: {
          sx: {
            width: { xs: '100%', sm: 600 },
            maxWidth: '100vw',
            borderTopLeftRadius: { xs: 0, sm: '26px' },
            borderBottomLeftRadius: { xs: 0, sm: '26px' },
            overflow: 'hidden',
            boxShadow: '-24px 0 70px rgba(8, 28, 45, 0.17)',
          },
        },
      }}
    >
      {open && appealId && (
        <Box component="form" noValidate onSubmit={handleSubmit} sx={{ height: '100%', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <Box sx={{ p: { xs: 2.2, sm: 2.8 }, pb: 2.1, borderBottom: '1px solid #E7EDF2', display: 'flex', alignItems: 'flex-start', gap: 1.4 }}>
            <Box aria-hidden="true" sx={{ width: 46, height: 46, borderRadius: '14px', display: 'grid', placeItems: 'center', bgcolor: '#EEF0FF', color: '#4F46E5', flexShrink: 0 }}>
              <SupportAgentRoundedIcon sx={{ fontSize: 24 }} />
            </Box>
            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
              <Typography variant="overline" component="p" sx={{ color: 'text.secondary', mb: 0.25 }}>
                Гарантийное обращение · №{appealId}
              </Typography>
              <Typography variant="h5" component="h2" sx={{ fontSize: { xs: '1.08rem', sm: '1.2rem' }, lineHeight: 1.35 }}>
                {appeal ? appeal.instance.product_name : 'Загрузка…'}
              </Typography>
              {appeal && (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.9, mt: 0.8 }}>
                  <StatusChip status={appeal.status} type="appeal" />
                  <Typography sx={{ fontSize: '0.72rem', color: 'text.secondary', fontWeight: 600 }}>
                    {formatDate(appeal.appeal_date)} · {appeal.instance.manufacturer} · {appeal.instance.model}
                  </Typography>
                  {appeal.is_demo && <DemoChip label="Учебные данные" />}
                </Box>
              )}
            </Box>
            <IconButton aria-label="Закрыть обращение" onClick={onClose} size="small" disabled={saving} sx={{ mt: -0.4, mr: -0.5 }}>
              <CloseRoundedIcon fontSize="small" />
            </IconButton>
          </Box>

          <Box className="nice-scrollbar" sx={{ flexGrow: 1, overflowY: 'auto', p: { xs: 2.2, sm: 2.8 }, backgroundColor: '#FBFCFD' }}>
            {loading && !appeal && <DrawerSkeleton />}
            {error && !appeal && <ErrorState error={error} onRetry={reload} />}
            {error && appeal && <ErrorState compact error={error} onRetry={reload} />}
            {appeal && instance && (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.2 }}>
                <Box sx={{ p: 2, borderRadius: '17px', border: '1px solid #E6EDF2', backgroundColor: '#FFFFFF' }}>
                  <Typography variant="overline" component="p" sx={{ color: 'text.secondary', mb: 0.65 }}>
                    Описание проблемы
                  </Typography>
                  <Typography sx={{ fontSize: '0.88rem', lineHeight: 1.65, color: '#20384E' }}>{appeal.problem_description}</Typography>
                </Box>

                <Box sx={{ p: 1.8, borderRadius: '17px', border: '1px solid #E4EBF1', backgroundColor: '#FFFFFF', display: 'flex', gap: 1.4, alignItems: 'center' }}>
                  <Box sx={{ width: 40, height: 40, borderRadius: '12px', display: 'grid', placeItems: 'center', backgroundColor: warrantyStyle.background, color: warrantyStyle.color, flexShrink: 0 }}>
                    <SupportAgentRoundedIcon sx={{ fontSize: 20 }} />
                  </Box>
                  <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                    <Typography sx={{ fontSize: '0.82rem', fontWeight: 750 }}>{instance.product_name}</Typography>
                    <Typography sx={{ fontSize: '0.71rem', color: 'text.secondary', mt: 0.2 }}>
                      Экземпляр №{instance.id} · {instance.serial_number || 'без серийного номера'} · гарантия до {formatDate(instance.warranty_end_date)}
                    </Typography>
                  </Box>
                  <StatusChip status={instance.warranty_status} />
                </Box>

                <Box sx={{ p: { xs: 1.9, sm: 2.1 }, borderRadius: '18px', border: '1px solid #DDE8EF', backgroundColor: '#FFFFFF' }}>
                  <Typography variant="h6" component="h3" sx={{ mb: 0.35 }}>
                    Рассмотрение обращения
                  </Typography>
                  <Typography color="text.secondary" sx={{ fontSize: '0.76rem', mb: 1.6 }}>
                    Измените статус и зафиксируйте результат — изменения сохранятся в базе данных.
                  </Typography>
                  <TextField
                    select
                    required
                    fullWidth
                    label="Статус обращения"
                    value={form.status}
                    onChange={(event) => updateField('status', event.target.value)}
                    error={Boolean(errors.status)}
                    helperText={errors.status || STATUS_HINTS[form.status]}
                    sx={{ mb: 1.8 }}
                  >
                    {APPEAL_ORDER.map((status) => (
                      <MenuItem key={status} value={status}>
                        {APPEAL_STATUS[status].label}
                      </MenuItem>
                    ))}
                  </TextField>
                  <TextField
                    fullWidth
                    label="Результат рассмотрения"
                    placeholder="Например: выполнена замена товара или отказано из-за нарушения условий эксплуатации"
                    value={form.result}
                    onChange={(event) => updateField('result', event.target.value)}
                    error={Boolean(errors.result)}
                    helperText={errors.result || 'Необязательно. Можно дополнить позже при изменении статуса.'}
                    multiline
                    minRows={3}
                    inputProps={{ maxLength: 3000 }}
                  />
                </Box>

                <Box component="section">
                  <Typography variant="h6" component="h3" sx={{ display: 'flex', alignItems: 'center', gap: 0.8, mb: 1.1 }}>
                    <HistoryRoundedIcon sx={{ fontSize: 19, color: '#1D4ED8' }} />
                    История обращений по экземпляру
                    <Box component="span" sx={{ px: 0.8, py: 0.1, borderRadius: '7px', backgroundColor: '#EDF2F6', color: '#50687D', fontSize: '0.71rem', fontWeight: 800 }}>
                      {appeal.history?.length || 0}
                    </Box>
                  </Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.05 }}>
                    {(appeal.history || []).map((entry) => {
                      const current = entry.id === appeal.id;
                      const statusStyle = APPEAL_STATUS[entry.status] || {};
                      return (
                        <Box
                          key={entry.id}
                          sx={{
                            position: 'relative',
                            pl: 2.2,
                            '&::before': {
                              content: '""',
                              position: 'absolute',
                              left: 4,
                              top: 8,
                              width: 8,
                              height: 8,
                              borderRadius: '50%',
                              backgroundColor: statusStyle.solid,
                              boxShadow: '0 0 0 3px #FFFFFF',
                            },
                            '&::after': {
                              content: '""',
                              position: 'absolute',
                              left: 7.5,
                              top: 19,
                              bottom: -15,
                              width: 1,
                              backgroundColor: '#DFE8EE',
                            },
                            '&:last-child::after': { display: 'none' },
                          }}
                        >
                          <Box sx={{ p: 1.5, borderRadius: '14px', border: current ? `1px solid ${statusStyle.border}` : '1px solid #E8EEF3', backgroundColor: current ? statusStyle.soft : '#FFFFFF' }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap', mb: 0.55 }}>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                                <StatusChip status={entry.status} type="appeal" />
                                {current && <Typography sx={{ fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'text.secondary' }}>текущее</Typography>}
                              </Box>
                              <Typography className="mono" sx={{ fontSize: '0.69rem', color: 'text.secondary', fontWeight: 650 }}>{formatDate(entry.appeal_date)} · №{entry.id}</Typography>
                            </Box>
                            <Typography sx={{ fontSize: '0.79rem', lineHeight: 1.55, color: '#2C455C' }}>{entry.problem_description}</Typography>
                            {entry.result && (
                              <Typography sx={{ mt: 0.75, pt: 0.75, borderTop: '1px dashed #DFE8EE', fontSize: '0.77rem', lineHeight: 1.55, color: '#496278' }}>
                                <strong>Результат:</strong> {entry.result}
                              </Typography>
                            )}
                          </Box>
                        </Box>
                      );
                    })}
                  </Box>
                </Box>

                {generalError && <Alert severity="error">{generalError}</Alert>}
              </Box>
            )}
          </Box>

          {appeal && (
            <Box sx={{ px: { xs: 2.2, sm: 2.8 }, py: 1.9, borderTop: '1px solid #E7EDF2', backgroundColor: '#FFFFFF', display: 'flex', alignItems: 'center', gap: 1.4 }}>
              <Typography sx={{ fontSize: '0.72rem', color: 'text.secondary', flexGrow: 1, lineHeight: 1.45 }}>
                {form.status === appeal.status && form.result.trim() === (appeal.result || '')
                  ? 'Изменений пока нет'
                  : 'Есть несохранённые изменения'}
              </Typography>
              <Button variant="outlined" color="inherit" onClick={onClose} disabled={saving}>
                Закрыть
              </Button>
              <Button
                type="submit"
                variant="contained"
                disabled={saving}
                startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <SaveRoundedIcon />}
              >
                {saving ? 'Сохранение…' : 'Сохранить'}
              </Button>
            </Box>
          )}
        </Box>
      )}
    </Drawer>
  );
}
