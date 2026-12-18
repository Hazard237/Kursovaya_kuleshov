import { useEffect, useMemo, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import SupportAgentRoundedIcon from '@mui/icons-material/SupportAgentRounded';
import AppDialog from './AppDialog';
import { api, ApiError } from '../api/client';
import { useToast } from '../context/ToastContext';
import { useApi } from '../hooks/useApi';
import { WARRANTY_STATUS } from '../constants';
import { formatDate } from '../utils/format';

export default function AppealDialog({ open, initialInstanceId = null, todayISO, onClose, onSaved }) {
  const { showToast } = useToast();
  const [form, setForm] = useState({ instance_id: '', appeal_date: todayISO, problem_description: '' });
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [saving, setSaving] = useState(false);

  const { data: instancesData, loading: instancesLoading, error: instancesError, reload: reloadInstances } = useApi(
    () => (open ? api.listInstances({ sort: 'name_asc' }) : Promise.resolve(null)),
    [open],
  );
  const instances = useMemo(() => instancesData?.items || [], [instancesData]);

  useEffect(() => {
    if (!open) return;
    setForm({
      instance_id: initialInstanceId ? String(initialInstanceId) : '',
      appeal_date: todayISO,
      problem_description: '',
    });
    setErrors({});
    setGeneralError('');
    setSaving(false);
  }, [open, initialInstanceId, todayISO]);

  const selected = instances.find((item) => String(item.id) === form.instance_id);
  const updateField = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    if (errors[field]) setErrors((previous) => ({ ...previous, [field]: undefined }));
    if (generalError) setGeneralError('');
  };

  const handleSubmit = async (event) => {
    event?.preventDefault();
    const nextErrors = {};
    if (!form.instance_id) nextErrors.instance_id = 'Выберите экземпляр товара.';
    if (!form.appeal_date) nextErrors.appeal_date = 'Укажите дату обращения.';
    else if (!/^\d{4}-\d{2}-\d{2}$/.test(form.appeal_date)) nextErrors.appeal_date = 'Укажите дату в формате ДД.ММ.ГГГГ.';
    else if (form.appeal_date > todayISO) nextErrors.appeal_date = 'Дата обращения не может быть позже текущей даты.';
    else if (selected && form.appeal_date < selected.purchase_date) nextErrors.appeal_date = `Дата обращения не может быть раньше даты покупки (${formatDate(selected.purchase_date)}).`;
    if (!form.problem_description.trim()) nextErrors.problem_description = 'Опишите проблему с товаром.';
    else if (form.problem_description.trim().length > 3000) nextErrors.problem_description = 'Не более 3000 символов.';
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }
    setSaving(true);
    setGeneralError('');
    try {
      const saved = await api.createAppeal({
        instance_id: Number(form.instance_id),
        appeal_date: form.appeal_date,
        problem_description: form.problem_description.trim(),
        status: 'new',
      });
      showToast(`Обращение №${saved.id} зарегистрировано со статусом «Новое»`);
      onSaved?.(saved);
      onClose?.();
    } catch (error) {
      if (error instanceof ApiError) {
        if (Object.keys(error.fields || {}).length) setErrors(error.fields);
        else setGeneralError(error.message);
      } else {
        setGeneralError('Не удалось создать обращение. Повторите попытку.');
      }
    } finally {
      setSaving(false);
    }
  };

  const noInstances = !instancesLoading && !instancesError && instances.length === 0;

  return (
    <AppDialog
      open={open}
      onClose={onClose}
      title="Новое гарантийное обращение"
      subtitle="Зафиксируйте проблему по конкретному экземпляру. После создания можно изменить статус и результат рассмотрения."
      icon={<SupportAgentRoundedIcon />}
      iconBackground="#EEF0FF"
      iconColor="#4F46E5"
      maxWidth="sm"
      loading={saving}
      onSubmit={handleSubmit}
      actions={
        <>
          <Button variant="outlined" color="inherit" onClick={onClose} disabled={saving}>
            Отмена
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={saving || noInstances}
            startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <AddRoundedIcon />}
          >
            {saving ? 'Сохранение…' : 'Зарегистрировать обращение'}
          </Button>
        </>
      }
    >
      {instancesError && (
        <Alert
          severity="error"
          sx={{ mb: 1.8, mt: 0.6 }}
          action={
            <Button color="inherit" size="small" onClick={reloadInstances}>
              Повторить
            </Button>
          }
        >
          Не удалось загрузить экземпляры: {instancesError.message}
        </Alert>
      )}
      {noInstances && (
        <Alert severity="info" sx={{ mb: 1.8, mt: 0.5 }}>
          В учёте пока нет экземпляров. Сначала зарегистрируйте покупку в разделе «Учёт приобретений».
        </Alert>
      )}
      <TextField
        select
        required
        fullWidth
        label="Экземпляр товара"
        value={form.instance_id}
        onChange={(event) => updateField('instance_id', event.target.value)}
        error={Boolean(errors.instance_id)}
        helperText={
          errors.instance_id ||
          (instancesLoading
            ? 'Загружаем экземпляры…'
            : selected
              ? `Гарантия: ${WARRANTY_STATUS[selected.status]?.label || '—'} · до ${formatDate(selected.warranty_end_date)}`
              : 'Выберите конкретный зарегистрированный экземпляр')
        }
        disabled={instancesLoading}
        sx={{ mt: 0.7, mb: 1.8 }}
        slotProps={{ select: { MenuProps: { PaperProps: { style: { maxHeight: 330 } } } } }}
      >
        {instances.map((item) => (
          <MenuItem key={item.id} value={String(item.id)}>
            {item.product_name} — {item.manufacturer} · {item.model}
            {item.serial_number ? ` · ${item.serial_number}` : ''}
          </MenuItem>
        ))}
      </TextField>

      <TextField
        required
        fullWidth
        type="date"
        label="Дата обращения"
        value={form.appeal_date}
        onChange={(event) => updateField('appeal_date', event.target.value)}
        error={Boolean(errors.appeal_date)}
        helperText={errors.appeal_date || `Не позже ${formatDate(todayISO)}${selected ? ` и не раньше даты покупки` : ''}`}
        slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: todayISO, min: selected?.purchase_date || undefined } }}
        sx={{ mb: 1.8 }}
      />

      <TextField
        required
        autoFocus={Boolean(initialInstanceId)}
        fullWidth
        label="Описание проблемы"
        placeholder="Что произошло с товаром? Опишите признаки неисправности и обстоятельства обращения."
        value={form.problem_description}
        onChange={(event) => updateField('problem_description', event.target.value)}
        error={Boolean(errors.problem_description)}
        helperText={errors.problem_description || `${form.problem_description.trim().length} / 3000 символов`}
        multiline
        minRows={4}
        inputProps={{ maxLength: 3000 }}
        sx={{ mb: 1.6 }}
      />

      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, p: 1.35, borderRadius: '13px', backgroundColor: '#F4F8FA', border: '1px solid #E5EDF2' }}>
        <InfoOutlinedIcon sx={{ fontSize: 17, color: '#5E768B', mt: '1px', flexShrink: 0 }} />
        <Typography sx={{ fontSize: '0.74rem', color: '#546B80', lineHeight: 1.55 }}>
          Обращение не изменяет дату окончания гарантии. Новое обращение получает статус «Новое», его можно перевести на рассмотрение, а затем зафиксировать результат.
        </Typography>
      </Box>
      {generalError && (
        <Alert severity="error" sx={{ mt: 1.5 }}>
          {generalError}
        </Alert>
      )}
    </AppDialog>
  );
}
