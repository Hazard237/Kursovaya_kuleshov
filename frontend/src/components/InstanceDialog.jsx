import { useEffect, useMemo, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import InputAdornment from '@mui/material/InputAdornment';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import EventAvailableRoundedIcon from '@mui/icons-material/EventAvailableRounded';
import SaveRoundedIcon from '@mui/icons-material/SaveRounded';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import AppDialog from './AppDialog';
import StatusChip from './StatusChip';
import { api, ApiError } from '../api/client';
import { useToast } from '../context/ToastContext';
import { useApi } from '../hooks/useApi';
import {
  daysText,
  formatDate,
  isMoneyInputValid,
  normalizeMoneyInput,
  previewWarranty,
} from '../utils/format';

const EMPTY_FORM = {
  product_id: '',
  purchase_date: '',
  warranty_months: '12',
  seller: '',
  serial_number: '',
  price: '',
  receipt_number: '',
  note: '',
};

function GridTwo({ children }) {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' }, gap: 1.8 }}>
      {children}
    </Box>
  );
}

export default function InstanceDialog({ open, instance, initialProductId = null, todayISO, onClose, onSaved }) {
  const { showToast } = useToast();
  const editing = Boolean(instance);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [saving, setSaving] = useState(false);

  const {
    data: productsData,
    loading: productsLoading,
    error: productsError,
    reload: reloadProducts,
  } = useApi(() => (open ? api.listProducts({ archived: 'all' }) : Promise.resolve(null)), [open]);

  useEffect(() => {
    if (!open) return;
    setForm({
      product_id: instance?.product_id
        ? String(instance.product_id)
        : initialProductId
          ? String(initialProductId)
          : '',
      purchase_date: instance?.purchase_date || '',
      warranty_months: instance ? String(instance.warranty_months) : '12',
      seller: instance?.seller || '',
      serial_number: instance?.serial_number || '',
      price: instance?.price ?? '',
      receipt_number: instance?.receipt_number || '',
      note: instance?.note || '',
    });
    setErrors({});
    setGeneralError('');
    setSaving(false);
  }, [open, instance, initialProductId]);

  const products = useMemo(() => {
    const items = productsData?.items || [];
    return items.filter((product) => !product.is_archived || (editing && product.id === instance.product_id));
  }, [productsData, editing, instance]);

  const updateField = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    if (errors[field]) setErrors((previous) => ({ ...previous, [field]: undefined }));
    if (generalError) setGeneralError('');
  };

  const monthsNumber = /^\d+$/.test(form.warranty_months.trim()) ? Number(form.warranty_months.trim()) : null;
  const purchaseLooksValid = /^\d{4}-\d{2}-\d{2}$/.test(form.purchase_date) && form.purchase_date <= todayISO;
  const preview =
    purchaseLooksValid && monthsNumber && monthsNumber >= 1 && monthsNumber <= 1200
      ? previewWarranty(form.purchase_date, monthsNumber, todayISO)
      : null;

  const handleSubmit = async (event) => {
    event?.preventDefault();
    const nextErrors = {};
    if (!form.product_id) nextErrors.product_id = 'Выберите товар из каталога.';
    if (!form.purchase_date) nextErrors.purchase_date = 'Укажите дату покупки.';
    else if (!/^\d{4}-\d{2}-\d{2}$/.test(form.purchase_date)) nextErrors.purchase_date = 'Укажите дату в формате ДД.ММ.ГГГГ.';
    else if (form.purchase_date > todayISO) nextErrors.purchase_date = 'Дата покупки не может быть позже текущей даты.';
    if (!form.warranty_months.trim()) nextErrors.warranty_months = 'Укажите срок гарантии в месяцах.';
    else if (!/^[+-]?\d+$/.test(form.warranty_months.trim())) nextErrors.warranty_months = 'Срок гарантии должен быть целым числом месяцев.';
    else if (Number(form.warranty_months) <= 0) nextErrors.warranty_months = 'Срок гарантии должен быть положительным целым числом месяцев.';
    else if (Number(form.warranty_months) > 1200) nextErrors.warranty_months = 'Срок гарантии не может превышать 1200 месяцев.';
    if (!form.seller.trim()) nextErrors.seller = 'Укажите продавца или магазин.';
    else if (form.seller.trim().length > 160) nextErrors.seller = 'Не более 160 символов.';
    if (form.serial_number.trim().length > 120) nextErrors.serial_number = 'Не более 120 символов.';
    if (form.price.trim() && !isMoneyInputValid(form.price)) nextErrors.price = 'Введите сумму в рублях, например 15990.00 (не более двух знаков после запятой).';
    if (form.receipt_number.trim().length > 80) nextErrors.receipt_number = 'Не более 80 символов.';
    if (form.note.trim().length > 1000) nextErrors.note = 'Не более 1000 символов.';
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }
    setSaving(true);
    setGeneralError('');
    const normalizedPrice = normalizeMoneyInput(form.price);
    const payload = {
      product_id: Number(form.product_id),
      purchase_date: form.purchase_date,
      warranty_months: Number(form.warranty_months),
      seller: form.seller.trim(),
      serial_number: form.serial_number.trim() || null,
      price: normalizedPrice || null,
      receipt_number: form.receipt_number.trim() || null,
      note: form.note.trim() || null,
    };
    try {
      const saved = editing ? await api.updateInstance(instance.id, payload) : await api.createInstance(payload);
      showToast(
        editing
          ? 'Данные экземпляра обновлены'
          : `Покупка зарегистрирована. Гарантия действует до ${formatDate(saved.warranty_end_date)}`,
      );
      onSaved?.(saved, editing ? 'edit' : 'create');
      onClose?.();
    } catch (error) {
      if (error instanceof ApiError) {
        if (Object.keys(error.fields || {}).length) setErrors(error.fields);
        else setGeneralError(error.message);
      } else {
        setGeneralError('Не удалось сохранить экземпляр. Повторите попытку.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppDialog
      open={open}
      onClose={onClose}
      title={editing ? 'Редактировать экземпляр' : 'Зарегистрировать покупку'}
      subtitle="Один экземпляр — одна запись. Дата окончания гарантии и её статус рассчитываются автоматически."
      icon={<ShoppingBagOutlinedIcon />}
      iconBackground="#E8F0FF"
      iconColor="#1D4ED8"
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
            disabled={saving || (!productsLoading && !productsError && products.length === 0)}
            startIcon={saving ? <CircularProgress size={16} color="inherit" /> : editing ? <SaveRoundedIcon /> : <AddRoundedIcon />}
          >
            {saving ? 'Сохранение…' : editing ? 'Сохранить изменения' : 'Зарегистрировать'}
          </Button>
        </>
      }
    >
      {productsError && (
        <Alert
          severity="error"
          sx={{ mb: 1.8, mt: 0.6 }}
          action={
            <Button color="inherit" size="small" onClick={reloadProducts}>
              Повторить
            </Button>
          }
        >
          Не удалось загрузить список товаров: {productsError.message}
        </Alert>
      )}
      {!productsLoading && !productsError && products.length === 0 && (
        <Alert severity="info" sx={{ mb: 1.8, mt: 0.6 }}>
          В каталоге нет доступных товаров. Сначала добавьте товар в разделе «Товары» — затем вернитесь к регистрации покупки.
        </Alert>
      )}
      <TextField
        select
        required
        fullWidth
        label="Товар"
        value={form.product_id}
        onChange={(event) => updateField('product_id', event.target.value)}
        error={Boolean(errors.product_id)}
        helperText={
          errors.product_id ||
          (productsLoading ? 'Загружаем каталог…' : products.length ? 'Выберите модель из справочника товаров' : 'Доступных товаров пока нет')
        }
        disabled={productsLoading}
        sx={{ mt: 0.7, mb: 1.8 }}
        slotProps={{ select: { MenuProps: { PaperProps: { style: { maxHeight: 320 } } } } }}
      >
        {products.map((product) => (
          <MenuItem key={product.id} value={String(product.id)}>
            {product.name} — {product.manufacturer} · {product.model}
            {product.is_archived ? ' (архив)' : ''}
          </MenuItem>
        ))}
      </TextField>

      <GridTwo>
        <TextField
          required
          fullWidth
          type="date"
          label="Дата покупки"
          value={form.purchase_date}
          onChange={(event) => updateField('purchase_date', event.target.value)}
          error={Boolean(errors.purchase_date)}
          helperText={errors.purchase_date || `Не позже ${formatDate(todayISO)}`}
          slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: todayISO } }}
        />
        <TextField
          required
          fullWidth
          type="number"
          label="Срок гарантии"
          value={form.warranty_months}
          onChange={(event) => updateField('warranty_months', event.target.value)}
          error={Boolean(errors.warranty_months)}
          helperText={errors.warranty_months || 'Целое число календарных месяцев'}
          slotProps={{
            htmlInput: { min: 1, max: 1200, step: 1, inputMode: 'numeric' },
            input: { endAdornment: <InputAdornment position="end">мес.</InputAdornment> },
          }}
        />
      </GridTwo>

      <Box sx={{ mt: 1.8, mb: 1.8 }}>
        <TextField
          required
          fullWidth
          label="Продавец или магазин"
          placeholder="Например: Учебный салон «Техностарт»"
          value={form.seller}
          onChange={(event) => updateField('seller', event.target.value)}
          error={Boolean(errors.seller)}
          helperText={errors.seller || 'Организация или продавец, у которого приобретён экземпляр'}
          inputProps={{ maxLength: 160 }}
        />
      </Box>

      <GridTwo>
        <TextField
          fullWidth
          label="Серийный номер"
          placeholder="Необязательно"
          value={form.serial_number}
          onChange={(event) => updateField('serial_number', event.target.value)}
          error={Boolean(errors.serial_number)}
          helperText={errors.serial_number || 'Если указан, должен быть уникальным'}
          inputProps={{ maxLength: 120 }}
        />
        <TextField
          fullWidth
          label="Стоимость покупки"
          placeholder="Необязательно"
          value={form.price}
          onChange={(event) => updateField('price', event.target.value)}
          error={Boolean(errors.price)}
          helperText={errors.price || 'Если не указана, не учитывается в финансовой статистике'}
          slotProps={{
            htmlInput: { inputMode: 'decimal', autoComplete: 'off' },
            input: { endAdornment: <InputAdornment position="end">₽</InputAdornment> },
          }}
        />
      </GridTwo>

      <GridTwo>
        <TextField
          fullWidth
          label="Номер чека"
          placeholder="Необязательно"
          value={form.receipt_number}
          onChange={(event) => updateField('receipt_number', event.target.value)}
          error={Boolean(errors.receipt_number)}
          helperText={errors.receipt_number || 'Реквизит документа о покупке'}
          inputProps={{ maxLength: 80 }}
        />
        <TextField
          fullWidth
          label="Примечание"
          placeholder="Необязательно"
          value={form.note}
          onChange={(event) => updateField('note', event.target.value)}
          error={Boolean(errors.note)}
          helperText={errors.note || 'Например, кому подарен товар'}
          inputProps={{ maxLength: 1000 }}
        />
      </GridTwo>

      <Box
        sx={{
          mt: 2,
          p: 1.8,
          borderRadius: '16px',
          border: '1px solid #D6EAE4',
          background: 'linear-gradient(120deg, #F0F9F7 0%, #F8FBFC 100%)',
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          minHeight: 82,
        }}
      >
        <Box
          aria-hidden="true"
          sx={{
            width: 40,
            height: 40,
            borderRadius: '12px',
            display: 'grid',
            placeItems: 'center',
            bgcolor: preview ? '#DDF2EC' : '#E8EEF2',
            color: preview ? '#0B7768' : '#728596',
            flexShrink: 0,
          }}
        >
          <EventAvailableRoundedIcon sx={{ fontSize: 21 }} />
        </Box>
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography sx={{ fontSize: '0.66rem', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 800, color: 'text.secondary' }}>
            Окончание гарантии · предварительный расчёт
          </Typography>
          {preview ? (
            <>
              <Typography sx={{ fontWeight: 800, fontSize: '0.9rem', mt: 0.25 }}>{formatDate(preview.endDate, { long: true })}</Typography>
              <Typography sx={{ fontSize: '0.73rem', color: 'text.secondary', mt: 0.15 }}>
                {daysText(preview.daysRemaining)} · {formatDate(preview.endDate)}
              </Typography>
            </>
          ) : (
            <Typography sx={{ fontSize: '0.78rem', color: 'text.secondary', mt: 0.35 }}>
              Укажите дату покупки и срок гарантии — дата окончания и статус появятся здесь.
            </Typography>
          )}
        </Box>
        {preview && <StatusChip status={preview.status} />}
      </Box>
      <Typography sx={{ mt: 0.8, px: 0.4, fontSize: '0.68rem', color: 'text.secondary', lineHeight: 1.45 }}>
        Гарантия прибавляется календарными месяцами. Если нужного числа в месяце нет, используется последний день месяца. Итоговый расчёт выполняет сервер.
      </Typography>

      {generalError && (
        <Alert severity="error" sx={{ mt: 1.5 }}>
          {generalError}
        </Alert>
      )}
    </AppDialog>
  );
}
