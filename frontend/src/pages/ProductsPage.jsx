import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import MenuItem from '@mui/material/MenuItem';
import Skeleton from '@mui/material/Skeleton';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import ArchiveOutlinedIcon from '@mui/icons-material/ArchiveOutlined';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CategoryRoundedIcon from '@mui/icons-material/CategoryRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import DevicesOtherRoundedIcon from '@mui/icons-material/DevicesOtherRounded';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import RestoreRoundedIcon from '@mui/icons-material/RestoreRounded';
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import { api, ApiError } from '../api/client';
import { useApi } from '../hooks/useApi';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { WARRANTY_ORDER, WARRANTY_STATUS } from '../constants';
import { pluralize } from '../utils/format';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import ConfirmDialog from '../components/ConfirmDialog';
import ProductDialog from '../components/ProductDialog';
import DemoChip from '../components/DemoChip';
import DemoBanner from '../components/DemoBanner';

function ProductSkeleton() {
  return (
    <Card sx={{ p: 2 }}>
      <Skeleton variant="rounded" height={42} sx={{ mb: 1.8 }} />
      {[0, 1, 2, 3, 4, 5].map((row) => (
        <Skeleton key={row} variant="rounded" height={58} sx={{ mb: 1, borderRadius: '12px' }} />
      ))}
    </Card>
  );
}

