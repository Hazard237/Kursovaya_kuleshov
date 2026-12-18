import { useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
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
import ArchiveOutlinedIcon from '@mui/icons-material/ArchiveOutlined';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import CategoryRoundedIcon from '@mui/icons-material/CategoryRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import DevicesOtherRoundedIcon from '@mui/icons-material/DevicesOtherRounded';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import EventBusyRoundedIcon from '@mui/icons-material/EventBusyRounded';
import HourglassBottomRoundedIcon from '@mui/icons-material/HourglassBottomRounded';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import RestoreRoundedIcon from '@mui/icons-material/RestoreRounded';
import VerifiedUserRoundedIcon from '@mui/icons-material/VerifiedUserRounded';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import { api, ApiError } from '../api/client';
import { useApi } from '../hooks/useApi';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { WARRANTY_STATUS } from '../constants';
import { daysText, formatDate, formatMoney, shortDaysText } from '../utils/format';
import PageHeader from '../components/PageHeader';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';
import ProductDialog from '../components/ProductDialog';
import DemoChip from '../components/DemoChip';
import StatusChip from '../components/StatusChip';
import InstanceDialog from '../components/InstanceDialog';
import InstanceDetailsDrawer from '../components/InstanceDetailsDrawer';
import AppealDialog from '../components/AppealDialog';

function SummaryMetric({ label, value, icon: Icon, color, background }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, p: 1.6, borderRadius: '15px', backgroundColor: background, border: '1px solid rgba(255,255,255,.7)' }}>
      <Box sx={{ width: 36, height: 36, borderRadius: '11px', display: 'grid', placeItems: 'center', backgroundColor: 'rgba(255,255,255,.62)', color, flexShrink: 0 }}>
        <Icon sx={{ fontSize: 20 }} />
      </Box>
      <Box>
        <Typography className="mono" sx={{ fontSize: '1.32rem', fontWeight: 800, lineHeight: 1.15, letterSpacing: '-0.025em', color }}>{value}</Typography>
        <Typography sx={{ fontSize: '0.69rem', fontWeight: 650, color: 'text.secondary', mt: 0.1 }}>{label}</Typography>
      </Box>
    </Box>
  );
}

function DetailSkeleton() {
  return (
    <Box>
      <Skeleton variant="rounded" width={150} height={34} sx={{ mb: 2 }} />
      <Skeleton variant="rounded" width="65%" height={42} sx={{ mb: 1 }} />
      <Skeleton variant="rounded" width="42%" height={24} sx={{ mb: 3 }} />
      <Skeleton variant="rounded" height={210} sx={{ borderRadius: '22px', mb: 2.4 }} />
      <Skeleton variant="rounded" height={320} sx={{ borderRadius: '22px' }} />
    </Box>
  );
}

