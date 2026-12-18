import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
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
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import DevicesOtherRoundedIcon from '@mui/icons-material/DevicesOtherRounded';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import EventBusyRoundedIcon from '@mui/icons-material/EventBusyRounded';
import FilterAltOffRoundedIcon from '@mui/icons-material/FilterAltOffRounded';
import HourglassBottomRoundedIcon from '@mui/icons-material/HourglassBottomRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import VerifiedUserRoundedIcon from '@mui/icons-material/VerifiedUserRounded';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import { api, ApiError } from '../api/client';
import { useApi } from '../hooks/useApi';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { WARRANTY_DESCRIPTIONS, WARRANTY_ORDER, WARRANTY_STATUS } from '../constants';
import { daysText, formatDate, pluralize, shortDaysText } from '../utils/format';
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

const TAB_META = {
  active: { title: 'Действующие', description: 'Более 30 дней до окончания', icon: VerifiedUserRoundedIcon },
  expiring: { title: 'Истекают', description: 'Осталось от 0 до 30 дней', icon: HourglassBottomRoundedIcon },
  expired: { title: 'Истекли', description: 'Срок гарантии завершён', icon: EventBusyRoundedIcon },
};

const EMPTY_FILTERS = { q: '', category_id: '', seller: '' };

function TableSkeleton() {
  return (
    <Card sx={{ p: 2 }}>
      {[0, 1, 2, 3, 4, 5].map((row) => (
        <Skeleton key={row} variant="rounded" height={56} sx={{ mb: 1, borderRadius: '11px' }} />
      ))}
    </Card>
  );
}

