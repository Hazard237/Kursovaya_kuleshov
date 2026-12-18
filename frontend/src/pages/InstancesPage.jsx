import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import LinearProgress from '@mui/material/LinearProgress';
import MenuItem from '@mui/material/MenuItem';
import Skeleton from '@mui/material/Skeleton';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import DevicesOtherRoundedIcon from '@mui/icons-material/DevicesOtherRounded';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import FilterAltOffRoundedIcon from '@mui/icons-material/FilterAltOffRounded';
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import { api, ApiError } from '../api/client';
import { useApi } from '../hooks/useApi';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { WARRANTY_ORDER, WARRANTY_STATUS } from '../constants';
import { daysText, formatDate, formatMoney } from '../utils/format';
import PageHeader from '../components/PageHeader';
import DemoBanner from '../components/DemoBanner';
import DemoChip from '../components/DemoChip';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import StatusChip from '../components/StatusChip';
import ConfirmDialog from '../components/ConfirmDialog';
import InstanceDialog from '../components/InstanceDialog';
import InstanceDetailsDrawer from '../components/InstanceDetailsDrawer';
import AppealDialog from '../components/AppealDialog';

const EMPTY_FILTERS = {
  q: '',
  category_id: '',
  seller: '',
  status: '',
  purchased_from: '',
  purchased_to: '',
};

function TableSkeleton() {
  return (
    <Card sx={{ p: 2 }}>
      {[0, 1, 2, 3, 4, 5, 6].map((row) => (
        <Skeleton key={row} variant="rounded" height={52} sx={{ mb: 1, borderRadius: '11px' }} />
      ))}
    </Card>
  );
}

