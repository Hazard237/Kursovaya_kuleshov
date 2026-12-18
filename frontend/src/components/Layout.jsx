import { useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import Toolbar from '@mui/material/Toolbar';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import CalendarTodayRoundedIcon from '@mui/icons-material/CalendarTodayRounded';
import CategoryRoundedIcon from '@mui/icons-material/CategoryRounded';
import DevicesOtherRoundedIcon from '@mui/icons-material/DevicesOtherRounded';
import InsertChartOutlinedRoundedIcon from '@mui/icons-material/InsertChartOutlinedRounded';
import Inventory2RoundedIcon from '@mui/icons-material/Inventory2Rounded';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import SpaceDashboardRoundedIcon from '@mui/icons-material/SpaceDashboardRounded';
import StorageRoundedIcon from '@mui/icons-material/StorageRounded';
import SupportAgentRoundedIcon from '@mui/icons-material/SupportAgentRounded';
import VerifiedUserRoundedIcon from '@mui/icons-material/VerifiedUserRounded';
import BrandMark from './BrandMark';
import { useApp } from '../context/AppContext';
import { formatDate } from '../utils/format';

const SIDEBAR_WIDTH = 274;

const NAV_GROUPS = [
  {
    label: 'Обзор',
    items: [{ to: '/', label: 'Главная панель', icon: SpaceDashboardRoundedIcon, end: true }],
  },
  {
    label: 'Учёт',
    items: [
      { to: '/purchases', label: 'Учёт приобретений', icon: Inventory2RoundedIcon },
      { to: '/warranties', label: 'Контроль гарантий', icon: VerifiedUserRoundedIcon },
      { to: '/appeals', label: 'Обращения', icon: SupportAgentRoundedIcon },
    ],
  },
  {
    label: 'Каталог',
    items: [
      { to: '/products', label: 'Товары', icon: DevicesOtherRoundedIcon },
      { to: '/categories', label: 'Категории', icon: CategoryRoundedIcon },
    ],
  },
  {
    label: 'Аналитика',
    items: [{ to: '/reports', label: 'Отчёты', icon: InsertChartOutlinedRoundedIcon }],
  },
];

function SidebarContent({ onNavigate, version }) {
  return (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        color: '#FFFFFF',
        px: 2.2,
        py: 2.8,
        background:
          'radial-gradient(circle at 15% 3%, rgba(61, 202, 177, 0.18), transparent 30%), radial-gradient(circle at 90% 88%, rgba(72, 130, 232, 0.15), transparent 30%), #0B1F33',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.35, px: 1, mb: 4.2, textDecoration: 'none', color: 'inherit' }}>
        <BrandMark size={43} glow />
        <Box>
          <Typography sx={{ fontSize: '1.18rem', fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1.15 }}>
            Гарант<span style={{ color: '#63E2CC' }}>Контроль</span>
          </Typography>
          <Typography sx={{ fontSize: '0.68rem', color: 'rgba(220,235,245,0.52)', letterSpacing: '0.07em', fontWeight: 600, mt: 0.35 }}>
            УЧЁТ ГАРАНТИЙНЫХ СРОКОВ
          </Typography>
        </Box>
      </Box>

      <Box component="nav" aria-label="Основная навигация" className="nice-scrollbar" sx={{ flexGrow: 1, overflowY: 'auto', mx: -0.6, px: 0.6 }}>
        {NAV_GROUPS.map((group) => (
          <Box key={group.label} sx={{ mb: 2.3 }}>
            <Typography
              component="p"
              sx={{
                px: 1.5,
                mb: 0.7,
                fontSize: '0.63rem',
                fontWeight: 800,
                letterSpacing: '0.13em',
                textTransform: 'uppercase',
                color: 'rgba(205,224,239,0.40)',
              }}
            >
              {group.label}
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.25 }}>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <Box
                    key={item.to}
                    component={NavLink}
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    sx={{
                      textDecoration: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1.35,
                      px: 1.45,
                      py: 1.05,
                      borderRadius: '12px',
                      color: 'rgba(227,238,248,0.68)',
                      fontSize: '0.855rem',
                      fontWeight: 650,
                      position: 'relative',
                      transition: 'background-color 150ms ease, color 150ms ease',
                      '& svg': { fontSize: 20, transition: 'color 150ms ease' },
                      '&:hover': { color: '#F4FFFC', backgroundColor: 'rgba(255,255,255,0.055)' },
                      '&.active': {
                        color: '#F5FFFC',
                        fontWeight: 750,
                        backgroundColor: 'rgba(66, 211, 185, 0.135)',
                        boxShadow: 'inset 0 0 0 1px rgba(120, 231, 211, 0.075)',
                        '& svg': { color: '#70E7D2' },
                        '&::before': {
                          content: '""',
                          position: 'absolute',
                          left: 0,
                          top: '50%',
                          transform: 'translateY(-50%)',
                          width: 3,
                          height: 19,
                          borderRadius: '0 4px 4px 0',
                          backgroundColor: '#6CE4CE',
                        },
                      },
                    }}
                  >
                    <Icon />
                    <span>{item.label}</span>
                  </Box>
                );
              })}
            </Box>
          </Box>
        ))}
      </Box>

      <Box sx={{ mt: 2 }}>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 1.15,
            p: 1.5,
            borderRadius: '15px',
            backgroundColor: 'rgba(255,255,255,0.045)',
            border: '1px solid rgba(204,226,243,0.08)',
          }}
        >
          <Box sx={{ width: 34, height: 34, borderRadius: '10px', display: 'grid', placeItems: 'center', bgcolor: 'rgba(99,226,204,0.11)', color: '#6CE4CE', flexShrink: 0 }}>
            <StorageRoundedIcon sx={{ fontSize: 18 }} />
          </Box>
          <Box>
            <Typography sx={{ fontSize: '0.76rem', fontWeight: 700, color: '#EAF7F4' }}>Локальный режим</Typography>
            <Typography sx={{ fontSize: '0.68rem', color: 'rgba(211,228,240,0.48)', mt: 0.25, lineHeight: 1.45 }}>
              Данные хранятся в SQLite на этом компьютере
            </Typography>
          </Box>
        </Box>
        <Typography sx={{ mt: 1.6, px: 0.4, fontSize: '0.66rem', color: 'rgba(205,224,239,0.36)', display: 'flex', justifyContent: 'space-between' }}>
          <span>Учебный проект</span>
          <span>v{version || '1.0.0'}</span>
        </Typography>
      </Box>
    </Box>
  );
}

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up('lg'));
  const location = useLocation();
  const navigate = useNavigate();
  const { meta } = useApp();

  const currentTitle = useMemo(() => {
    if (location.pathname.startsWith('/products/')) return 'Товары';
    const item = NAV_GROUPS.flatMap((group) => group.items).find((entry) =>
      entry.to === '/' ? location.pathname === '/' : location.pathname.startsWith(entry.to),
    );
    return item?.label || 'Рабочее пространство';
  }, [location.pathname]);

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', backgroundColor: 'background.default' }}>
      <Box
        component="aside"
        className="no-print"
        sx={{
          display: { xs: 'none', lg: 'block' },
          width: SIDEBAR_WIDTH,
          height: '100vh',
          position: 'fixed',
          left: 0,
          top: 0,
          bottom: 0,
          zIndex: 20,
        }}
      >
        <SidebarContent version={meta.version} />
      </Box>

      <Drawer
        className="no-print"
        open={mobileOpen && !desktop}
        onClose={() => setMobileOpen(false)}
        ModalProps={{ keepMounted: true }}
        slotProps={{ paper: { sx: { width: SIDEBAR_WIDTH, backgroundColor: '#0B1F33', border: 0 } } }}
      >
        <SidebarContent version={meta.version} onNavigate={() => setMobileOpen(false)} />
      </Drawer>

      <Box
        className="app-main-column"
        sx={{
          flexGrow: 1,
          minWidth: 0,
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          ml: { lg: `${SIDEBAR_WIDTH}px` },
        }}
      >
        <AppBar
          position="sticky"
          elevation={0}
          className="no-print"
          sx={{
            color: 'text.primary',
            backgroundColor: 'rgba(243,246,248,0.88)',
            backdropFilter: 'blur(16px)',
            borderBottom: '1px solid rgba(220, 228, 236, 0.85)',
            boxShadow: 'none',
            zIndex: 10,
          }}
        >
          <Toolbar sx={{ minHeight: '68px !important', px: { xs: 2, md: 3.4 }, gap: 1.2 }}>
            <IconButton
              aria-label="Открыть меню"
              onClick={() => setMobileOpen(true)}
              sx={{ display: { lg: 'none' }, ml: -0.6 }}
            >
              <MenuRoundedIcon />
            </IconButton>

            <Box sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', gap: 1, minWidth: 0 }}>
              <Typography sx={{ fontSize: '0.78rem', color: 'text.secondary', fontWeight: 600 }}>Рабочее пространство</Typography>
              <Typography sx={{ fontSize: '0.72rem', color: '#ADBCCB' }}>/</Typography>
              <Typography sx={{ fontSize: '0.8rem', fontWeight: 750, whiteSpace: 'nowrap' }}>{currentTitle}</Typography>
            </Box>
            <Box sx={{ display: { xs: 'flex', md: 'none' }, alignItems: 'center', gap: 1 }}>
              <BrandMark size={28} />
              <Typography sx={{ fontWeight: 800, fontSize: '0.94rem', letterSpacing: '-0.02em' }}>{currentTitle}</Typography>
            </Box>

            <Box sx={{ flexGrow: 1 }} />

            <Box
              sx={{
                display: { xs: 'none', sm: 'flex' },
                alignItems: 'center',
                gap: 0.9,
                px: 1.35,
                py: 0.75,
                borderRadius: '11px',
                border: '1px solid #DDE7EE',
                backgroundColor: 'rgba(255,255,255,0.68)',
                color: 'text.secondary',
              }}
            >
              <CalendarTodayRoundedIcon sx={{ fontSize: 16, color: '#0B7768' }} />
              <Typography sx={{ fontSize: '0.77rem', fontWeight: 650, whiteSpace: 'nowrap' }}>{formatDate(meta.today, { long: true })}</Typography>
            </Box>

            <Tooltip title="Зарегистрировать новый экземпляр товара">
              <Button
                variant="contained"
                startIcon={<AddRoundedIcon />}
                onClick={() => navigate('/purchases?new=1')}
                sx={{ display: { xs: 'none', sm: 'inline-flex' }, ml: 0.4 }}
              >
                Добавить покупку
              </Button>
            </Tooltip>
            <Tooltip title="Добавить покупку">
              <IconButton
                aria-label="Добавить покупку"
                onClick={() => navigate('/purchases?new=1')}
                sx={{ display: { xs: 'inline-flex', sm: 'none' }, bgcolor: 'primary.main', color: '#fff', '&:hover': { bgcolor: 'primary.dark' } }}
              >
                <AddRoundedIcon />
              </IconButton>
            </Tooltip>
          </Toolbar>
        </AppBar>

        <Box
          component="main"
          className="print-area"
          sx={{
            flexGrow: 1,
            width: '100%',
            maxWidth: 1580,
            mx: 'auto',
            px: { xs: 2, sm: 2.5, md: 3.2, xl: 3.8 },
            pt: { xs: 2.6, md: 3.5 },
            pb: 3.5,
          }}
        >
          <div key={location.pathname} className="page-enter">
            <Outlet />
          </div>
          <Box
            component="footer"
            className="no-print"
            sx={{
              mt: 5.5,
              pt: 2.2,
              borderTop: '1px solid #E1E9EF',
              display: 'flex',
              gap: 2,
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              color: 'text.secondary',
            }}
          >
            <Typography sx={{ fontSize: '0.72rem' }}>ГарантКонтроль · локальный учёт гарантийных обязательств</Typography>
            <Typography sx={{ fontSize: '0.72rem' }}>Статусы гарантий пересчитываются автоматически по текущей дате</Typography>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
