import { Link as RouterLink, useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import IconButton from '@mui/material/IconButton';
import LinearProgress from '@mui/material/LinearProgress';
import Skeleton from '@mui/material/Skeleton';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import DevicesOtherRoundedIcon from '@mui/icons-material/DevicesOtherRounded';
import DevicesRoundedIcon from '@mui/icons-material/DevicesRounded';
import EventBusyRoundedIcon from '@mui/icons-material/EventBusyRounded';
import HourglassBottomRoundedIcon from '@mui/icons-material/HourglassBottomRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import ScienceOutlinedIcon from '@mui/icons-material/ScienceOutlined';
import SupportAgentRoundedIcon from '@mui/icons-material/SupportAgentRounded';
import VerifiedUserRoundedIcon from '@mui/icons-material/VerifiedUserRounded';
import { api } from '../api/client';
import { useApi } from '../hooks/useApi';
import { useApp } from '../context/AppContext';
import DemoBanner from '../components/DemoBanner';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import StatCard from '../components/StatCard';
import StatusChip from '../components/StatusChip';
import DemoChip from '../components/DemoChip';
import { CategoryBars, WarrantyDonut } from '../components/DashboardCharts';
import { WARRANTY_STATUS } from '../constants';
import {
  daysText,
  formatDate,
  formatDateWeekday,
  formatPercent,
  pluralize,
} from '../utils/format';

function DashboardSkeleton() {
  return (
    <Box>
      <Skeleton variant="rounded" height={214} sx={{ borderRadius: '26px', mb: 2.6 }} />
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2,1fr)', lg: 'repeat(5,1fr)' }, gap: 1.8, mb: 2.5 }}>
        {[0, 1, 2, 3, 4].map((item) => (
          <Skeleton key={item} variant="rounded" height={164} sx={{ borderRadius: '22px' }} />
        ))}
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '0.85fr 1.35fr' }, gap: 2.2, mb: 2.5 }}>
        <Skeleton variant="rounded" height={352} sx={{ borderRadius: '22px' }} />
        <Skeleton variant="rounded" height={352} sx={{ borderRadius: '22px' }} />
      </Box>
      <Skeleton variant="rounded" height={280} sx={{ borderRadius: '22px' }} />
    </Box>
  );
}

