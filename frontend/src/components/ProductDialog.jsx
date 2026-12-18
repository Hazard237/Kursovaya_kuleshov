import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import DevicesOtherRoundedIcon from '@mui/icons-material/DevicesOtherRounded';
import SaveRoundedIcon from '@mui/icons-material/SaveRounded';
import AppDialog from './AppDialog';
import { api, ApiError } from '../api/client';
import { useToast } from '../context/ToastContext';

const EMPTY_FORM = { name: '', manufacturer: '', model: '', category_id: '' };

export default function ProductDialog({ open, product, categories = [], onClose, onSaved, onNeedCategory }) {
  const { showToast } = useToast();
  const editing = Boolean(product);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm({
      name: product?.name || '',
      manufacturer: product?.manufacturer || '',
      model: product?.model || '',
      category_id: product?.category_id ? String(product.category_id) : '',
    });
    setErrors({});
    setGeneralError('');
    setSaving(false);
  }, [open, product]);

  const updateField = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    if (errors[field]) setErrors((previous) => ({ ...previous, [field]: undefined }));
    if (generalError) setGeneralError('');
  };

  const handleSubmit = async (event) => {
    event?.preventDefault();
    const nextErrors = {};
    if (!form.category_id) nextErrors.category_id = 'Выберите категорию товара.';
    if (!form.name.trim()) nextErrors.name = 'Заполните поле «Название товара».';
    else if (form.name.trim().length > 160) nextErrors.name = 'Не более 160 символов.';
    if (!form.manufacturer.trim()) nextErrors.manufacturer = 'Заполните поле «Производитель».';
    else if (form.manufacturer.trim().length > 120) nextErrors.manufacturer = 'Не более 120 символов.';
    if (!form.model.trim()) nextErrors.model = 'Заполните поле «Модель».';
    else if (form.model.trim().length > 100) nextErrors.model = 'Не более 100 символов.';
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }
    setSaving(true);
    setGeneralError('');
    try {
      const payload = {
        name: form.name.trim(),
        manufacturer: form.manufacturer.trim(),
        model: form.model.trim(),
        category_id: Number(form.category_id),
      };
      const saved = editing ? await api.updateProduct(product.id, payload) : await api.createProduct(payload);
      showToast(editing ? 'Данные товара обновлены' : 'Товар добавлен в каталог');
      onSaved?.(saved);
      onClose?.();
    } catch (error) {
      if (error instanceof ApiError) {
        if (Object.keys(error.fields || {}).length) setErrors(error.fields);
        else setGeneralError(error.message);
      } else {
        setGeneralError('Не удалось сохранить товар. Повторите попытку.');
      }
    } finally {
      setSaving(false);
    }
  };

  const categoriesMissing = categories.length === 0;

  return (
    <AppDialog
      open={open}
      onClose={onClose}
      title={editing ? 'Редактировать товар' : 'Новый товар'}
      subtitle="Модель справочника. Купленные экземпляры учитываются отдельно и имеют собственные гарантии."
      icon={<DevicesOtherRoundedIcon />}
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
            disabled={saving || categoriesMissing}
            startIcon={saving ? <CircularProgress size={16} color="inherit" /> : editing ? <SaveRoundedIcon /> : <AddRoundedIcon />}
          >
            {saving ? 'Сохранение…' : editing ? 'Сохранить' : 'Добавить товар'}
          </Button>
        </>
      }
    >
      {categoriesMissing && (
        <Alert
          severity="info"
          sx={{ mb: 2, mt: 0.6 }}
          action={
            <Button color="inherit" size="small" onClick={onNeedCategory}>
              К категориям
            </Button>
          }
        >
          Сначала создайте хотя бы одну категорию — без неё товар добавить нельзя.
        </Alert>
      )}
      <TextField
        autoFocus
        required
        fullWidth
        label="Название товара"
        placeholder="Например: Смартфон «Вектор S7»"
        value={form.name}
        onChange={(event) => updateField('name', event.target.value)}
        error={Boolean(errors.name)}
        helperText={errors.name || 'Отображается в каталоге, покупках, контроле гарантий и отчётах.'}
        inputProps={{ maxLength: 160 }}
        sx={{ mt: 0.8, mb: 2 }}
      />
      <TextField
        select
        required
        fullWidth
        label="Категория"
        value={form.category_id}
        onChange={(event) => updateField('category_id', event.target.value)}
        error={Boolean(errors.category_id)}
        helperText={errors.category_id || 'Раздел справочника категорий'}
        sx={{ mb: 2 }}
      >
        {categories.map((category) => (
          <MenuItem key={category.id} value={String(category.id)}>
            {category.name}
          </MenuItem>
        ))}
      </TextField>
      <BoxGrid>
        <TextField
          required
          fullWidth
          label="Производитель"
          placeholder="Например: Вектор Тех"
          value={form.manufacturer}
          onChange={(event) => updateField('manufacturer', event.target.value)}
          error={Boolean(errors.manufacturer)}
          helperText={errors.manufacturer || 'Используется в поиске по производителю.'}
          inputProps={{ maxLength: 120 }}
        />
        <TextField
          required
          fullWidth
          label="Модель"
          placeholder="Например: VS-7/128"
          value={form.model}
          onChange={(event) => updateField('model', event.target.value)}
          error={Boolean(errors.model)}
          helperText={errors.model || 'Обозначение модели производителя.'}
          inputProps={{ maxLength: 100 }}
        />
      </BoxGrid>
      {generalError && (
        <Alert severity="error" sx={{ mt: 1.5 }}>
          {generalError}
        </Alert>
      )}
    </AppDialog>
  );
}

function BoxGrid({ children }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 16 }}>
      {children}
    </div>
  );
}
