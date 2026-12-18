export const WARRANTY_STATUS = {
  active: {
    label: 'Действующая',
    color: '#0B7768',
    background: '#E5F5F0',
    border: '#B9E7DA',
    solid: '#0E8A78',
    soft: '#F3FBF8',
  },
  expiring: {
    label: 'Истекает',
    color: '#A85A08',
    background: '#FFF1D6',
    border: '#F5D699',
    solid: '#E59A20',
    soft: '#FFFAEF',
  },
  expired: {
    label: 'Истекла',
    color: '#B42345',
    background: '#FFE7EE',
    border: '#F5BCCB',
    solid: '#D54668',
    soft: '#FFF6F8',
  },
};

export const APPEAL_STATUS = {
  new: {
    label: 'Новое',
    color: '#1D4ED8',
    background: '#E8F0FF',
    border: '#BFD3FF',
    solid: '#3B6EE8',
    soft: '#F4F7FF',
  },
  in_review: {
    label: 'На рассмотрении',
    color: '#8A4B08',
    background: '#FFF1D6',
    border: '#F5D699',
    solid: '#D88A18',
    soft: '#FFFAEF',
  },
  satisfied: {
    label: 'Удовлетворено',
    color: '#0B7768',
    background: '#E5F5F0',
    border: '#B9E7DA',
    solid: '#0E8A78',
    soft: '#F3FBF8',
  },
  rejected: {
    label: 'Отклонено',
    color: '#B42345',
    background: '#FFE7EE',
    border: '#F5BCCB',
    solid: '#D54668',
    soft: '#FFF6F8',
  },
};

export const WARRANTY_ORDER = ['active', 'expiring', 'expired'];
export const APPEAL_ORDER = ['new', 'in_review', 'satisfied', 'rejected'];

export const WARRANTY_DESCRIPTIONS = {
  active: 'До окончания гарантии более 30 дней',
  expiring: 'До окончания осталось от 0 до 30 дней',
  expired: 'Срок гарантии уже завершился',
};

export const ATTENTION_REASON = {
  warranty_expiring: {
    label: 'Истекает гарантия',
    color: '#A85A08',
    background: '#FFF1D6',
    border: '#F5D699',
  },
  open_appeals: {
    label: 'Открытые обращения',
    color: '#1D4ED8',
    background: '#E8F0FF',
    border: '#BFD3FF',
  },
};

export const EXPIRING_WINDOW_DAYS = 30;
