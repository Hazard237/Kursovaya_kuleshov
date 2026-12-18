import { Link as RouterLink } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import LinearProgress from '@mui/material/LinearProgress';
import Skeleton from '@mui/material/Skeleton';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import AccountBalanceWalletRoundedIcon from '@mui/icons-material/AccountBalanceWalletRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import DevicesOtherRoundedIcon from '@mui/icons-material/DevicesOtherRounded';
import HelpOutlineRoundedIcon from '@mui/icons-material/HelpOutlineRounded';
import PrintRoundedIcon from '@mui/icons-material/PrintRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import { api } from '../api/client';
import { useApi } from '../hooks/useApi';
import { useApp } from '../context/AppContext';
import { ATTENTION_REASON, WARRANTY_STATUS } from '../constants';
import { daysText, formatDate, formatMoney, formatPercent, pluralize } from '../utils/format';
import PageHeader from '../components/PageHeader';
import DemoBanner from '../components/DemoBanner';
import DemoChip from '../components/DemoChip';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import StatusChip from '../components/StatusChip';
import InstanceDetailsDrawer from '../components/InstanceDetailsDrawer';
import { useState } from 'react';

function ReportsSkeleton() {
  return (
    <Box>
      <Skeleton variant="rounded" height={224} sx={{ borderRadius: '24px', mb: 2.3 }} />
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '0.86fr 1.35fr' }, gap: 2.2, mb: 2.3 }}>
        <Skeleton variant="rounded" height={330} sx={{ borderRadius: '22px' }} />
        <Skeleton variant="rounded" height={330} sx={{ borderRadius: '22px' }} />
      </Box>
      <Skeleton variant="rounded" height={330} sx={{ borderRadius: '22px' }} />
    </Box>
  );
}

function FinancePill({ icon: Icon, children, muted = false }) {
  return (
    <Box
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.75,
        px: 1.35,
        py: 0.8,
        borderRadius: '11px',
        border: '1px solid rgba(189, 230, 220, 0.14)',
        backgroundColor: muted ? 'rgba(255,255,255,0.045)' : 'rgba(100, 225, 203, 0.105)',
        color: muted ? 'rgba(231,244,249,0.7)' : '#DDF8F2',
        fontSize: '0.75rem',
        fontWeight: 650,
      }}
    >
      <Icon sx={{ fontSize: 17, color: muted ? '#B4C7D5' : '#70E7D2' }} />
      {children}
    </Box>
  );
}