export default function ProductDetailPage() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const { meta } = useApp();
  const { showToast } = useToast();
  const { data: product, loading, error, reload } = useApi(
    () => (productId ? api.getProduct(productId) : Promise.resolve(null)),
    [productId],
  );
  const { data: categoriesData } = useApi(() => api.listCategories(), []);
  const [editProductOpen, setEditProductOpen] = useState(false);
  const [instanceDialog, setInstanceDialog] = useState({ open: false, instance: null });
  const [detailId, setDetailId] = useState(null);
  const [appealDialog, setAppealDialog] = useState({ open: false, instanceId: null });
  const [deleteProductOpen, setDeleteProductOpen] = useState(false);
  const [deleteInstanceTarget, setDeleteInstanceTarget] = useState(null);
  const [busyAction, setBusyAction] = useState('');

  if (loading && !product) return <DetailSkeleton />;
  if (error && !product) {
    return (
      <Box>
        <Button component={RouterLink} to="/products" startIcon={<ArrowBackRoundedIcon />} sx={{ mb: 2 }}>
          Вернуться в каталог
        </Button>
        <ErrorState error={error} onRetry={reload} />
      </Box>
    );
  }
  if (!product) return null;

  const instances = product.instances || [];
  const statusCounts = product.status_counts || {};
  const blockedDelete = product.instances_count > 0;
  const categories = categoriesData?.items || [];

  const handleArchiveToggle = async () => {
    setBusyAction('archive');
    try {
      if (product.is_archived) {
        await api.restoreProduct(product.id);
        showToast('Товар восстановлен из архива');
      } else {
        await api.archiveProduct(product.id);
        showToast('Товар перенесён в архив. Экземпляры и их гарантии сохранены.');
      }
      reload();
    } catch (requestError) {
      showToast(requestError instanceof ApiError ? requestError.message : 'Не удалось изменить статус товара', 'error');
    } finally {
      setBusyAction('');
    }
  };

  const handleDeleteProduct = async () => {
    setBusyAction('delete-product');
    try {
      await api.deleteProduct(product.id);
      showToast('Товар удалён из каталога');
      setDeleteProductOpen(false);
      navigate('/products');
    } catch (requestError) {
      showToast(requestError instanceof ApiError ? requestError.message : 'Не удалось удалить товар', 'error');
      setDeleteProductOpen(false);
      reload();
    } finally {
      setBusyAction('');
    }
  };

  const handleDeleteInstance = async () => {
    if (!deleteInstanceTarget) return;
    setBusyAction('delete-instance');
    try {
      await api.deleteInstance(deleteInstanceTarget.id);
      showToast('Экземпляр удалён из учёта');
      setDeleteInstanceTarget(null);
      reload();
    } catch (requestError) {
      showToast(requestError instanceof ApiError ? requestError.message : 'Не удалось удалить экземпляр', 'error');
      setDeleteInstanceTarget(null);
      reload();
    } finally {
      setBusyAction('');
    }
  };

  const openRegister = () => setInstanceDialog({ open: true, instance: null });

  return (
    <Box>
      <Button component={RouterLink} to="/products" startIcon={<ArrowBackRoundedIcon />} size="small" sx={{ mb: 1.4, ml: -0.6 }}>
        Вернуться в каталог
      </Button>
      <PageHeader
        eyebrow="Карточка товара"
        title={product.name}
        subtitle={`${product.manufacturer} · модель ${product.model}. Здесь собраны все зарегистрированные экземпляры выбранной модели.`}
        actions={
          <>
            <Button variant="outlined" startIcon={<EditOutlinedIcon />} onClick={() => setEditProductOpen(true)}>
              Редактировать
            </Button>
            <Button
              variant="outlined"
              startIcon={product.is_archived ? <RestoreRoundedIcon /> : <ArchiveOutlinedIcon />}
              onClick={handleArchiveToggle}
              disabled={busyAction === 'archive'}
            >
              {product.is_archived ? 'Восстановить' : 'Архивировать'}
            </Button>
            <Tooltip title={blockedDelete ? 'Нельзя удалить товар с зарегистрированными экземплярами. Используйте архивацию.' : 'Удалить товар'}>
              <span>
                <Button
                  color="error"
                  startIcon={<DeleteOutlineRoundedIcon />}
                  disabled={blockedDelete}
                  onClick={() => setDeleteProductOpen(true)}
                >
                  Удалить
                </Button>
              </span>
            </Tooltip>
          </>
        }
      />

      {product.is_archived && (
        <Alert
          severity="warning"
          sx={{ mb: 2.2 }}
          action={
            <Button color="inherit" size="small" onClick={handleArchiveToggle}>
              Восстановить
            </Button>
          }
        >
          Товар находится в архиве. Он не показывается в активном каталоге и его нельзя выбрать при регистрации новой покупки. Существующие экземпляры и гарантии полностью сохранены.
        </Alert>
      )}

      <Card
        sx={{
          p: { xs: 2.2, sm: 2.8 },
          mb: 2.4,
          background: 'linear-gradient(125deg, #FFFFFF 0%, #F7FAFC 55%, #EEF8F5 130%)',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between', flexDirection: { xs: 'column', sm: 'row' }, gap: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.7 }}>
            <Box sx={{ width: 58, height: 58, borderRadius: '18px', display: 'grid', placeItems: 'center', backgroundColor: '#EEF0FF', color: '#4F46E5', flexShrink: 0, boxShadow: '0 8px 22px rgba(79,70,229,.10)' }}>
              <DevicesOtherRoundedIcon sx={{ fontSize: 30 }} />
            </Box>
            <Box>
              <Typography variant="overline" component="p" sx={{ color: 'text.secondary', mb: 0.35 }}>
                Модель в каталоге · ID {product.id}
              </Typography>
              <Typography variant="h5" component="h2" sx={{ fontSize: { xs: '1.08rem', sm: '1.22rem' }, lineHeight: 1.35 }}>
                {product.manufacturer} · {product.model}
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.8, mt: 1 }}>
                <Chip
                  size="small"
                  icon={<CategoryRoundedIcon sx={{ fontSize: '14px !important' }} />}
                  label={product.category_name}
                  sx={{ bgcolor: '#F0F4F7', color: '#3D566C', border: '1px solid #E1E9F0', '& .MuiChip-icon': { color: '#6A8296', ml: '7px', mr: '-2px' }, '& .MuiChip-label': { pl: '5px' } }}
                />
                {product.is_archived ? (
                  <Chip size="small" icon={<ArchiveOutlinedIcon sx={{ fontSize: '14px !important' }} />} label="В архиве" sx={{ bgcolor: '#FFF1D6', color: '#8A4B08', border: '1px solid #F5D699', '& .MuiChip-icon': { color: '#A85A08', ml: '7px', mr: '-2px' } }} />
                ) : (
                  <Chip size="small" label="Активен в каталоге" sx={{ bgcolor: '#E5F5F0', color: '#0B7768', border: '1px solid #B9E7DA' }} />
                )}
                {product.is_demo && <DemoChip label="Учебные данные" />}
              </Box>
            </Box>
          </Box>
          <Tooltip title={product.is_archived ? 'Товар в архиве. Восстановите его, чтобы добавить экземпляр.' : ''}>
            <span>
              <Button variant="contained" startIcon={<AddRoundedIcon />} disabled={product.is_archived} onClick={openRegister}>
                Зарегистрировать экземпляр
              </Button>
            </span>
          </Tooltip>
        </Box>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' }, gap: 1.3, mt: 2.5 }}>
          <SummaryMetric label="Всего экземпляров" value={product.instances_count} icon={Inventory2OutlinedIcon} color="#38536B" background="#EDF2F6" />
          <SummaryMetric label="Действующие гарантии" value={statusCounts.active || 0} icon={VerifiedUserRoundedIcon} color="#0B7768" background="#E5F5F0" />
          <SummaryMetric label="Истекают в 30 дней" value={statusCounts.expiring || 0} icon={HourglassBottomRoundedIcon} color="#A85A08" background="#FFF1D6" />
          <SummaryMetric label="Гарантия истекла" value={statusCounts.expired || 0} icon={EventBusyRoundedIcon} color="#B42345" background="#FFE7EE" />
        </Box>
        <Typography sx={{ mt: 1.7, fontSize: '0.7rem', color: 'text.secondary' }}>
          В каталоге с {formatDate(product.created_at?.slice(0, 10))} · последнее изменение {formatDate(product.updated_at?.slice(0, 10))} · статусы рассчитаны на {formatDate(meta.today, { long: true })}
        </Typography>
      </Card>

      <Card component="section" aria-labelledby="product-instances-title" sx={{ overflow: 'hidden' }}>
        <Box sx={{ display: 'flex', alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between', flexDirection: { xs: 'column', sm: 'row' }, gap: 1.2, px: { xs: 2.2, sm: 2.8 }, pt: { xs: 2.3, sm: 2.6 }, pb: 2 }}>
          <Box>
            <Typography id="product-instances-title" variant="h6" component="h2">
              Зарегистрированные экземпляры
            </Typography>
            <Typography color="text.secondary" sx={{ fontSize: '0.77rem', mt: 0.35 }}>
              Каждый экземпляр учитывается отдельно, даже если модель совпадает. Нажмите на строку для подробной карточки.
            </Typography>
          </Box>
          <Chip label={`${instances.length} ${instances.length === 1 ? 'запись' : instances.length >= 2 && instances.length <= 4 ? 'записи' : 'записей'}`} sx={{ backgroundColor: '#F0F4F7', color: '#4C647A', border: '1px solid #E1E9F0' }} />
        </Box>
        {instances.length === 0 ? (
          <EmptyState
            icon={<Inventory2OutlinedIcon />}
            title="У этой модели пока нет экземпляров"
            description={
              product.is_archived
                ? 'Товар находится в архиве. Восстановите его, чтобы зарегистрировать первый купленный экземпляр.'
                : 'Зарегистрируйте первую покупку: укажите дату, срок гарантии и продавца — дата окончания и статус рассчитаются автоматически.'
            }
            action={
              product.is_archived ? (
                <Button variant="outlined" startIcon={<RestoreRoundedIcon />} onClick={handleArchiveToggle}>
                  Восстановить товар
                </Button>
              ) : (
                <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={openRegister}>
                  Зарегистрировать экземпляр
                </Button>
              )
            }
          />
        ) : (
          <TableContainer className="nice-scrollbar" sx={{ overflowX: 'auto' }}>
            <Table sx={{ minWidth: 1040 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Серийный номер</TableCell>
                  <TableCell>Дата покупки</TableCell>
                  <TableCell>Гарантия до</TableCell>
                  <TableCell>Осталось</TableCell>
                  <TableCell>Статус</TableCell>
                  <TableCell>Продавец</TableCell>
                  <TableCell>Стоимость</TableCell>
                  <TableCell align="right">Действия</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {instances.map((item) => {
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
                      sx={{ cursor: 'pointer', '& td:first-of-type': { borderLeft: `3px solid ${style.solid}` }, '&:focus-visible': { outline: '2px solid #42B8A5', outlineOffset: -2 } }}
                    >
                      <TableCell>
                        <Typography className="mono" sx={{ fontSize: '0.79rem', fontWeight: 700 }}>{item.serial_number || 'Не указан'}</Typography>
                        <Typography sx={{ fontSize: '0.68rem', color: 'text.secondary', mt: 0.15 }}>Экземпляр №{item.id}</Typography>
                      </TableCell>
                      <TableCell><Typography className="mono" sx={{ fontSize: '0.8rem', fontWeight: 650 }}>{formatDate(item.purchase_date)}</Typography></TableCell>
                      <TableCell><Typography className="mono" sx={{ fontSize: '0.8rem', fontWeight: 750 }}>{formatDate(item.warranty_end_date)}</Typography></TableCell>
                      <TableCell><Typography sx={{ fontSize: '0.78rem', fontWeight: 700, color: style.color, whiteSpace: 'nowrap' }}>{item.days_remaining >= 0 ? shortDaysText(item.days_remaining) : daysText(item.days_remaining)}</Typography></TableCell>
                      <TableCell><StatusChip status={item.status} /></TableCell>
                      <TableCell><Typography sx={{ fontSize: '0.78rem' }}>{item.seller}</Typography></TableCell>
                      <TableCell><Typography className="mono" sx={{ fontSize: '0.79rem', fontWeight: 700, whiteSpace: 'nowrap' }}>{item.price_cents === null ? 'Не указана' : formatMoney(item.price_cents)}</Typography></TableCell>
                      <TableCell align="right">
                        <IconButton
                          size="small"
                          aria-label={`Открыть экземпляр ${item.id}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            setDetailId(item.id);
                          }}
                        >
                          <VisibilityOutlinedIcon sx={{ fontSize: 19 }} />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>

      <ProductDialog
        open={editProductOpen}
        product={product}
        categories={categories}
        onClose={() => setEditProductOpen(false)}
        onSaved={reload}
      />
      <InstanceDialog
        open={instanceDialog.open}
        instance={instanceDialog.instance}
        initialProductId={product.id}
        todayISO={meta.today}
        onClose={() => setInstanceDialog({ open: false, instance: null })}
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
          setInstanceDialog({ open: true, instance: item });
        }}
        onDelete={(item) => {
          setDetailId(null);
          setDeleteInstanceTarget(item);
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
        open={deleteProductOpen}
        title="Удалить товар из каталога?"
        description={`Товар «${product.name}» будет удалён без возможности восстановления. У него нет зарегистрированных экземпляров.`}
        confirmLabel="Удалить товар"
        loading={busyAction === 'delete-product'}
        onClose={() => setDeleteProductOpen(false)}
        onConfirm={handleDeleteProduct}
      />
      <ConfirmDialog
        open={Boolean(deleteInstanceTarget)}
        title="Удалить экземпляр из учёта?"
        description={
          deleteInstanceTarget
            ? `Экземпляр «${deleteInstanceTarget.product_name}»${deleteInstanceTarget.serial_number ? ` (серийный номер ${deleteInstanceTarget.serial_number})` : ''} будет удалён без возможности восстановления.${deleteInstanceTarget.appeals_count > 0 ? ` Вместе с ним будут удалены его гарантийные обращения: ${deleteInstanceTarget.appeals_count}.` : ''}`
            : ''
        }
        confirmLabel="Удалить экземпляр"
        loading={busyAction === 'delete-instance'}
        onClose={() => setDeleteInstanceTarget(null)}
        onConfirm={handleDeleteInstance}
      />
    </Box>
  );
}