export default function WarrantyControlPage() {
  const { meta } = useApp();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [sort, setSort] = useState('warranty_end_asc');
  const debouncedSearch = useDebouncedValue(filters.q, 280);
  const [detailId, setDetailId] = useState(null);
  const [dialog, setDialog] = useState({ open: false, instance: null });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [appealDialog, setAppealDialog] = useState({ open: false, instanceId: null });

  const requestedStatus = searchParams.get('status');
  const activeStatus = WARRANTY_ORDER.includes(requestedStatus) ? requestedStatus : 'active';

  const setStatus = (status) => {
    if (!WARRANTY_ORDER.includes(status)) return;
    const next = new URLSearchParams(searchParams);
    next.set('status', status);
    next.delete('instance');
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    const requestedInstance = searchParams.get('instance');
    if (requestedInstance && /^\d+$/.test(requestedInstance)) {
      setDetailId(Number(requestedInstance));
      const next = new URLSearchParams(searchParams);
      next.delete('instance');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const { data, loading, error, reload } = useApi(
    () =>
      api.listInstances({
        q: debouncedSearch.trim(),
        category_id: filters.category_id,
        seller: filters.seller,
        status: activeStatus,
        sort,
      }),
    [debouncedSearch, filters.category_id, filters.seller, activeStatus, sort],
  );
  const { data: categoriesData } = useApi(() => api.listCategories(), []);
  const categories = categoriesData?.items || [];

  const items = data?.items || [];
  const sellers = data?.sellers || [];
  const counts = data?.status_counts || { active: 0, expiring: 0, expired: 0 };
  const allCounts = counts.active + counts.expiring + counts.expired;
  const hasActiveFilters = Object.values(filters).some((value) => value.trim() !== '');
  const tab = TAB_META[activeStatus];
  const EmptyIcon = tab.icon;

  const updateFilter = (field, value) => setFilters((previous) => ({ ...previous, [field]: value }));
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

  const emptyContent = hasActiveFilters
    ? {
        title: 'По выбранным условиям ничего не найдено',
        description: 'Попробуйте изменить поисковый запрос, категорию или продавца.',
        action: (
          <Button variant="outlined" startIcon={<FilterAltOffRoundedIcon />} onClick={resetFilters}>
            Сбросить фильтры
          </Button>
        ),
      }
    : {
        active: {
          title: 'Действующих гарантий нет',
          description: allCounts
            ? 'У зарегистрированных экземпляров нет гарантий со сроком более 30 дней. Проверьте истекающие или истёкшие гарантии.'
            : 'В учёте пока нет экземпляров. Зарегистрируйте покупку — статус гарантии рассчитается автоматически.',
          action: allCounts ? (
            <Button variant="outlined" onClick={() => setStatus('expiring')}>Показать истекающие</Button>
          ) : (
            <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={openRegister}>Зарегистрировать покупку</Button>
          ),
        },
        expiring: {
          title: 'Срочных окончаний нет',
          description: 'Ни одна гарантия не заканчивается в ближайшие 30 календарных дней. Этот список автоматически пополнится, когда срок подойдёт к концу.',
          action: allCounts ? <Button variant="outlined" onClick={() => setStatus('active')}>Показать действующие</Button> : (
            <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={openRegister}>Зарегистрировать покупку</Button>
          ),
        },
        expired: {
          title: 'Истёкших гарантий нет',
          description: allCounts
            ? 'Среди зарегистрированных экземпляров нет товаров с завершённым гарантийным сроком.'
            : 'В учёте пока нет экземпляров. Зарегистрируйте покупку — здесь появятся товары с завершённой гарантией.',
          action: allCounts ? <Button variant="outlined" onClick={() => setStatus('active')}>Показать действующие</Button> : (
            <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={openRegister}>Зарегистрировать покупку</Button>
          ),
        },
      }[activeStatus];

  return (
    <Box>
      <PageHeader
        eyebrow="Учёт · Автоматический контроль"
        title="Контроль гарантий"
        subtitle="Статусы рассчитываются по текущей календарной дате: действующая — более 30 дней, истекает — от 0 до 30 дней включительно, истекла — после даты окончания."
        actions={
          <>
            <Button variant="outlined" startIcon={<RefreshRoundedIcon />} onClick={reload} disabled={loading}>
              Обновить
            </Button>
            <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={openRegister}>
              Добавить покупку
            </Button>
          </>
        }
      />
      {meta.demo_data_present && <DemoBanner />}

      <ToggleButtonGroup
        exclusive
        value={activeStatus}
        onChange={(event, value) => value && setStatus(value)}
        aria-label="Фильтр по статусу гарантии"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' },
          gap: 1.4,
          mb: 2.2,
          width: '100%',
          '& .MuiToggleButtonGroup-grouped': {
            m: 0,
            borderRadius: '17px !important',
            border: '1px solid #DDE7EE !important',
            justifyContent: 'flex-start',
            textAlign: 'left',
            p: { xs: 1.5, sm: 1.8 },
            backgroundColor: '#FFFFFF',
            gap: 1.35,
            color: 'text.primary',
            '&:hover': { backgroundColor: '#F8FBFC', borderColor: '#C9D8E3 !important' },
          },
        }}
      >
        {WARRANTY_ORDER.map((status) => {
          const style = WARRANTY_STATUS[status];
          const metaTab = TAB_META[status];
          const Icon = metaTab.icon;
          return (
            <ToggleButton
              key={status}
              value={status}
              aria-label={`${metaTab.title}: ${counts[status] || 0}`}
              sx={{
                '&.Mui-selected': {
                  backgroundColor: `${style.soft} !important`,
                  borderColor: `${style.border} !important`,
                  boxShadow: `0 10px 26px ${style.solid}1A`,
                  '&:hover': { backgroundColor: `${style.soft} !important` },
                },
              }}
            >
              <Box sx={{ width: 40, height: 40, borderRadius: '12px', display: 'grid', placeItems: 'center', backgroundColor: style.background, color: style.color, flexShrink: 0 }}>
                <Icon sx={{ fontSize: 21 }} />
              </Box>
              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                <Typography sx={{ fontSize: '0.88rem', fontWeight: 800, lineHeight: 1.3 }}>{metaTab.title}</Typography>
                <Typography sx={{ fontSize: '0.7rem', color: 'text.secondary', fontWeight: 600, mt: 0.2 }}>{metaTab.description}</Typography>
              </Box>
              <Typography className="mono" sx={{ fontSize: '1.45rem', fontWeight: 800, color: style.color, lineHeight: 1 }}>
                {counts[status] ?? 0}
              </Typography>
            </ToggleButton>
          );
        })}
      </ToggleButtonGroup>

      <Card sx={{ p: { xs: 1.7, sm: 1.9 }, mb: 2.2 }}>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'repeat(2, minmax(0, 1fr))',
              lg: 'minmax(250px, 1.45fr) minmax(170px, 1fr) minmax(220px, 1.25fr) minmax(220px, 1.1fr)',
            },
            gap: 1.3,
          }}
        >
          <TextField
            placeholder="Поиск по товарам и серийному номеру"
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
          <TextField select label="Сортировка по окончанию" value={sort} onChange={(event) => setSort(event.target.value)}>
            <MenuItem value="warranty_end_asc">Сначала ближайшие</MenuItem>
            <MenuItem value="warranty_end_desc">Сначала поздние</MenuItem>
          </TextField>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1, mt: 1.2 }}>
          <Typography sx={{ fontSize: '0.73rem', color: 'text.secondary', display: 'flex', alignItems: 'center', gap: 0.7 }}>
            <Box component="span" sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#42B8A5', display: 'inline-block' }} />
            Данные актуальны на {data?.as_of ? formatDate(data.as_of, { long: true }) : formatDate(meta.today, { long: true })}
          </Typography>
          {hasActiveFilters && (
            <Button variant="text" size="small" startIcon={<FilterAltOffRoundedIcon />} onClick={resetFilters}>
              Сбросить фильтры
            </Button>
          )}
        </Box>
      </Card>

      {loading && data && <LinearProgress sx={{ mb: 1.5, height: 3 }} />}
      {error && !data && <ErrorState error={error} onRetry={reload} />}
      {error && data && <ErrorState compact error={error} onRetry={reload} />}
      {loading && !data && <TableSkeleton />}
      {data && items.length === 0 && !error && (
        <Card>
          <EmptyState
            icon={hasActiveFilters ? <SearchOffRoundedIcon /> : <EmptyIcon />}
            title={emptyContent.title}
            description={emptyContent.description}
            action={emptyContent.action}
          />
        </Card>
      )}
      {data && items.length > 0 && (
        <Card sx={{ overflow: 'hidden' }}>
          <Box sx={{ px: { xs: 2.2, sm: 2.8 }, pt: { xs: 2.3, sm: 2.6 }, pb: 2, display: 'flex', alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between', flexDirection: { xs: 'column', sm: 'row' }, gap: 1 }}>
            <Box>
              <Typography variant="h6" component="h2" sx={{ display: 'flex', alignItems: 'center', gap: 0.9, flexWrap: 'wrap' }}>
                {tab.title} гарантии
                <Chip size="small" label={`${data.total} ${pluralize(data.total, ['экземпляр', 'экземпляра', 'экземпляров'])}`} sx={{ backgroundColor: WARRANTY_STATUS[activeStatus].background, color: WARRANTY_STATUS[activeStatus].color, border: `1px solid ${WARRANTY_STATUS[activeStatus].border}` }} />
              </Typography>
              <Typography color="text.secondary" sx={{ fontSize: '0.77rem', mt: 0.4 }}>
                {WARRANTY_DESCRIPTIONS[activeStatus]} · сортировка по дате окончания гарантии
              </Typography>
            </Box>
          </Box>
          <TableContainer className="nice-scrollbar" sx={{ overflowX: 'auto' }}>
            <Table sx={{ minWidth: 1090 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Товар</TableCell>
                  <TableCell>Серийный номер</TableCell>
                  <TableCell>Покупка</TableCell>
                  <TableCell>Гарантия до</TableCell>
                  <TableCell>Осталось</TableCell>
                  <TableCell>Статус</TableCell>
                  <TableCell>Продавец</TableCell>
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
                        '& td:first-of-type': { borderLeft: `4px solid ${style.solid}` },
                        backgroundColor: item.status === 'expiring' ? 'rgba(255,243,219,0.28)' : item.status === 'expired' ? 'rgba(255,231,238,0.17)' : undefined,
                        '&.MuiTableRow-hover:hover': { backgroundColor: style.soft },
                        '&:focus-visible': { outline: '2px solid #42B8A5', outlineOffset: -2 },
                      }}
                    >
                      <TableCell sx={{ minWidth: 280 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.3 }}>
                          <Box sx={{ width: 39, height: 39, borderRadius: '12px', display: 'grid', placeItems: 'center', backgroundColor: style.background, color: style.color, flexShrink: 0 }}>
                            <DevicesOtherRoundedIcon sx={{ fontSize: 21 }} />
                          </Box>
                          <Box sx={{ minWidth: 0 }}>
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.7 }}>
                              <Typography sx={{ fontSize: '0.84rem', fontWeight: 750, lineHeight: 1.4 }}>{item.product_name}</Typography>
                              {item.is_demo && <DemoChip />}
                            </Box>
                            <Typography color="text.secondary" sx={{ fontSize: '0.7rem', mt: 0.15 }}>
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
                      <TableCell><Typography className="mono" sx={{ fontSize: '0.78rem', fontWeight: 650, whiteSpace: 'nowrap' }}>{formatDate(item.purchase_date)}</Typography></TableCell>
                      <TableCell><Typography className="mono" sx={{ fontSize: '0.79rem', fontWeight: 800, whiteSpace: 'nowrap' }}>{formatDate(item.warranty_end_date)}</Typography></TableCell>
                      <TableCell>
                        <Typography className="mono" sx={{ fontSize: '0.78rem', fontWeight: 750, color: style.color, whiteSpace: 'nowrap' }}>
                          {item.status === 'expired' ? shortDaysText(item.days_remaining) : daysText(item.days_remaining)}
                        </Typography>
                      </TableCell>
                      <TableCell><StatusChip status={item.status} /></TableCell>
                      <TableCell sx={{ maxWidth: 185 }}><Typography sx={{ fontSize: '0.77rem', lineHeight: 1.45 }}>{item.seller}</Typography></TableCell>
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