export default function ReportsPage() {
  const { meta } = useApp();
  const { data, loading, error, reload } = useApi(() => api.getReports(), []);
  const [detailId, setDetailId] = useState(null);

  if (loading && !data) {
    return (
      <Box>
        <Box sx={{ height: 70, mb: 2 }} />
        <ReportsSkeleton />
      </Box>
    );
  }
  if (error && !data) {
    return (
      <Box>
        <PageHeader
          eyebrow="Аналитика"
          title="Отчёты и аналитика"
          subtitle="Сводная информация о состоянии гарантий, стоимости и требующих внимания товарах."
        />
        <ErrorState error={error} onRetry={reload} />
      </Box>
    );
  }
  if (!data) return null;

  const { metrics, by_status: byStatus, by_category: byCategory, finance, attention } = data;
  const totalPriced = finance.priced_count;
  const totalUnpriced = finance.unpriced_count;

  return (
    <Box>
      <PageHeader
        eyebrow="Аналитика"
        title="Отчёты и аналитика"
        subtitle={`Сводная картина по гарантийным обязательствам на ${formatDate(data.as_of, { long: true })}. Все показатели рассчитаны по фактическим данным базы.`}
        actions={
          <>
            <Button className="no-print" variant="outlined" startIcon={<RefreshRoundedIcon />} onClick={reload} disabled={loading}>
              Обновить
            </Button>
            <Button className="no-print" variant="outlined" startIcon={<PrintRoundedIcon />} onClick={() => window.print()}>
              Печать
            </Button>
          </>
        }
      />
      {meta.demo_data_present && <DemoBanner />}
      {loading && data && <LinearProgress sx={{ mb: 1.5, height: 3 }} />}
      {error && data && <ErrorState compact error={error} onRetry={reload} />}

      <Card
        component="section"
        aria-labelledby="finance-title"
        sx={{
          position: 'relative',
          overflow: 'hidden',
          mb: 2.3,
          borderRadius: '24px',
          border: '1px solid rgba(255,255,255,0.08)',
          color: '#FFFFFF',
          backgroundColor: '#0B2235',
          background: 'linear-gradient(118deg, #091E31 0%, #0D3042 55%, #0A675A 145%)',
          boxShadow: '0 20px 52px rgba(8, 30, 48, 0.2)',
        }}
      >
        <Box aria-hidden="true" sx={{ position: 'absolute', right: -70, top: -95, width: 300, height: 300, borderRadius: '50%', border: '45px solid rgba(105,228,206,.055)' }} />
        <AccountBalanceWalletRoundedIcon aria-hidden="true" sx={{ display: { xs: 'none', md: 'block' }, position: 'absolute', right: 42, top: '50%', transform: 'translateY(-50%) rotate(-7deg)', fontSize: 172, color: 'rgba(108,231,209,.095)' }} />
        <Box sx={{ position: 'relative', p: { xs: 2.5, md: 3.4 }, maxWidth: 940 }}>
          <Typography variant="overline" component="p" sx={{ color: '#73E8D4', mb: 0.7 }}>
            Финансовая оценка · валюта RUB
          </Typography>
          <Typography id="finance-title" sx={{ color: 'rgba(230,244,249,0.74)', fontSize: { xs: '0.8rem', md: '0.86rem' }, fontWeight: 600 }}>
            Общая стоимость зарегистрированных товаров с известной стоимостью
          </Typography>
          <Typography
            className="mono"
            component="p"
            sx={{ mt: 0.8, fontSize: { xs: '1.95rem', sm: '2.35rem', md: '2.65rem' }, fontWeight: 800, lineHeight: 1.15, letterSpacing: '-0.04em', color: '#FFFFFF' }}
          >
            {formatMoney(finance.total_value_cents)}
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 2.1 }}>
            <FinancePill icon={CheckCircleOutlineRoundedIcon}>
              Учтено позиций со стоимостью: {totalPriced}
            </FinancePill>
            <FinancePill icon={HelpOutlineRoundedIcon} muted={totalUnpriced > 0}>
              Без указанной стоимости: {totalUnpriced}
            </FinancePill>
            <FinancePill icon={TaskAltRoundedIcon}>
              Точность расчёта — до копейки
            </FinancePill>
          </Box>
          <Typography sx={{ mt: 1.9, color: 'rgba(220,239,245,0.61)', fontSize: '0.74rem', lineHeight: 1.6, maxWidth: 740 }}>
            Сумма сформирована только по экземплярам с заполненной стоимостью. Товары без цены не учитываются как нулевые{totalUnpriced > 0 ? ` — таких записей: ${totalUnpriced}` : ''}. Внутренние расчёты выполняются в целых копейках.
          </Typography>
        </Box>
      </Card>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 0.86fr) minmax(0, 1.35fr)' }, gap: 2.2, mb: 2.3, alignItems: 'start' }}>
        <Card component="section" aria-labelledby="status-report-title" sx={{ overflow: 'hidden' }}>
          <Box sx={{ px: { xs: 2.1, sm: 2.6 }, pt: 2.3, pb: 1.8 }}>
            <Typography id="status-report-title" variant="h6" component="h2">Состояние гарантий</Typography>
            <Typography color="text.secondary" sx={{ fontSize: '0.76rem', mt: 0.35 }}>
              Сводная таблица по автоматически рассчитанным статусам
            </Typography>
          </Box>
          <TableContainer>
            <Table aria-label="Сводная таблица состояния гарантий">
              <TableHead>
                <TableRow>
                  <TableCell>Статус</TableCell>
                  <TableCell align="right">Экземпляров</TableCell>
                  <TableCell align="right">Доля</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {byStatus.map((row) => (
                  <TableRow key={row.status}>
                    <TableCell><StatusChip status={row.status} /></TableCell>
                    <TableCell align="right"><Typography className="mono" sx={{ fontWeight: 800, fontSize: '0.92rem' }}>{row.count}</Typography></TableCell>
                    <TableCell align="right"><Typography className="mono" sx={{ fontWeight: 700, fontSize: '0.83rem' }}>{formatPercent(row.percentage)}</Typography></TableCell>
                  </TableRow>
                ))}
                <TableRow sx={{ '& td': { backgroundColor: '#F8FAFC', borderTop: '1px solid #DDE7EE', fontWeight: 800 } }}>
                  <TableCell sx={{ fontWeight: 800 }}>Итого</TableCell>
                  <TableCell align="right"><Typography className="mono" sx={{ fontWeight: 800 }}>{metrics.total}</Typography></TableCell>
                  <TableCell align="right"><Typography className="mono" sx={{ fontWeight: 800 }}>{formatPercent(metrics.total ? 100 : 0)}</Typography></TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </TableContainer>
          <Box sx={{ px: { xs: 2.1, sm: 2.6 }, pt: 1.8, pb: 2.3 }}>
            {metrics.total > 0 ? (
              <Box sx={{ display: 'flex', height: 10, borderRadius: 99, overflow: 'hidden', gap: '2px', backgroundColor: '#EDF1F5' }} role="img" aria-label="Структура статусов гарантий">
                {byStatus.filter((row) => row.count > 0).map((row) => (
                  <Box key={row.status} title={`${row.label}: ${row.count}`} sx={{ width: `${row.percentage}%`, backgroundColor: WARRANTY_STATUS[row.status].solid }} />
                ))}
              </Box>
            ) : (
              <Box sx={{ height: 10, borderRadius: 99, backgroundColor: '#EDF1F5' }} />
            )}
            <Typography sx={{ mt: 1, fontSize: '0.7rem', color: 'text.secondary' }}>
              Доли рассчитаны от общего числа экземпляров и округлены до двух знаков после запятой
            </Typography>
          </Box>
        </Card>

        <Card component="section" aria-labelledby="category-report-title" sx={{ overflow: 'hidden' }}>
          <Box sx={{ px: { xs: 2.1, sm: 2.6 }, pt: 2.3, pb: 1.8 }}>
            <Typography id="category-report-title" variant="h6" component="h2">Распределение по категориям</Typography>
            <Typography color="text.secondary" sx={{ fontSize: '0.76rem', mt: 0.35 }}>
              Количество экземпляров, доля и стоимость товаров с известной ценой
            </Typography>
          </Box>
          {byCategory.length === 0 ? (
            <EmptyState compact icon={<DevicesOtherRoundedIcon />} title="Нет данных для распределения" description="После регистрации первой покупки здесь появится разбивка по категориям." />
          ) : (
            <TableContainer className="nice-scrollbar" sx={{ overflowX: 'auto' }}>
              <Table sx={{ minWidth: 510 }} aria-label="Распределение экземпляров по категориям">
                <TableHead>
                  <TableRow>
                    <TableCell>Категория</TableCell>
                    <TableCell align="right">Экземпляров</TableCell>
                    <TableCell align="right">Доля</TableCell>
                    <TableCell align="right">Стоимость известных</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {byCategory.map((row) => (
                    <TableRow key={row.category_id}>
                      <TableCell>
                        <Typography sx={{ fontSize: '0.82rem', fontWeight: 700 }}>{row.category_name}</Typography>
                      </TableCell>
                      <TableCell align="right"><Typography className="mono" sx={{ fontSize: '0.83rem', fontWeight: 750 }}>{row.count}</Typography></TableCell>
                      <TableCell align="right"><Typography className="mono" sx={{ fontSize: '0.81rem', fontWeight: 650 }}>{formatPercent(row.percentage)}</Typography></TableCell>
                      <TableCell align="right">
                        {row.priced_count === 0 ? (
                          <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary', fontStyle: 'italic' }}>Нет данных</Typography>
                        ) : (
                          <>
                            <Typography className="mono" sx={{ fontSize: '0.81rem', fontWeight: 750, whiteSpace: 'nowrap' }}>{formatMoney(row.value_cents)}</Typography>
                            {row.priced_count < row.count && (
                              <Typography sx={{ fontSize: '0.66rem', color: 'text.secondary', mt: 0.15 }}>по {row.priced_count} из {row.count} экз.</Typography>
                            )}
                          </>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                  <TableRow sx={{ '& td': { backgroundColor: '#F8FAFC', borderTop: '1px solid #DDE7EE' } }}>
                    <TableCell sx={{ fontWeight: 800 }}>Итого</TableCell>
                    <TableCell align="right"><Typography className="mono" sx={{ fontWeight: 800 }}>{metrics.total}</Typography></TableCell>
                    <TableCell align="right"><Typography className="mono" sx={{ fontWeight: 800 }}>{formatPercent(metrics.total ? 100 : 0)}</Typography></TableCell>
                    <TableCell align="right">
                      <Typography className="mono" sx={{ fontWeight: 800, fontSize: '0.81rem', whiteSpace: 'nowrap' }}>
                        {totalPriced > 0 ? formatMoney(finance.total_value_cents) : 'Нет данных'}
                      </Typography>
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Card>
      </Box>

      <Card component="section" aria-labelledby="attention-title" sx={{ overflow: 'hidden' }}>
        <Box sx={{ px: { xs: 2.2, sm: 2.8 }, pt: { xs: 2.3, sm: 2.6 }, pb: 2, display: 'flex', alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between', flexDirection: { xs: 'column', sm: 'row' }, gap: 1.2 }}>
          <Box>
            <Typography id="attention-title" variant="h6" component="h2" sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 0.9 }}>
              <WarningAmberRoundedIcon sx={{ fontSize: 21, color: '#B8650B' }} />
              Товары, требующие внимания
              {attention.length > 0 && (
                <Chip size="small" label={`${attention.length} ${pluralize(attention.length, ['позиция', 'позиции', 'позиций'])}`} sx={{ bgcolor: '#FFF1D6', color: '#8A4B08', border: '1px solid #F5D699' }} />
              )}
            </Typography>
            <Typography color="text.secondary" sx={{ fontSize: '0.77rem', mt: 0.4 }}>
              Экземпляры с гарантией, истекающей в ближайшие 30 дней, либо с открытыми гарантийными обращениями
            </Typography>
          </Box>
          <Button className="no-print" component={RouterLink} to="/warranties" size="small" endIcon={<ArrowForwardRoundedIcon />}>
            Перейти к контролю
          </Button>
        </Box>
        {attention.length === 0 ? (
          <EmptyState
            icon={<TaskAltRoundedIcon />}
            title={metrics.total === 0 ? 'Пока нет данных для анализа' : 'Всё под контролем'}
            description={
              metrics.total === 0
                ? 'Зарегистрируйте приобретения — отчёт автоматически покажет товары, которые требуют внимания.'
                : 'Сейчас нет гарантий, истекающих в ближайшие 30 дней, и нет экземпляров с открытыми обращениями.'
            }
          />
        ) : (
          <TableContainer className="nice-scrollbar" sx={{ overflowX: 'auto' }}>
            <Table sx={{ minWidth: 980 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Товар</TableCell>
                  <TableCell>Гарантия до</TableCell>
                  <TableCell>Осталось</TableCell>
                  <TableCell>Статус гарантии</TableCell>
                  <TableCell>Причина внимания</TableCell>
                  <TableCell align="right" />
                </TableRow>
              </TableHead>
              <TableBody>
                {attention.map((item) => {
                  const style = WARRANTY_STATUS[item.status] || {};
                  return (
                    <TableRow
                      key={item.id}
                      hover
                      tabIndex={0}
                      onClick={() => setDetailId(item.id)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          setDetailId(item.id);
                        }
                      }}
                      sx={{ cursor: 'pointer', '& td:first-of-type': { borderLeft: `4px solid ${style.solid}` }, '&:focus-visible': { outline: '2px solid #42B8A5', outlineOffset: -2 } }}
                    >
                      <TableCell sx={{ minWidth: 285 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.3 }}>
                          <Box sx={{ width: 38, height: 38, borderRadius: '11px', display: 'grid', placeItems: 'center', bgcolor: style.background, color: style.color, flexShrink: 0 }}>
                            <DevicesOtherRoundedIcon sx={{ fontSize: 20 }} />
                          </Box>
                          <Box sx={{ minWidth: 0 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 0.7 }}>
                              <Typography sx={{ fontSize: '0.83rem', fontWeight: 750, lineHeight: 1.4 }}>{item.product_name}</Typography>
                              {item.is_demo && <DemoChip />}
                            </Box>
                            <Typography color="text.secondary" sx={{ fontSize: '0.69rem', mt: 0.15 }}>
                              {item.manufacturer} · {item.model}{item.serial_number ? ` · ${item.serial_number}` : ''}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell><Typography className="mono" sx={{ fontSize: '0.8rem', fontWeight: 750, whiteSpace: 'nowrap' }}>{formatDate(item.warranty_end_date)}</Typography></TableCell>
                      <TableCell><Typography sx={{ fontSize: '0.78rem', fontWeight: 700, color: style.color, whiteSpace: 'nowrap' }}>{daysText(item.days_remaining)}</Typography></TableCell>
                      <TableCell><StatusChip status={item.status} /></TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.65 }}>
                          {item.attention_reasons.map((reason) => {
                            const reasonStyle = ATTENTION_REASON[reason] || {};
                            return (
                              <Chip
                                key={reason}
                                size="small"
                                label={reason === 'open_appeals' ? `${reasonStyle.label}: ${item.open_appeals_count}` : reasonStyle.label}
                                sx={{ backgroundColor: reasonStyle.background, color: reasonStyle.color, border: `1px solid ${reasonStyle.border}`, height: 23, fontSize: '0.68rem' }}
                              />
                            );
                          })}
                        </Box>
                      </TableCell>
                      <TableCell align="right"><ArrowForwardRoundedIcon sx={{ fontSize: 19, color: '#92A3B4' }} /></TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>

      <InstanceDetailsDrawer instanceId={detailId} open={Boolean(detailId)} onClose={() => setDetailId(null)} />
    </Box>
  );
}