export default function ProductsPage() {
  const { meta } = useApp();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState('active');
  const [dialog, setDialog] = useState({ open: false, product: null });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const { data, loading, error, reload } = useApi(() => api.listProducts(), []);
  const { data: categoriesData } = useApi(() => api.listCategories(), []);
  const categories = categoriesData?.items || [];
  const categoryFilter = searchParams.get('category') || '';
  const validCategoryFilter = categories.some((category) => String(category.id) === categoryFilter) ? categoryFilter : '';

  const allProducts = data?.items || [];
  const activeCount = allProducts.filter((product) => !product.is_archived).length;
  const archivedCount = allProducts.length - activeCount;

  const products = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase('ru-RU');
    return allProducts.filter((product) => {
      const matchesTab = tab === 'archived' ? product.is_archived : !product.is_archived;
      const matchesCategory = !validCategoryFilter || String(product.category_id) === validCategoryFilter;
      const haystack = `${product.name} ${product.manufacturer} ${product.model} ${product.category_name}`.toLocaleLowerCase('ru-RU');
      return matchesTab && matchesCategory && (!needle || haystack.includes(needle));
    });
  }, [allProducts, tab, validCategoryFilter, search]);

  const setCategoryFilter = (value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set('category', value);
    else next.delete('category');
    setSearchParams(next, { replace: true });
  };

  const resetFilters = () => {
    setSearch('');
    const next = new URLSearchParams(searchParams);
    next.delete('category');
    setSearchParams(next, { replace: true });
  };

  const handleArchiveToggle = async (event, product) => {
    event.stopPropagation();
    setBusyId(product.id);
    try {
      if (product.is_archived) {
        await api.restoreProduct(product.id);
        showToast('Товар восстановлен из архива');
      } else {
        await api.archiveProduct(product.id);
        showToast('Товар перемещён в архив. Его экземпляры и гарантии сохранены.');
      }
      reload();
    } catch (requestError) {
      showToast(requestError instanceof ApiError ? requestError.message : 'Не удалось изменить статус товара', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteProduct(deleteTarget.id);
      showToast('Товар удалён из каталога');
      setDeleteTarget(null);
      reload();
    } catch (requestError) {
      showToast(requestError instanceof ApiError ? requestError.message : 'Не удалось удалить товар', 'error');
      setDeleteTarget(null);
      reload();
    } finally {
      setDeleting(false);
    }
  };

  const openProduct = (product) => navigate(`/products/${product.id}`);
  const hasLocalFilters = Boolean(search.trim() || validCategoryFilter);

  return (
    <Box>
      <PageHeader
        eyebrow="Каталог"
        title="Товары"
        subtitle="Модели и производители, которые вы учитываете. Экземпляры одной модели хранятся отдельно и имеют собственные гарантийные сроки."
        actions={
          <Button
            variant="contained"
            startIcon={<AddRoundedIcon />}
            onClick={() => setDialog({ open: true, product: null })}
          >
            Добавить товар
          </Button>
        }
      />
      {meta.demo_data_present && <DemoBanner />}

      <Card sx={{ p: { xs: 1.6, sm: 1.9 }, mb: 2.2 }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.3 }}>
          <TextField
            placeholder="Поиск по названию, производителю или модели"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            sx={{ flex: '1 1 290px', minWidth: { xs: '100%', sm: 260 } }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRoundedIcon sx={{ fontSize: 20, color: '#7E91A3' }} />
                  </InputAdornment>
                ),
              },
            }}
          />
          <TextField
            select
            label="Категория"
            value={validCategoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            sx={{ flex: '0 1 230px', minWidth: { xs: '100%', sm: 200 } }}
          >
            <MenuItem value="">Все категории</MenuItem>
            {categories.map((category) => (
              <MenuItem key={category.id} value={String(category.id)}>
                {category.name}
              </MenuItem>
            ))}
          </TextField>
          <ToggleButtonGroup
            exclusive
            size="small"
            value={tab}
            onChange={(event, value) => value && setTab(value)}
            aria-label="Активные товары или архив"
            sx={{ ml: { lg: 'auto' } }}
          >
            <ToggleButton value="active" sx={{ whiteSpace: 'nowrap' }}>
              Активные · {activeCount}
            </ToggleButton>
            <ToggleButton value="archived" sx={{ whiteSpace: 'nowrap' }}>
              Архив · {archivedCount}
            </ToggleButton>
          </ToggleButtonGroup>
        </Box>
      </Card>

      {error && !data && <ErrorState error={error} onRetry={reload} />}
      {error && data && <ErrorState compact error={error} onRetry={reload} />}
      {loading && !data && <ProductSkeleton />}
      {!loading && !error && allProducts.length === 0 && (
        <Card>
          <EmptyState
            icon={<Inventory2OutlinedIcon />}
            title="Каталог товаров пока пуст"
            description={
              categories.length
                ? 'Добавьте первую модель товара. После этого можно будет зарегистрировать купленные экземпляры и рассчитать гарантию.'
                : 'Сначала создайте хотя бы одну категорию в справочнике — товар обязательно относится к категории.'
            }
            action={
              categories.length ? (
                <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setDialog({ open: true, product: null })}>
                  Добавить первый товар
                </Button>
              ) : (
                <Button variant="contained" startIcon={<CategoryRoundedIcon />} onClick={() => navigate('/categories')}>
                  Перейти к категориям
                </Button>
              )
            }
          />
        </Card>
      )}
      {data && allProducts.length > 0 && products.length === 0 && (
        <Card>
          <EmptyState
            icon={<SearchOffRoundedIcon />}
            title={hasLocalFilters ? 'Товары не найдены' : tab === 'archived' ? 'Архив пока пуст' : 'Нет активных товаров'}
            description={
              hasLocalFilters
                ? 'Попробуйте изменить поисковый запрос или выбрать другую категорию.'
                : tab === 'archived'
                  ? 'Архивированные товары появятся здесь. Экземпляры и их гарантии при архивировании не удаляются.'
                  : 'Все товары находятся в архиве. Восстановите нужный товар или добавьте новый.'
            }
            action={
              hasLocalFilters ? (
                <Button variant="outlined" onClick={resetFilters}>
                  Сбросить поиск и фильтр
                </Button>
              ) : tab === 'archived' ? (
                <Button variant="outlined" onClick={() => setTab('active')}>
                  К активным товарам
                </Button>
              ) : (
                <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setDialog({ open: true, product: null })}>
                  Добавить товар
                </Button>
              )
            }
          />
        </Card>
      )}
      {products.length > 0 && (
        <Card sx={{ overflow: 'hidden' }}>
          <TableContainer className="nice-scrollbar" sx={{ overflowX: 'auto' }}>
            <Table sx={{ minWidth: 880 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Товар</TableCell>
                  <TableCell>Категория</TableCell>
                  <TableCell>Экземпляры</TableCell>
                  <TableCell>Статус в каталоге</TableCell>
                  <TableCell align="right">Действия</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {products.map((product) => (
                  <TableRow
                    key={product.id}
                    hover
                    tabIndex={0}
                    onClick={() => openProduct(product)}
                    onKeyDown={(event) => {
                      if (event.target !== event.currentTarget) return;
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        openProduct(product);
                      }
                    }}
                    sx={{ cursor: 'pointer', '&:focus-visible': { outline: '2px solid #42B8A5', outlineOffset: -2 } }}
                  >
                    <TableCell sx={{ minWidth: 290 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.35 }}>
                        <Box
                          sx={{
                            width: 40,
                            height: 40,
                            borderRadius: '12px',
                            display: 'grid',
                            placeItems: 'center',
                            bgcolor: product.is_archived ? '#F0F3F6' : '#EEF0FF',
                            color: product.is_archived ? '#7B8C9C' : '#4F46E5',
                            flexShrink: 0,
                          }}
                        >
                          <DevicesOtherRoundedIcon sx={{ fontSize: 21 }} />
                        </Box>
                        <Box sx={{ minWidth: 0 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 0.75 }}>
                            <Typography sx={{ fontSize: '0.84rem', fontWeight: 750, lineHeight: 1.45 }}>{product.name}</Typography>
                            {product.is_demo && <DemoChip />}
                          </Box>
                          <Typography color="text.secondary" sx={{ fontSize: '0.71rem', mt: 0.2 }}>
                            {product.manufacturer} · модель {product.model}
                          </Typography>
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        icon={<CategoryRoundedIcon sx={{ fontSize: '14px !important' }} />}
                        label={product.category_name}
                        sx={{
                          bgcolor: '#F0F4F7',
                          color: '#3D566C',
                          border: '1px solid #E1E9F0',
                          fontWeight: 650,
                          '& .MuiChip-icon': { color: '#6A8296', ml: '7px', mr: '-2px' },
                          '& .MuiChip-label': { pl: '5px' },
                        }}
                      />
                    </TableCell>
                    <TableCell sx={{ minWidth: 145 }}>
                      <Typography className="mono" sx={{ fontSize: '0.83rem', fontWeight: 800 }}>
                        {product.instances_count} {pluralize(product.instances_count, ['экземпляр', 'экземпляра', 'экземпляров'])}
                      </Typography>
                      {product.instances_count > 0 && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.05, mt: 0.45 }}>
                          {WARRANTY_ORDER.filter((key) => product.status_counts[key] > 0).map((key) => (
                            <Tooltip key={key} title={WARRANTY_STATUS[key].label}>
                              <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.35, fontSize: '0.69rem', fontWeight: 750, color: WARRANTY_STATUS[key].color }}>
                                <Box component="span" sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: WARRANTY_STATUS[key].solid }} />
                                {product.status_counts[key]}
                              </Box>
                            </Tooltip>
                          ))}
                        </Box>
                      )}
                    </TableCell>
                    <TableCell>
                      {product.is_archived ? (
                        <Chip size="small" icon={<ArchiveOutlinedIcon sx={{ fontSize: '14px !important' }} />} label="В архиве" sx={{ bgcolor: '#FFF1D6', color: '#8A4B08', border: '1px solid #F5D699', '& .MuiChip-icon': { color: '#A85A08', ml: '7px', mr: '-2px' } }} />
                      ) : (
                        <Chip size="small" label="Активен" sx={{ bgcolor: '#E5F5F0', color: '#0B7768', border: '1px solid #B9E7DA' }} />
                      )}
                    </TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.15 }}>
                        <Tooltip title="Открыть товар и его экземпляры">
                          <IconButton
                            size="small"
                            aria-label={`Открыть товар ${product.name}`}
                            onClick={(event) => {
                              event.stopPropagation();
                              openProduct(product);
                            }}
                          >
                            <ArrowForwardRoundedIcon sx={{ fontSize: 19 }} />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Редактировать">
                          <IconButton
                            size="small"
                            aria-label={`Редактировать товар ${product.name}`}
                            onClick={(event) => {
                              event.stopPropagation();
                              setDialog({ open: true, product });
                            }}
                          >
                            <EditOutlinedIcon sx={{ fontSize: 19 }} />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title={product.is_archived ? 'Восстановить из архива' : 'Архивировать (экземпляры сохранятся)'}>
                          <span>
                            <IconButton
                              size="small"
                              aria-label={product.is_archived ? `Восстановить товар ${product.name}` : `Архивировать товар ${product.name}`}
                              disabled={busyId === product.id}
                              onClick={(event) => handleArchiveToggle(event, product)}
                            >
                              {product.is_archived ? <RestoreRoundedIcon sx={{ fontSize: 19 }} /> : <ArchiveOutlinedIcon sx={{ fontSize: 19 }} />}
                            </IconButton>
                          </span>
                        </Tooltip>
                        <Tooltip title={product.instances_count > 0 ? 'Удалить нельзя: есть зарегистрированные экземпляры. Используйте архивацию.' : 'Удалить товар'}>
                          <span>
                            <IconButton
                              size="small"
                              aria-label={`Удалить товар ${product.name}`}
                              disabled={product.instances_count > 0}
                              onClick={(event) => {
                                event.stopPropagation();
                                setDeleteTarget(product);
                              }}
                              sx={{ color: product.instances_count > 0 ? undefined : '#B42345' }}
                            >
                              <DeleteOutlineRoundedIcon sx={{ fontSize: 19 }} />
                            </IconButton>
                          </span>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <Box sx={{ px: 2.2, py: 1.3, borderTop: '1px solid #EDF1F5', display: 'flex', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
            <Typography sx={{ fontSize: '0.72rem', color: 'text.secondary' }}>
              Показано товаров: {products.length} из {allProducts.length}
            </Typography>
            <Typography sx={{ fontSize: '0.72rem', color: 'text.secondary' }}>
              Нажмите на строку, чтобы открыть все экземпляры выбранной модели
            </Typography>
          </Box>
        </Card>
      )}

      <ProductDialog
        open={dialog.open}
        product={dialog.product}
        categories={categories}
        onClose={() => setDialog({ open: false, product: null })}
        onNeedCategory={() => {
          setDialog({ open: false, product: null });
          navigate('/categories');
        }}
        onSaved={(saved, ...rest) => {
          if (!dialog.product) setTab('active');
          reload();
        }}
      />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Удалить товар из каталога?"
        description={
          deleteTarget
            ? `Товар «${deleteTarget.name}» (${deleteTarget.manufacturer} · ${deleteTarget.model}) будет удалён без возможности восстановления. У него нет зарегистрированных экземпляров.`
            : ''
        }
        confirmLabel="Удалить товар"
        loading={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </Box>
  );
}
