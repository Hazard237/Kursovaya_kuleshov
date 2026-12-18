import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { BarChart, PieChart } from '@mui/x-charts';
import DonutLargeRoundedIcon from '@mui/icons-material/DonutLargeRounded';
import EmptyState from './EmptyState';
import { WARRANTY_STATUS } from '../constants';
import { formatPercent, shortenLabel } from '../utils/format';

export function WarrantyDonut({ byStatus, total }) {
  if (!total) {
    return (
      <EmptyState
        compact
        icon={<DonutLargeRoundedIcon />}
        title="Недостаточно данных для диаграммы"
        description="Добавьте первый экземпляр товара — распределение по статусам появится автоматически."
      />
    );
  }

  const data = byStatus.map((row) => ({
    id: row.status,
    value: row.count,
    label: row.label,
    color: WARRANTY_STATUS[row.status]?.solid || '#64748B',
  }));

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        alignItems: 'center',
        justifyContent: { xs: 'center', sm: 'flex-start' },
        gap: { xs: 1.2, sm: 2.5, xl: 3 },
        minHeight: 268,
      }}
    >
      <Box sx={{ position: 'relative', width: { xs: 220, sm: 232 }, height: 232, flexShrink: 0 }}>
        <PieChart
          series={[
            {
              data,
              innerRadius: '68%',
              outerRadius: '94%',
              paddingAngle: 2.5,
              cornerRadius: 5,
              highlightScope: { highlight: 'item', faded: 'global' },
            },
          ]}
          height={232}
          margin={{ top: 4, bottom: 4, left: 4, right: 4 }}
          hideLegend
        />
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <Typography className="mono" sx={{ fontSize: '2.1rem', fontWeight: 800, lineHeight: 1, letterSpacing: '-0.04em' }}>
            {total}
          </Typography>
          <Typography sx={{ mt: 0.6, fontSize: '0.68rem', color: 'text.secondary', fontWeight: 650, maxWidth: 80, textAlign: 'center', lineHeight: 1.3 }}>
            {total === 1 ? 'экземпляр' : total >= 2 && total <= 4 ? 'экземпляра' : 'экземпляров'}
          </Typography>
        </Box>
      </Box>
      <Box sx={{ width: { xs: '100%', sm: 'auto' }, flexGrow: 1, display: 'flex', flexDirection: 'column', gap: 1.25, minWidth: 180 }}>
        {byStatus.map((row) => {
          const style = WARRANTY_STATUS[row.status] || {};
          return (
            <Box
              key={row.status}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.15,
                px: 1.25,
                py: 0.88,
                borderRadius: '11px',
                border: '1px solid #EDF1F5',
                backgroundColor: '#FBFCFD',
              }}
            >
              <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: style.solid, flexShrink: 0 }} />
              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                <Typography sx={{ fontSize: '0.79rem', fontWeight: 700, lineHeight: 1.3 }}>{row.label}</Typography>
                <Typography sx={{ fontSize: '0.67rem', color: 'text.secondary', lineHeight: 1.4 }}>{formatPercent(row.percentage)}</Typography>
              </Box>
              <Typography className="mono" sx={{ fontSize: '1.02rem', fontWeight: 800, color: style.color || 'text.primary' }}>
                {row.count}
              </Typography>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}

export function CategoryBars({ byCategory }) {
  if (!byCategory.length) {
    return (
      <EmptyState
        compact
        icon={<DonutLargeRoundedIcon />}
        title="Категории появятся после первой покупки"
        description="Диаграмма строится по фактически зарегистрированным экземплярам товаров."
      />
    );
  }

  const labels = byCategory.map((row) => shortenLabel(row.category_name, 23));
  const counts = byCategory.map((row) => row.count);
  const height = Math.max(268, byCategory.length * 38 + 38);

  return (
    <Box sx={{ width: '100%', minWidth: 0, height, pt: 0.5 }} dir="ltr">
      <BarChart
        height={height}
        layout="horizontal"
        yAxis={[
          {
            scaleType: 'band',
            data: labels,
            width: 178,
            disableLine: true,
            disableTicks: true,
            tickLabelStyle: { fontSize: 11.5, fill: '#425A70', fontFamily: '"Manrope Variable", sans-serif', fontWeight: 600 },
          },
        ]}
        xAxis={[
          {
            scaleType: 'linear',
            min: 0,
            tickMinStep: 1,
            disableLine: true,
            disableTicks: true,
            tickLabelStyle: { fontSize: 11, fill: '#8293A4', fontFamily: '"Manrope Variable", sans-serif' },
          },
        ]}
        series={[{ data: counts, label: 'Экземпляров', color: '#0F8171' }]}
        grid={{ vertical: true, horizontal: false }}
        margin={{ top: 4, bottom: 28, left: 4, right: 22 }}
        hideLegend
        borderRadius={7}
        slotProps={{
          bar: { rx: 7, ry: 7 },
        }}
      />
    </Box>
  );
}