export default function InstancesPage() {
  const { meta } = useApp();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const debouncedSearch = useDebouncedValue(filters.q, 280);
  const [dialog, setDialog] = useState({ open: false, instance: null });
  const [detailId, setDetailId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [appealDialog, setAppealDialog] = useState({ open: false, instanceId: null });

  const { data, loading, error, reload } = useApi(
    () =>
      api.listInstances({
        q: debouncedSearch.trim(),
        category_id: filters.category_id,
        seller: filters.seller,
        status: filters.status,
        purchased_from: filters.purchased_from,
        purchased_to: filters.purchased_to,
        sort: 'purchase_date_desc',
      }),
    [
      debouncedSearch,
      filters.category_id,
      filters.seller,
      filters.status,
      filters.purchased_from,
      filters.purchased_to,
    ],
  );
  const { data: categoriesData } = useApi(() => api.listCategories(), []);
  const categories = categoriesData?.items || [];

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setDialog({ open: true, instance: null });
      const next = new URLSearchParams(searchParams);
      next.delete('new');
      setSearchParams(next, { replace: true });
    }
    const requestedInstance = searchParams.get('instance');
    if (requestedInstance && /^\d+$/.test(requestedInstance)) {
      setDetailId(Number(requestedInstance));
      const next = new URLSearchParams(searchParams);
      next.delete('instance');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const items = data?.items || [];
  const sellers = data?.sellers || [];
  const hasActiveFilters = Object.values(filters).some((value) => value.trim() !== '');

  const updateFilter = (field, value) => {
    setFilters((previous) => ({ ...previous, [field]: value }));
  };
  const resetFilters = () => setFilters(EMPTY_FILTERS);

  const openRegister = () => setDialog({ open: true, instance: null });

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const result = await api.deleteInstance(deleteTarget.id);
      showToast(result.deleted_appeals > 0 ? `Экземпляр и связанные обращения удалены (${result.deleted_appeals})` : 'Экземпляр удалён из учёта');
      setDeleteTarget(null);
      setDetailId(null);
      reload();
    } catch (requestError) {
      showToast(requestError instanceof ApiError ? requestError.message : 'Не удалось удалить экземпляр', 'error');
      setDeleteTarget(null);
      reload();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Box>
      <PageHeader
        eyebrow="Учёт"
        title="Учёт приобретений"
        subtitle="Реестр купленных экземпляров. Дата окончания гарантии и статус пересчитываются автоматически при каждом открытии и запросе данных."
        actions={
          <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={openRegister}>
            Зарегистрировать покупку
          </Button>
        }
      />
      {meta.demo_data_present && <DemoBanner />}

      <Card sx={{ p: { xs: 1.7, sm: 2 }, mb: 2.2 }}>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'repeat(2, minmax(0, 1fr))',
              lg: 'minmax(250px, 1.55fr) minmax(160px, 1fr) minmax(220px, 1.3fr) minmax(155px, 0.9fr)',
            },
            gap: 1.3,
          }}
        >
          <TextField
            placeholder="Название, производитель, модель или серийный номер"
            value={filters.q}
            onChange={(event) => updateFilter('q', event.target.value)}
            sx={{ gridColumn: { sm: '1 / -1', lg: 'auto' } }}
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
          <TextField select label="Категория" value={filters.category_id} onChange={(event) => updateFilter('category_id', event.target.value)}>
            <MenuItem value="">Все категории</MenuItem>
            {categories.map((category) => (
              <MenuItem key={category.id} value={String(category.id)}>{category.name}</MenuItem>
            ))}
          </TextField>
          <TextField select label="Продавец или магазин" value={filters.seller} onChange={(event) => updateFilter('seller', event.target.value)} slotProps={{ select: { MenuProps: { PaperProps: { style: { maxHeight: 330 } } } } }}>
            <MenuItem value="">Все продавцы</MenuItem>
            {sellers.map((seller) => (
              <MenuItem key={seller} value={seller}>{seller}</MenuItem>
            ))}
          </TextField>
          <TextField select label="Статус гарантии" value={filters.status} onChange={(event) => updateFilter('status', event.target.value)}>
            <MenuItem value="">Все статусы</MenuItem>
            {WARRANTY_ORDER.map((status) => (
              <MenuItem key={status} value={status}>{WARRANTY_STATUS[status].label}</MenuItem>
            ))}
          </TextField>
        </Box>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.3, mt: 1.3 }}>
          <TextField
            type="date"
            label="Покупка с"
            value={filters.purchased_from}
            onChange={(event) => updateFilter('purchased_from', event.target.value)}
            sx={{ width: { xs: '100%', sm: 182 } }}
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: filters.purchased_to || meta.today } }}
          />
          <TextField
            type="date"
            label="Покупка по"
            value={filters.purchased_to}
            onChange={(event) => updateFilter('purchased_to', event.target.value)}
            sx={{ width: { xs: '100%', sm: 182 } }}
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: filters.purchased_from || undefined, max: meta.today } }}
          />
          <Box sx={{ ml: { sm: 'auto' }, display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            {hasActiveFilters && (
              <Button variant="text" startIcon={<FilterAltOffRoundedIcon />} onClick={resetFilters} size="small">
                Сбросить фильтры
              </Button>
            )}
            <Typography sx={{ fontSize: '0.74rem', color: 'text.secondary', fontWeight: 600 }}>
              {data ? `Найдено записей: ${data.total}` : 'Загрузка…'}
            </Typography>
          </Box>
        </Box>
      </Card>

      {loading && data && <LinearProgress sx={{ mb: 1.5, height: 3 }} />}
      {error && !data && <ErrorState error={error} onRetry={reload} />}
      {error && data && <ErrorState compact error={error} onRetry={reload} />}
      {loading && !data && <TableSkeleton />}
      {!loading && !error && data && items.length === 0 && (
        <Card>
          <EmptyState
            icon={hasActiveFilters ? <SearchOffRoundedIcon /> : <ShoppingBagOutlinedIcon />}
            title={hasActiveFilters ? 'По выбранным условиям ничего не найдено' : 'Покупки ещё не зарегистрированы'}
            description={
              hasActiveFilters
                ? 'Попробуйте изменить поисковый запрос, категорию, продавца, статус или период покупки.'
                : 'Зарегистрируйте первый экземпляр товара: укажите дату покупки, срок гарантии и продавца. Дата окончания и статус рассчитаются автоматически.'
            }
            action={
              hasActiveFilters ? (
                <Button variant="outlined" startIcon={<FilterAltOffRoundedIcon />} onClick={resetFilters}>
                  Сбросить все фильтры
                </Button>
              ) : (
                <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={openRegister}>
                  Зарегистрировать первую покупку
                </Button>
              )
            }
          />
        </Card>
      )}
      {data && items.length > 0 && (
        <Card sx={{ overflow: 'hidden' }}>
          <TableContainer className="nice-scrollbar" sx={{ overflowX: 'auto' }}>
            <Table sx={{ minWidth: 1190 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Товар</TableCell>
                  <TableCell>Серийный номер</TableCell>
                  <TableCell>Покупка</TableCell>
                  <TableCell>Гарантия до</TableCell>
                  <TableCell>Статус и остаток</TableCell>
                  <TableCell>Продавец</TableCell>
                  <TableCell>Стоимость</TableCell>
                  <TableCell align="right">Действия</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {items.map((item) => {
                  const style = WARRANTY_STATUS[item.status] || {};
                  return (
                    <TableRow
                      key={item.id}
                      hover
                      tabIndex={0}
                      onClick={() => setDetailId(item.id)}
                      onKeyDown={(event) => {
                        if (event.target !== event.currentTarget) return;
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          setDetailId(item.id);
                        }
                      }}
                      sx={{
                        cursor: 'pointer',
                        '& td:first-of-type': { borderLeft: `3px solid ${style.solid}` },
                        '&:focus-visible': { outline: '2px solid #42B8A5', outlineOffset: -2 },
                      }}
                    >
                      <TableCell sx={{ minWidth: 280 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.3 }}>
                          <Box sx={{ width: 38, height: 38, borderRadius: '11px', display: 'grid', placeItems: 'center', bgcolor: style.background, color: style.color, flexShrink: 0 }}>
                            <DevicesOtherRoundedIcon sx={{ fontSize: 20 }} />
                          </Box>
                          <Box sx={{ minWidth: 0 }}>
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.7 }}>
                              <Typography sx={{ fontSize: '0.82rem', fontWeight: 750, lineHeight: 1.4 }}>{item.product_name}</Typography>
                              {item.is_demo && <DemoChip />}
                            </Box>
                            <Typography color="text.secondary" sx={{ fontSize: '0.69rem', mt: 0.15 }}>
                              {item.manufacturer} · {item.model}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Typography className="mono" sx={{ fontSize: '0.75rem', fontWeight: item.serial_number ? 650 : 500, color: item.serial_number ? 'text.primary' : 'text.secondary', whiteSpace: 'nowrap' }}>
                          {item.serial_number || 'Не указан'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography className="mono" sx={{ fontSize: '0.78rem', fontWeight: 650, whiteSpace: 'nowrap' }}>{formatDate(item.purchase_date)}</Typography>
                      </TableCell>
                      <TableCell>
                        <Typography className="mono" sx={{ fontSize: '0.78rem', fontWeight: 750, whiteSpace: 'nowrap' }}>{formatDate(item.warranty_end_date)}</Typography>
                        <Typography sx={{ fontSize: '0.67rem', color: 'text.secondary', mt: 0.15 }}>{item.warranty_months} мес.</Typography>
                      </TableCell>
                      <TableCell>
                        <StatusChip status={item.status} />
                        <Typography sx={{ fontSize: '0.68rem', fontWeight: 700, color: style.color, mt: 0.45, whiteSpace: 'nowrap' }}>{daysText(item.days_remaining)}</Typography>
                      </TableCell>
                      <TableCell sx={{ maxWidth: 190 }}>
                        <Typography sx={{ fontSize: '0.77rem', lineHeight: 1.45 }}>{item.seller}</Typography>
                      </TableCell>
                      <TableCell>
                        <Typography className="mono" sx={{ fontSize: '0.78rem', fontWeight: 700, whiteSpace: 'nowrap', color: item.price_cents === null ? 'text.secondary' : 'text.primary' }}>
                          {item.price_cents === null ? 'Не указана' : formatMoney(item.price_cents)}
                        </Typography>
                      </TableCell>
                      <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                        <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.1 }}>
                          <Tooltip title="Открыть карточку">
                            <IconButton size="small" aria-label={`Открыть экземпляр ${item.id}`} onClick={(event) => { event.stopPropagation(); setDetailId(item.id); }}>
                              <VisibilityOutlinedIcon sx={{ fontSize: 19 }} />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Редактировать">
                            <IconButton size="small" aria-label={`Редактировать экземпляр ${item.id}`} onClick={(event) => { event.stopPropagation(); setDialog({ open: true, instance: item }); }}>
                              <EditOutlinedIcon sx={{ fontSize: 19 }} />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Удалить с подтверждением">
                            <IconButton size="small" aria-label={`Удалить экземпляр ${item.id}`} onClick={(event) => { event.stopPropagation(); setDeleteTarget(item); }} sx={{ color: '#B42345' }}>
                              <DeleteOutlineRoundedIcon sx={{ fontSize: 19 }} />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
          <Box sx={{ px: 2.2, py: 1.25, borderTop: '1px solid #EDF1F5', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 1 }}>
            <Typography sx={{ fontSize: '0.72rem', color: 'text.secondary' }}>
              Показано экземпляров: {items.length}
            </Typography>
            <Typography sx={{ fontSize: '0.72rem', color: 'text.secondary' }}>
              Стоимость хранится в рублях с точностью до копейки · «Не указана» не равно нулю
            </Typography>
          </Box>
        </Card>
      )}

      <InstanceDialog
        open={dialog.open}
        instance={dialog.instance}
        todayISO={meta.today}
        onClose={() => setDialog({ open: false, instance: null })}
        onSaved={(saved) => {
          reload();
          setDetailId(saved.id);
        }}
      />
      <InstanceDetailsDrawer
        instanceId={detailId}
        open={Boolean(detailId)}
        onClose={() => setDetailId(null)}
        onEdit={(item) => {
          setDetailId(null);
          setDialog({ open: true, instance: item });
        }}
        onDelete={(item) => {
          setDetailId(null);
          setDeleteTarget(item);
        }}
        onCreateAppeal={(item) => {
          setDetailId(null);
          setAppealDialog({ open: true, instanceId: item.id });
        }}
      />
      <AppealDialog
        open={appealDialog.open}
        initialInstanceId={appealDialog.instanceId}
        todayISO={meta.today}
        onClose={() => setAppealDialog({ open: false, instanceId: null })}
        onSaved={(saved) => {
          reload();
          setDetailId(saved.instance_id);
        }}
      />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Удалить экземпляр из учёта?"
        description={
          deleteTarget
            ? `Экземпляр «${deleteTarget.product_name}»${deleteTarget.serial_number ? ` (серийный номер ${deleteTarget.serial_number})` : ''} будет удалён без возможности восстановления.${deleteTarget.appeals_count > 0 ? ` Вместе с ним будут удалены его гарантийные обращения: ${deleteTarget.appeals_count}.` : ''}`
            : ''
        }
        confirmLabel="Удалить экземпляр"
        loading={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </Box>
  );
}
