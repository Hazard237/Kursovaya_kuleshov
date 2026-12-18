import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import LinearProgress from '@mui/material/LinearProgress';
import Skeleton from '@mui/material/Skeleton';
import Tab from '@mui/material/Tab';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import SupportAgentRoundedIcon from '@mui/icons-material/SupportAgentRounded';
import { api } from '../api/client';
import { useApi } from '../hooks/useApi';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useApp } from '../context/AppContext';
import { APPEAL_ORDER, APPEAL_STATUS } from '../constants';
import { formatDate, pluralize, truncateText } from '../utils/format';
import PageHeader from '../components/PageHeader';
import DemoBanner from '../components/DemoBanner';
import DemoChip from '../components/DemoChip';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import StatusChip from '../components/StatusChip';
import AppealDialog from '../components/AppealDialog';
import AppealDetailsDrawer from '../components/AppealDetailsDrawer';

function TableSkeleton() {
  return (
    <Card sx={{ overflow: 'hidden' }}>
      <Box sx={{ p: 2 }}>
        {[0, 1, 2, 3, 4].map((row) => (
          <Skeleton key={row} variant="rounded" height={68} sx={{ mb: 1, borderRadius: '12px' }} />
        ))}
      </Box>
    </Card>
  );
}

export default function AppealsPage() {
  const { meta } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 280);
  const [dialog, setDialog] = useState({ open: false, instanceId: null });
  const [detailId, setDetailId] = useState(null);

  const requestedStatus = searchParams.get('status') || '';
  const activeStatus = APPEAL_ORDER.includes(requestedStatus) ? requestedStatus : '';

  const setStatusFilter = (status) => {
    const next = new URLSearchParams(searchParams);
    if (status && APPEAL_ORDER.includes(status)) next.set('status', status);
    else next.delete('status');
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      const initialInstance = searchParams.get('instance');
      setDialog({ open: true, instanceId: initialInstance && /^\d+$/.test(initialInstance) ? Number(initialInstance) : null });
      const next = new URLSearchParams(searchParams);
      next.delete('new');
      next.delete('instance');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const { data, loading, error, reload } = useApi(
    () => api.listAppeals({ status: activeStatus || undefined, q: debouncedSearch.trim() || undefined }),
    [activeStatus, debouncedSearch],
  );

  const items = data?.items || [];
  const counts = data?.status_counts || { new: 0, in_review: 0, satisfied: 0, rejected: 0 };
  const allCount = APPEAL_ORDER.reduce((sum, key) => sum + (counts[key] || 0), 0);
  const hasFilters = Boolean(search.trim() || activeStatus);
  const resetFilters = () => {
    setSearch('');
    setStatusFilter('');
  };

  const openCreate = () => setDialog({ open: true, instanceId: null });

  return (
    <Box>
      <PageHeader
        eyebrow="Учёт"
        title="Гарантийные обращения"
        subtitle="Создавайте обращения по конкретным экземплярам, переводите их по статусам и фиксируйте результат рассмотрения. Обращения не изменяют срок гарантии."
        actions={
          <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={openCreate}>
            Новое обращение
          </Button>
        }
      />
      {meta.demo_data_present && <DemoBanner />}

      <Card sx={{ mb: 2.2, overflow: 'hidden' }}>
        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', lg: 'row' }, alignItems: { xs: 'stretch', lg: 'center' }, gap: 1.3, px: { xs: 1.4, sm: 2 }, pt: 1.2, pb: { xs: 1.4, lg: 0.5 } }}>
          <Tabs
            value={activeStatus || 'all'}
            onChange={(event, value) => setStatusFilter(value === 'all' ? '' : value)}
            variant="scrollable"
            scrollButtons="auto"
            allowScrollButtonsMobile
            aria-label="Фильтр обращений по статусу"
            sx={{ flexGrow: 1, minHeight: 46, '& .MuiTab-root': { minHeight: 46 } }}
          >
            <Tab value="all" label={<TabLabel label="Все" count={allCount} style={{ color: '#52697D', background: '#EDF2F6' }} />} />
            {APPEAL_ORDER.map((status) => (
              <Tab key={status} value={status} label={<TabLabel label={APPEAL_STATUS[status].label} count={counts[status] || 0} style={APPEAL_STATUS[status]} />} />
            ))}
          </Tabs>
          <TextField
            placeholder="Поиск по товару, проблеме или результату"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            sx={{ width: { xs: '100%', lg: 330 }, flexShrink: 0, mb: { xs: 0.4, lg: 0 } }}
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
        </Box>
      </Card>

      {loading && data && <LinearProgress sx={{ mb: 1.5, height: 3 }} />}
      {error && !data && <ErrorState error={error} onRetry={reload} />}
      {error && data && <ErrorState compact error={error} onRetry={reload} />}
      {loading && !data && <TableSkeleton />}
      {!loading && !error && data && items.length === 0 && (
        <Card>
          <EmptyState
            icon={hasFilters ? <SearchOffRoundedIcon /> : <SupportAgentRoundedIcon />}
            title={hasFilters ? 'Обращения не найдены' : 'Гарантийных обращений пока нет'}
            description={
              hasFilters
                ? 'Попробуйте изменить поисковый запрос или выбрать другой статус обращения.'
                : 'Если товар перестал работать, зарегистрируйте обращение по конкретному экземпляру. Затем можно перевести его в работу и зафиксировать результат.'
            }
            action={
              hasFilters ? (
                <Button variant="outlined" onClick={resetFilters}>Сбросить поиск и статус</Button>
              ) : (
                <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={openCreate}>Создать первое обращение</Button>
              )
            }
          />
        </Card>
      )}
      {data && items.length > 0 && (
        <Card sx={{ overflow: 'hidden' }}>
          <TableContainer className="nice-scrollbar" sx={{ overflowX: 'auto' }}>
            <Table sx={{ minWidth: 1040 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Обращение</TableCell>
                  <TableCell>Товар и экземпляр</TableCell>
                  <TableCell>Проблема</TableCell>
                  <TableCell>Статус</TableCell>
                  <TableCell>Результат рассмотрения</TableCell>
                  <TableCell align="right">Действия</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {items.map((appeal) => {
                  const style = APPEAL_STATUS[appeal.status] || {};
                  const inst = appeal.instance;
                  return (
                    <TableRow
                      key={appeal.id}
                      hover
                      tabIndex={0}
                      onClick={() => setDetailId(appeal.id)}
                      onKeyDown={(event) => {
                        if (event.target !== event.currentTarget) return;
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          setDetailId(appeal.id);
                        }
                      }}
                      sx={{
                        cursor: 'pointer',
                        '& td:first-of-type': { borderLeft: `4px solid ${style.solid}` },
                        '&.MuiTableRow-hover:hover': { backgroundColor: style.soft },
                        '&:focus-visible': { outline: '2px solid #42B8A5', outlineOffset: -2 },
                      }}
                    >
                      <TableCell sx={{ minWidth: 124 }}>
                        <Typography className="mono" sx={{ fontSize: '0.82rem', fontWeight: 800, color: style.color }}>№{String(appeal.id).padStart(4, '0')}</Typography>
                        <Typography className="mono" sx={{ fontSize: '0.72rem', color: 'text.secondary', mt: 0.25, whiteSpace: 'nowrap' }}>{formatDate(appeal.appeal_date)}</Typography>
                        {appeal.is_demo && <Box sx={{ mt: 0.55 }}><DemoChip /></Box>}
                      </TableCell>
                      <TableCell sx={{ minWidth: 270 }}>
                        <Typography sx={{ fontSize: '0.82rem', fontWeight: 750, lineHeight: 1.45 }}>{inst.product_name}</Typography>
                        <Typography color="text.secondary" sx={{ fontSize: '0.7rem', mt: 0.25 }}>
                          {inst.manufacturer} · {inst.model}
                        </Typography>
                        <Typography sx={{ fontSize: '0.7rem', color: '#6D8194', mt: 0.25 }}>
                          Экземпляр №{inst.id}{inst.serial_number ? ` · ${inst.serial_number}` : ' · без серийного номера'}
                        </Typography>
                        <Box sx={{ mt: 0.55 }}><StatusChip status={inst.warranty_status} /></Box>
                      </TableCell>
                      <TableCell sx={{ minWidth: 250, maxWidth: 340 }}>
                        <Tooltip title={appeal.problem_description}>
                          <Typography sx={{ fontSize: '0.79rem', lineHeight: 1.6, color: '#2A435A' }}>{truncateText(appeal.problem_description, 105)}</Typography>
                        </Tooltip>
                      </TableCell>
                      <TableCell sx={{ minWidth: 165 }}>
                        <StatusChip status={appeal.status} type="appeal" />
                      </TableCell>
                      <TableCell sx={{ minWidth: 230, maxWidth: 330 }}>
                        {appeal.result ? (
                          <Tooltip title={appeal.result}>
                            <Typography sx={{ fontSize: '0.78rem', lineHeight: 1.6, color: '#3B566D' }}>{truncateText(appeal.result, 95)}</Typography>
                          </Tooltip>
                        ) : (
                          <Typography sx={{ fontSize: '0.75rem', color: '#8898A8', fontStyle: 'italic' }}>Ещё не зафиксирован</Typography>
                        )}
                      </TableCell>
                      <TableCell align="right">
                        <Tooltip title="Открыть и изменить статус">
                          <IconButton size="small" aria-label={`Открыть обращение ${appeal.id}`} onClick={(event) => { event.stopPropagation(); setDetailId(appeal.id); }}>
                            <ArrowForwardRoundedIcon sx={{ fontSize: 20 }} />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
          <Box sx={{ px: 2.2, py: 1.25, borderTop: '1px solid #EDF1F5', display: 'flex', flexWrap: 'wrap', gap: 1, justifyContent: 'space-between' }}>
            <Typography sx={{ fontSize: '0.72rem', color: 'text.secondary' }}>
              Показано обращений: {items.length} из {allCount}
            </Typography>
            <Typography sx={{ fontSize: '0.72rem', color: 'text.secondary' }}>
              Открытыми считаются обращения в статусах «Новое» и «На рассмотрении»
            </Typography>
          </Box>
        </Card>
      )}

      <AppealDialog
        open={dialog.open}
        initialInstanceId={dialog.instanceId}
        todayISO={meta.today}
        onClose={() => setDialog({ open: false, instanceId: null })}
        onSaved={(saved) => {
          reload();
          setDetailId(saved.id);
        }}
      />
      <AppealDetailsDrawer
        appealId={detailId}
        open={Boolean(detailId)}
        onClose={() => setDetailId(null)}
        onChanged={reload}
      />
    </Box>
  );
}

function TabLabel({ label, count, style }) {
  return (
    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.9 }}>
      <span>{label}</span>
      <Box
        component="span"
        className="mono"
        sx={{
          minWidth: 23,
          height: 21,
          px: 0.7,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: '7px',
          backgroundColor: style.background,
          color: style.color,
          fontSize: '0.68rem',
          fontWeight: 800,
          lineHeight: 1,
        }}
      >
        {count}
      </Box>
    </Box>
  );
}
