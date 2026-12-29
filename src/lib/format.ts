import type { EventStatus } from './types';

export const STATUS_META: Record<EventStatus, { label: string; className: string; hint: string }> = {
  ANNOUNCED: {
    label: 'Anunciado',
    className: 'status-announced',
    hint: 'Fecha confirmada, boletos aún no disponibles.',
  },
  PRESALE: {
    label: 'Preventa',
    className: 'status-presale',
    hint: 'Hay preventa disponible o próximamente.',
  },
  ON_SALE: {
    label: 'En venta',
    className: 'status-on-sale',
    hint: 'Boletos disponibles a la venta.',
  },
  SOLD_OUT: {
    label: 'Agotado',
    className: 'status-sold-out',
    hint: 'Las entradas se agotaron.',
  },
  CANCELLED: {
    label: 'Cancelado',
    className: 'status-cancelled',
    hint: 'Este evento fue cancelado.',
  },
  PAST: {
    label: 'Finalizado',
    className: 'status-past',
    hint: 'Este evento ya ocurrió.',
  },
};

export function statusMeta(status: EventStatus) {
  return STATUS_META[status] ?? { label: status, className: 'status-past', hint: '' };
}

export const LATAM_COUNTRIES = [
  { code: 'AR', name: 'Argentina' },
  { code: 'BO', name: 'Bolivia' },
  { code: 'BR', name: 'Brasil' },
  { code: 'CL', name: 'Chile' },
  { code: 'CO', name: 'Colombia' },
  { code: 'CR', name: 'Costa Rica' },
  { code: 'CU', name: 'Cuba' },
  { code: 'DO', name: 'República Dominicana' },
  { code: 'EC', name: 'Ecuador' },
  { code: 'SV', name: 'El Salvador' },
  { code: 'GT', name: 'Guatemala' },
  { code: 'HN', name: 'Honduras' },
  { code: 'MX', name: 'México' },
  { code: 'NI', name: 'Nicaragua' },
  { code: 'PA', name: 'Panamá' },
  { code: 'PY', name: 'Paraguay' },
  { code: 'PE', name: 'Perú' },
  { code: 'PR', name: 'Puerto Rico' },
  { code: 'UY', name: 'Uruguay' },
  { code: 'VE', name: 'Venezuela' },
] as const;

const COUNTRY_NAMES: Record<string, string> = {
  AR: 'Argentina',
  BO: 'Bolivia',
  BR: 'Brasil',
  CL: 'Chile',
  CO: 'Colombia',
  CR: 'Costa Rica',
  CU: 'Cuba',
  DO: 'República Dominicana',
  EC: 'Ecuador',
  SV: 'El Salvador',
  GT: 'Guatemala',
  HN: 'Honduras',
  MX: 'México',
  NI: 'Nicaragua',
  PA: 'Panamá',
  PY: 'Paraguay',
  PE: 'Perú',
  PR: 'Puerto Rico',
  UY: 'Uruguay',
  VE: 'Venezuela',
};

export function countryName(code: string | null | undefined): string {
  if (!code) return 'Latinoamérica';
  const upper = code.toUpperCase();
  if (COUNTRY_NAMES[upper]) return COUNTRY_NAMES[upper];
  try {
    const display = new Intl.DisplayNames(['es'], { type: 'region' });
    return display.of(upper) || upper;
  } catch {
    return upper;
  }
}

export function safeTimezone(timezone: string | null | undefined): string {
  if (!timezone) return 'UTC';
  try {
    new Intl.DateTimeFormat('es-BO', { timeZone: timezone }).format(new Date());
    return timezone;
  } catch {
    return 'UTC';
  }
}

export interface DateParts {
  day: string;
  month: string;
  weekday: string;
  year: string;
  time: string;
  fullDate: string;
  fullDateTime: string;
}