export default function DashboardPage() {
  const { meta } = useApp();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useApi(() => api.getDashboard(), []);

  if (loading && !data) return <DashboardSkeleton />;
  if (error && !data) return <ErrorState error={error} onRetry={reload} />;
  if (!data) return null;

  const { metrics, by_status: byStatus, by_category: byCategory, upcoming_expirations: upcoming } = data;
  const totalWord = pluralize(metrics.total, ['экземпляр', 'экземпляра', 'экземпляров']);
  let summary;
  if (metrics.total === 0) {
    summary = 'В учёте пока нет экземпляров. Зарегистрируйте первую покупку — срок гарантии и статус рассчитаются автоматически.';
  } else if (metrics.expiring > 0) {
    summary = `В учёте ${metrics.total} ${totalWord}. ${metrics.expiring} ${pluralize(metrics.expiring, ['гарантия истекает', 'гарантии истекают', 'гарантий истекают'])} в ближайшие 30 дней — проверьте ближайшие окончания.`;
  } else {
    summary = `В учёте ${metrics.total} ${totalWord}. Срочных окончаний в ближайшие 30 дней нет — действующие гарантии остаются под контролем.`;
  }
  if (metrics.total > 0 && metrics.open_appeals > 0) {
    summary += ` В работе ${metrics.open_appeals} ${pluralize(metrics.open_appeals, ['обращение', 'обращения', 'обращений'])}.`;
  }

  const openRow = (item) => navigate(`/warranties?status=${item.status}&instance=${item.id}`);

  return (
    <Box>
      <Box
        component="section"
        aria-labelledby="dashboard-hero-title"
        sx={{
          position: 'relative',
          overflow: 'hidden',
          borderRadius: { xs: '22px', md: '26px' },
          p: { xs: 2.6, sm: 3.2, md: 3.8 },
          mb: 2.6,
          color: '#FFFFFF',
          background: 'linear-gradient(117deg, #081C2E 0%, #0D2B40 48%, #0B5B54 120%)',
          boxShadow: '0 22px 58px rgba(8, 30, 48, 0.22)',
        }}
      >
        <Box
          aria-hidden="true"
          sx={{
            position: 'absolute',
            right: -95,
            top: -105,
            width: 340,
            height: 340,
            borderRadius: '50%',
            border: '48px solid rgba(112, 232, 211, 0.055)',
          }}
        />
        <Box
          aria-hidden="true"
          sx={{
            position: 'absolute',
            right: 161,
            bottom: -105,
            width: 210,
            height: 210,
            borderRadius: '50%',
            background: 'rgba(54, 194, 170, 0.075)',
          }}
        />
        <VerifiedUserRoundedIcon
          aria-hidden="true"
          sx={{
            display: { xs: 'none', md: 'block' },
            position: 'absolute',
            right: 42,
            top: '50%',
            transform: 'translateY(-50%) rotate(-8deg)',
            fontSize: 208,
            color: 'rgba(107, 231, 210, 0.105)',
          }}
        />
        <Box sx={{ position: 'relative', maxWidth: 760 }}>
          <Typography
            component="p"
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              fontSize: '0.69rem',
              fontWeight: 800,
              letterSpacing: '0.105em',
              textTransform: 'uppercase',
              color: '#76E6D2',
              mb: 1.25,
            }}
          >
            <span>Главная панель</span>
            <Box component="span" sx={{ width: 3, height: 3, borderRadius: '50%', bgcolor: 'rgba(255,255,255,.4)' }} />
            <span>{formatDateWeekday(meta.today)}</span>
          </Typography>
          <Typography
            id="dashboard-hero-title"
            component="h1"
            sx={{
              fontSize: { xs: '1.82rem', sm: '2.15rem', md: '2.48rem' },
              fontWeight: 800,
              lineHeight: 1.13,
              letterSpacing: '-0.04em',
              mb: 1.3,
              maxWidth: 610,
            }}
          >
            Гарантии — под контролем
          </Typography>
          <Typography sx={{ color: 'rgba(226,241,247,0.73)', fontSize: { xs: '0.85rem', md: '0.92rem' }, lineHeight: 1.65, maxWidth: 690 }}>
            {summary}
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.1, mt: 2.6 }}>
            <Button
              component={RouterLink}
              to="/warranties"
              variant="contained"
              startIcon={<VerifiedUserRoundedIcon />}
              sx={{
                bgcolor: '#69E3CE',
                color: '#092A3A',
                boxShadow: 'none',
                '&:hover': { bgcolor: '#8CF0DF', boxShadow: 'none' },
              }}
            >
              Контроль гарантий
            </Button>
            <Button
              component={RouterLink}
              to="/purchases?new=1"
              variant="outlined"
              startIcon={<AddRoundedIcon />}
              sx={{
                color: '#EFFBF9',
                borderColor: 'rgba(255,255,255,0.24)',
                '&:hover': { borderColor: 'rgba(255,255,255,0.48)', backgroundColor: 'rgba(255,255,255,0.065)' },
              }}
            >
              Зарегистрировать покупку
            </Button>
          </Box>
        </Box>
      </Box>

      {meta.demo_data_present && <DemoBanner />}

      {error && <ErrorState compact error={error} onRetry={reload} />}
      {loading && <LinearProgress sx={{ mb: 2, height: 3 }} />}

      <Box
        component="section"
        aria-label="Ключевые показатели"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(5, minmax(0, 1fr))' },
          gap: 1.8,
          mb: 2.5,
        }}
      >
        <StatCard
          label="Всего экземпляров"
          value={metrics.total}
          helper="в учёте на текущую дату"
          icon={DevicesRoundedIcon}
          color="#73E8D4"
          background="rgba(99,226,204,.12)"
          highlight
          to="/purchases"
        />
        <StatCard
          label="Действующие гарантии"
          value={metrics.active}
          helper="более 30 дней до окончания"
          icon={VerifiedUserRoundedIcon}
          color="#0B7768"
          background="#E3F5F0"
          to="/warranties?status=active"
        />
        <StatCard
          label="Истекают скоро"
          value={metrics.expiring}
          helper="в ближайшие 30 дней включительно"
          icon={HourglassBottomRoundedIcon}
          color="#A85A08"
          background="#FFF1D6"
          to="/warranties?status=expiring"
        />
        <StatCard
          label="Гарантия истекла"
          value={metrics.expired}
          helper="срок действия завершён"
          icon={EventBusyRoundedIcon}
          color="#B42345"
          background="#FFE7EE"
          to="/warranties?status=expired"
        />
        <StatCard
          label="Открытые обращения"
          value={metrics.open_appeals}
          helper={`всего обращений: ${metrics.total_appeals}`}
          icon={SupportAgentRoundedIcon}
          color="#1D4ED8"
          background="#E8F0FF"
          to="/appeals"
        />
      </Box>

      <Box
        component="section"
        aria-label="Аналитические диаграммы"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 0.84fr) minmax(0, 1.32fr)' },
          gap: 2.2,
          mb: 2.5,
        }}
      >
        <Card sx={{ p: { xs: 2.2, sm: 2.7 }, overflow: 'hidden' }}>
          <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1, mb: 1.1 }}>
            <Box>
              <Typography variant="h6" component="h2">
                Структура гарантий
              </Typography>
              <Typography color="text.secondary" sx={{ fontSize: '0.77rem', mt: 0.3 }}>
                Распределение экземпляров по автоматически рассчитанному статусу
              </Typography>
            </Box>
            <Tooltip title="Обновить данные">
              <IconButton aria-label="Обновить данные" size="small" onClick={reload} disabled={loading}>
                <RefreshRoundedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>
          <WarrantyDonut byStatus={byStatus} total={metrics.total} />
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, mt: 1.4, pt: 1.4, borderTop: '1px solid #EDF1F5' }}>
            <ScienceOutlinedIcon sx={{ fontSize: 15, color: '#8192A3' }} />
            <Typography sx={{ fontSize: '0.69rem', color: 'text.secondary' }}>
              Доля рассчитана от общего числа экземпляров · {metrics.total ? formatPercent(100) : formatPercent(0)}
            </Typography>
          </Box>
        </Card>
        <Card sx={{ p: { xs: 2.2, sm: 2.7 }, overflow: 'hidden' }}>
          <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1, mb: 0.5 }}>
            <Box>
              <Typography variant="h6" component="h2">
                Категории товаров
              </Typography>
              <Typography color="text.secondary" sx={{ fontSize: '0.77rem', mt: 0.3 }}>
                Сколько экземпляров зарегистрировано в каждой категории
              </Typography>
            </Box>
            <Typography
              component={RouterLink}
              to="/reports"
              sx={{ display: { xs: 'none', sm: 'inline-flex' }, alignItems: 'center', gap: 0.4, fontSize: '0.75rem', fontWeight: 700, color: 'primary.main', textDecoration: 'none', mt: 0.4 }}
            >
              К отчёту <ArrowForwardRoundedIcon sx={{ fontSize: 15 }} />
            </Typography>
          </Box>
          <CategoryBars byCategory={byCategory} />
        </Card>
      </Box>

      <Card component="section" aria-labelledby="upcoming-title" sx={{ overflow: 'hidden' }}>
        <Box sx={{ display: 'flex', alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between', flexDirection: { xs: 'column', sm: 'row' }, gap: 1.2, px: { xs: 2.2, sm: 2.8 }, pt: { xs: 2.3, sm: 2.6 }, pb: 2 }}>
          <Box>
            <Typography id="upcoming-title" variant="h6" component="h2">
              Ближайшие окончания гарантий
            </Typography>
            <Typography color="text.secondary" sx={{ fontSize: '0.77rem', mt: 0.35 }}>
              Ближайшие даты окончания среди действующих гарантий · данные на {formatDate(meta.today, { long: true })}
            </Typography>
          </Box>
          <Button component={RouterLink} to="/warranties" endIcon={<ArrowForwardRoundedIcon />} size="small">
            Все гарантии
          </Button>
        </Box>
        {upcoming.length === 0 ? (
          <EmptyState
            icon={<DevicesOtherRoundedIcon />}
            title={metrics.total === 0 ? 'Начните учёт с первой покупки' : 'Ближайших окончаний нет'}
            description={
              metrics.total === 0
                ? 'Зарегистрируйте экземпляр товара — приложение автоматически рассчитает дату окончания гарантии и её статус.'
                : 'Сейчас нет действующих гарантий с предстоящим окончанием. Вы можете проверить истёкшие гарантии или добавить новую покупку.'
            }
            action={
              <Button component={RouterLink} to="/purchases?new=1" variant="contained" startIcon={<AddRoundedIcon />} size="small">
                Зарегистрировать покупку
              </Button>
            }
          />
        ) : (
          <TableContainer className="nice-scrollbar" sx={{ overflowX: 'auto' }}>
            <Table sx={{ minWidth: 680 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Товар</TableCell>
                  <TableCell>Гарантия до</TableCell>
                  <TableCell>Осталось</TableCell>
                  <TableCell>Статус</TableCell>
                  <TableCell align="right" sx={{ width: 52 }}><span className="sr-only" /></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {upcoming.map((item) => {
                  const style = WARRANTY_STATUS[item.status] || {};
                  return (
                    <TableRow
                      key={item.id}
                      hover
                      tabIndex={0}
                      onClick={() => openRow(item)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          openRow(item);
                        }
                      }}
                      sx={{ cursor: 'pointer', '&:focus-visible': { outline: '2px solid #42B8A5', outlineOffset: -2 } }}
                    >
                      <TableCell sx={{ minWidth: 310 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.45 }}>
                          <Box
                            sx={{
                              width: 40,
                              height: 40,
                              borderRadius: '12px',
                              display: 'grid',
                              placeItems: 'center',
                              bgcolor: style.background,
                              color: style.color,
                              flexShrink: 0,
                            }}
                          >
                            <DevicesOtherRoundedIcon sx={{ fontSize: 21 }} />
                          </Box>
                          <Box sx={{ minWidth: 0 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, flexWrap: 'wrap' }}>
                              <Typography sx={{ fontSize: '0.84rem', fontWeight: 750, lineHeight: 1.4 }}>{item.product_name}</Typography>
                              {item.is_demo && <DemoChip />}
                            </Box>
                            <Typography color="text.secondary" sx={{ fontSize: '0.71rem', mt: 0.15 }}>
                              {item.manufacturer} · {item.model}
                              {item.serial_number ? ` · ${item.serial_number}` : ' · без серийного номера'}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Typography className="mono" sx={{ fontWeight: 700, fontSize: '0.83rem', whiteSpace: 'nowrap' }}>
                          {formatDate(item.warranty_end_date)}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, color: style.color, whiteSpace: 'nowrap' }}>
                          {daysText(item.days_remaining)}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <StatusChip status={item.status} />
                      </TableCell>
                      <TableCell align="right">
                        <ArrowForwardRoundedIcon sx={{ fontSize: 19, color: '#92A3B4' }} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>
    </Box>
  );
}
