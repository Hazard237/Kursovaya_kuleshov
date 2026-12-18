import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import CategoryRoundedIcon from '@mui/icons-material/CategoryRounded';
import SaveRoundedIcon from '@mui/icons-material/SaveRounded';
import AppDialog from './AppDialog';
import { api, ApiError } from '../api/client';
import { useToast } from '../context/ToastContext';

export default function CategoryDialog({ open, category, onClose, onSaved }) {
  const { showToast } = useToast();
  const editing = Boolean(category);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(category?.name || '');
    setDescription(category?.description || '');
    setErrors({});
    setGeneralError('');
    setSaving(false);
  }, [open, category]);

  const clearError = (field) => {
    if (errors[field]) setErrors((previous) => ({ ...previous, [field]: undefined }));
    if (generalError) setGeneralError('');
  };

  const handleSubmit = async (event) => {
    event?.preventDefault();
    const nextErrors = {};
    const trimmedName = name.trim();
    if (!trimmedName) nextErrors.name = 'Заполните поле «Название категории».';
    else if (trimmedName.length > 100) nextErrors.name = 'Не более 100 символов.';
    if (description.trim().length > 1000) nextErrors.description = 'Не более 1000 символов.';
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }
    setSaving(true);
    setGeneralError('');
    try {
      const payload = { name: trimmedName, description: description.trim() };
      const saved = editing ? await api.updateCategory(category.id, payload) : await api.createCategory(payload);
      showToast(editing ? 'Категория обновлена' : 'Категория добавлена в справочник');
      onSaved?.(saved);
      onClose?.();
    } catch (error) {
      if (error instanceof ApiError) {
        if (Object.keys(error.fields || {}).length) setErrors(error.fields);
        else setGeneralError(error.message);
      } else {
        setGeneralError('Не удалось сохранить категорию. Повторите попытку.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppDialog
      open={open}
      onClose={onClose}
      title={editing ? 'Редактировать категорию' : 'Новая категория'}
      subtitle={editing ? 'Изменения применятся ко всем товарам этой категории.' : 'Добавьте раздел в справочник, чтобы группировать товары.'}
      icon={<CategoryRoundedIcon />}
      maxWidth="xs"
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
            disabled={saving}
            startIcon={saving ? <CircularProgress size={16} color="inherit" /> : editing ? <SaveRoundedIcon /> : <AddRoundedIcon />}
          >
            {saving ? 'Сохранение…' : editing ? 'Сохранить' : 'Добавить'}
          </Button>
        </>
      }
    >
      <TextField
        autoFocus
        fullWidth
        required
        label="Название категории"
        value={name}
        onChange={(event) => {
          setName(event.target.value);
          clearError('name');
        }}
        error={Boolean(errors.name)}
        helperText={errors.name || 'Например: «Электроника и гаджеты»'}
        inputProps={{ maxLength: 100 }}
        sx={{ mt: 0.8, mb: 2 }}
      />
      <TextField
        fullWidth
        label="Описание"
        value={description}
        onChange={(event) => {
          setDescription(event.target.value);
          clearError('description');
        }}
        error={Boolean(errors.description)}
        helperText={errors.description || 'Необязательно. Кратко поясните, какие товары входят в раздел.'}
        multiline
        minRows={3}
        inputProps={{ maxLength: 1000 }}
        sx={{ mb: 1.5 }}
      />
      {generalError && (
        <Alert severity="error" sx={{ mt: 1 }}>
          {generalError}
        </Alert>
      )}
    </AppDialog>
  );
}