export function getDateParts(iso: string | null | undefined, timezone?: string | null): DateParts {
  const fallback: DateParts = {
    day: '--',
    month: '---',
    weekday: '',
    year: '',
    time: '',
    fullDate: 'Fecha por confirmar',
    fullDateTime: 'Fecha por confirmar',
  };
  if (!iso) return fallback;

  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return fallback;

  const tz = safeTimezone(timezone);
  try {
    const formatter = new Intl.DateTimeFormat('es-BO', {
      timeZone: tz,
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
    const values: Record<string, string> = {};
    for (const part of formatter.formatToParts(date)) {
      if (part.type !== 'literal') values[part.type] = part.value;
    }
    const clean = (value: string) => value.replace(/\./g, '').trim();
    const day = values.day || fallback.day;
    const month = clean(values.month || '').toUpperCase();
    const weekday = clean(values.weekday || '').toUpperCase();
    const year = values.year || '';
    const time = `${values.hour || '00'}:${values.minute || '00'}`;
    const fullDate = `${weekday.charAt(0)}${weekday.slice(1).toLowerCase()} ${Number(day)} ${month.toLowerCase()} ${year}`.trim();
    return {
      day,
      month,
      weekday,
      year,
      time,
      fullDate,
      fullDateTime: `${fullDate} · ${time}`,
    };
  } catch {
    return fallback;
  }
}

export function formatDateTime(iso: string | null | undefined, timezone?: string | null): string {
  return getDateParts(iso, timezone).fullDateTime;
}

export function formatDate(iso: string | null | undefined, timezone?: string | null): string {
  return getDateParts(iso, timezone).fullDate;
}

export function formatDateTimeWithZone(iso: string | null | undefined, timezone?: string | null): string {
  const parts = getDateParts(iso, timezone);
  const tz = timezone ? safeTimezone(timezone) : 'UTC';
  return `${parts.fullDateTime} (${tz.replace('_', ' ')})`;
}

// Convierte un ISO a un valor para <input type="datetime-local"> en la zona horaria indicada.
export function toZonedInputValue(iso: string | null | undefined, timezone?: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: safeTimezone(timezone),
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
    const values: Record<string, string> = {};
    for (const part of formatter.formatToParts(date)) {
      if (part.type !== 'literal') values[part.type] = part.value;
    }
    return `${values.year}-${values.month}-${values.day}T${values.hour}:${values.minute}`;
  } catch {
    return '';
  }
}

function timeZoneOffsetMs(date: Date, timezone: string): number {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const values: Record<string, number> = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== 'literal') values[part.type] = Number(part.value);
  }
  const asUTC = Date.UTC(
    values.year,
    values.month - 1,
    values.day,
    values.hour,
    values.minute,
    values.second,
  );
  return asUTC - date.getTime();
}

// Interpreta un valor de <input type="datetime-local"> como hora local de la zona indicada y devuelve ISO UTC.
export function fromZonedInputValue(value: string, timezone?: string | null): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const guess = Date.UTC(year, month - 1, day, hour, minute, 0);
  const tz = safeTimezone(timezone);

  try {
    let offset = timeZoneOffsetMs(new Date(guess), tz);
    let timestamp = guess - offset;
    // Segunda pasada para ajustar cambios de horario de verano.
    offset = timeZoneOffsetMs(new Date(timestamp), tz);
    timestamp = guess - offset;
    const result = new Date(timestamp);
    return Number.isNaN(result.getTime()) ? null : result.toISOString();
  } catch {
    return null;
  }
}

export function formatMoney(amount: string | number | null | undefined, currency = 'BOB'): string {
  if (amount === null || amount === undefined || amount === '') return 'Por confirmar';
  const numeric = typeof amount === 'number' ? amount : Number(amount);
  if (!Number.isFinite(numeric)) return `${currency} ${amount}`;
  try {
    return new Intl.NumberFormat('es-BO', {
      style: 'currency',
      currency: currency || 'BOB',
      currencyDisplay: 'code',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(numeric);
  } catch {
    return `${currency} ${numeric.toFixed(2)}`;
  }
}

export function initialOf(value: string | null | undefined): string {
  const trimmed = (value || '').trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : '♪';
}

export function mapsSearchURL(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function buildQuery(
  base: Record<string, string>,
  overrides: Record<string, string | number | null | undefined>,
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(base)) {
    if (value) params.set(key, value);
  }
  for (const [key, value] of Object.entries(overrides)) {
    if (value === null || value === undefined || value === '') params.delete(key);
    else params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}

export function eventReportTypeLabel(type: string): string {
  switch (type) {
    case 'new_event':
      return 'Concierto nuevo';
    case 'price_update':
      return 'Actualización de precios';
    case 'sold_out':
      return 'Entradas agotadas';
    case 'correction':
      return 'Corrección de datos';
    default:
      return type;
  }
}

export function reportStatusLabel(status: string): string {
  switch (status) {
    case 'pending':
      return 'Pendiente';
    case 'approved':
      return 'Aprobado';
    case 'rejected':
      return 'Rechazado';
    default:
      return status;
  }
}
