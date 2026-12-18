const MONTHS = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];

const WEEKDAYS = [
  'воскресенье',
  'понедельник',
  'вторник',
  'среда',
  'четверг',
  'пятница',
  'суббота',
];

function dateParts(iso) {
  if (typeof iso !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

export function formatDate(iso, { long = false } = {}) {
  const parts = dateParts(iso);
  if (!parts) return '—';
  if (long) {
    return `${String(parts.day).padStart(2, '0')} ${MONTHS[parts.month - 1]} ${parts.year} г.`;
  }
  return `${String(parts.day).padStart(2, '0')}.${String(parts.month).padStart(2, '0')}.${parts.year}`;
}

export function formatDateWeekday(iso) {
  const parts = dateParts(iso);
  if (!parts) return '';
  const date = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
  return `${WEEKDAYS[date.getUTCDay()]}, ${parts.day} ${MONTHS[parts.month - 1]}`;
}

export function formatMoney(cents) {
  if (cents === null || cents === undefined) return '—';
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export function formatPercent(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return '0,00 %';
  return `${number.toFixed(2).replace('.', ',')} %`;
}

export function pluralize(count, forms) {
  const absolute = Math.abs(Number(count));
  const mod10 = absolute % 10;
  const mod100 = absolute % 100;
  if (mod10 === 1 && mod100 !== 11) return forms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1];
  return forms[2];
}

export function daysText(days) {
  const number = Number(days);
  if (!Number.isFinite(number)) return '—';
  const forms = ['день', 'дня', 'дней'];
  if (number < 0) {
    const overdue = Math.abs(number);
    return `просрочено на ${overdue} ${pluralize(overdue, forms)}`;
  }
  if (number === 0) return 'истекает сегодня';
  return `${number} ${pluralize(number, forms)}`;
}

export function shortDaysText(days) {
  const number = Number(days);
  if (!Number.isFinite(number)) return '—';
  const forms = ['день', 'дня', 'дней'];
  if (number < 0) return `−${Math.abs(number)} ${pluralize(Math.abs(number), forms)}`;
  if (number === 0) return '0 дней';
  return `${number} ${pluralize(number, forms)}`;
}

export function addMonthsClamped(iso, months) {
  const parts = dateParts(iso);
  if (!parts || !Number.isInteger(months) || months <= 0) return null;
  const monthIndex = parts.year * 12 + (parts.month - 1) + months;
  const year = Math.floor(monthIndex / 12);
  const monthIndexInYear = monthIndex % 12;
  if (year < 1 || year > 9999) return null;
  const lastDay = new Date(Date.UTC(year, monthIndexInYear + 1, 0)).getUTCDate();
  const day = Math.min(parts.day, lastDay);
  return `${String(year).padStart(4, '0')}-${String(monthIndexInYear + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function daysBetween(fromISO, toISO) {
  const from = dateParts(fromISO);
  const to = dateParts(toISO);
  if (!from || !to) return null;
  const fromTime = Date.UTC(from.year, from.month - 1, from.day);
  const toTime = Date.UTC(to.year, to.month - 1, to.day);
  return Math.round((toTime - fromTime) / 86400000);
}

export function previewWarranty(purchaseDate, months, todayISO) {
  const end = addMonthsClamped(purchaseDate, months);
  if (!end || !dateParts(todayISO)) return null;
  const days = daysBetween(todayISO, end);
  const status = days < 0 ? 'expired' : days <= 30 ? 'expiring' : 'active';
  return { endDate: end, daysRemaining: days, status };
}

export function truncateText(text, max = 90) {
  if (!text) return '';
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

export function shortenLabel(text, max = 22) {
  if (!text) return '';
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

export function normalizeMoneyInput(value) {
  if (value === null || value === undefined) return '';
  return String(value).trim().replace(/\s+/g, '').replace(',', '.');
}

export function isMoneyInputValid(value) {
  const normalized = normalizeMoneyInput(value);
  if (!normalized) return true;
  return /^\d+(\.\d{1,2})?$/.test(normalized);
}
