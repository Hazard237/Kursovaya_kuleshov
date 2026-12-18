import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Skeleton from '@mui/material/Skeleton';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CategoryRoundedIcon from '@mui/icons-material/CategoryRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import FolderOpenRoundedIcon from '@mui/icons-material/FolderOpenRounded';
import { api, ApiError } from '../api/client';
import { useApi } from '../hooks/useApi';
import { useToast } from '../context/ToastContext';
import { useApp } from '../context/AppContext';
import { pluralize } from '../utils/format';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import ConfirmDialog from '../components/ConfirmDialog';
import CategoryDialog from '../components/CategoryDialog';
import DemoChip from '../components/DemoChip';
import DemoBanner from '../components/DemoBanner';

const ICON_STYLES = [
  { color: '#0B7768', background: '#E5F5F0' },
  { color: '#1D4ED8', background: '#E8F0FF' },
  { color: '#A85A08', background: '#FFF1D6' },
  { color: '#6D28D9', background: '#F0EAFF' },
  { color: '#B42345', background: '#FFE7EE' },
  { color: '#0E7490', background: '#E0F5FA' },
  { color: '#4338CA', background: '#EAE9FF' },
];

export default function CategoriesPage() {
  const { meta } = useApp();
  const { showToast } = useToast();
  const { data, loading, error, reload } = useApi(() => api.listCategories(), []);
  const [dialog, setDialog] = useState({ open: false, category: null });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const items = data?.items || [];

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteCategory(deleteTarget.id);
      showToast('Категория удалена из справочника');
      setDeleteTarget(null);
      reload();
    } catch (requestError) {
      showToast(requestError instanceof ApiError ? requestError.message : 'Не удалось удалить категорию', 'error');
      setDeleteTarget(null);
      reload();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Box>
      <PageHeader
        eyebrow="Каталог"
        title="Категории товаров"
        subtitle="Справочник разделов для группировки товаров и аналитики. Категорию с привязанными товарами удалить нельзя."
        actions={
          <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setDialog({ open: true, category: null })}>
            Добавить категорию
          </Button>
        }
      />
      {meta.demo_data_present && <DemoBanner />}
      {error && !data && <ErrorState error={error} onRetry={reload} />}
      {error && data && <ErrorState compact error={error} onRetry={reload} />}
      {loading && !data && (
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', gap: 2 }}>
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <Skeleton key={item} variant="rounded" height={238} sx={{ borderRadius: '22px' }} />
          ))}
        </Box>
      )}
      {!loading && !error && items.length === 0 && (
        <Card>
          <EmptyState
            icon={<FolderOpenRoundedIcon />}
            title="Справочник категорий пока пуст"
            description="Создайте первую категорию — например, «Электроника и гаджеты», «Бытовая техника» или «Аудиотехника». Затем можно будет добавлять товары."
            action={
              <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setDialog({ open: true, category: null })}>
                Добавить первую категорию
              </Button>
            }
          />
        </Card>
      )}
      {items.length > 0 && (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))',
            gap: 2,
          }}
        >
          {items.map((category, index) => {
            const palette = ICON_STYLES[index % ICON_STYLES.length];
            const blocked = category.products_count > 0;
            return (
              <Card
                key={category.id}
                sx={{
                  p: 2.4,
                  minHeight: 244,
                  display: 'flex',
                  flexDirection: 'column',
                  position: 'relative',
                  transition: 'transform 170ms ease, box-shadow 170ms ease',
                  '&:hover': { transform: 'translateY(-2px)', boxShadow: '0 15px 38px rgba(16,36,58,.075)' },
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}>
                  <Box
                    aria-hidden="true"
                    sx={{ width: 48, height: 48, borderRadius: '15px', display: 'grid', placeItems: 'center', backgroundColor: palette.background, color: palette.color }}
                  >
                    <CategoryRoundedIcon sx={{ fontSize: 25 }} />
                  </Box>
                  <Box sx={{ display: 'flex', gap: 0.2, ml: 'auto' }}>
                    <Tooltip title="Редактировать">
                      <IconButton size="small" aria-label={`Редактировать категорию ${category.name}`} onClick={() => setDialog({ open: true, category })}>
                        <EditOutlinedIcon sx={{ fontSize: 19 }} />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title={blocked ? 'Нельзя удалить: в категории есть товары' : 'Удалить категорию'}>
                      <span>
                        <IconButton
                          size="small"
                          aria-label={`Удалить категорию ${category.name}`}
                          disabled={blocked}
                          onClick={() => setDeleteTarget(category)}
                          sx={{ color: blocked ? undefined : '#B42345' }}
                        >
                          <DeleteOutlineRoundedIcon sx={{ fontSize: 19 }} />
                        </IconButton>
                      </span>
                    </Tooltip>
                  </Box>
                </Box>

                <Box sx={{ mt: 2, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 0.8 }}>
                  <Typography variant="h6" component="h2" sx={{ fontSize: '1.02rem', lineHeight: 1.4 }}>
                    {category.name}
                  </Typography>
                  {category.is_demo && <DemoChip />}
                </Box>
                <Typography color="text.secondary" sx={{ mt: 0.75, mb: 2, fontSize: '0.81rem', lineHeight: 1.6, flexGrow: 1 }}>
                  {category.description || 'Описание для этой категории не заполнено.'}
                </Typography>

                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, pt: 1.6, borderTop: '1px solid #EDF1F5' }}>
                  <Chip
                    size="small"
                    label={`${category.products_count} ${pluralize(category.products_count, ['товар', 'товара', 'товаров'])}`}
                    sx={{
                      backgroundColor: category.products_count ? '#EAF6F3' : '#F0F4F7',
                      color: category.products_count ? '#075A4F' : '#64788A',
                      border: `1px solid ${category.products_count ? '#BFE4DA' : '#E1E9EF'}`,
                    }}
                  />
                  <Button
                    component={RouterLink}
                    to={`/products?category=${category.id}`}
                    size="small"
                    endIcon={<ArrowForwardRoundedIcon />}
                    sx={{ fontSize: '0.77rem', px: 1 }}
                  >
                    Товары
                  </Button>
                </Box>
              </Card>
            );
          })}
        </Box>
      )}

      <CategoryDialog
        open={dialog.open}
        category={dialog.category}
        onClose={() => setDialog({ open: false, category: null })}
        onSaved={reload}
      />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Удалить категорию?"
        description={
          deleteTarget
            ? `Категория «${deleteTarget.name}» будет удалена без возможности восстановления. В ней нет товаров, поэтому удаление безопасно.`
            : ''
        }
        confirmLabel="Удалить категорию"
        loading={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </Box>
  );
}
