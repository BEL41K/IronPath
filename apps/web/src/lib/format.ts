import { format, formatDistanceToNowStrict, isToday, isYesterday, parseISO } from 'date-fns';
import { ru } from 'date-fns/locale';
import type { RecordType } from '@/generated/graphql';

const number1 = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });
const number0 = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });

export function formatNumber(value: number, fractionDigits: 0 | 1 = 1): string {
  return (fractionDigits === 0 ? number0 : number1).format(value);
}

export function formatWeight(kg: number): string {
  return `${number1.format(kg)} кг`;
}

/** Volume: kilograms below 10 t, tonnes above (keeps cards narrow on phones). */
export function formatVolume(kg: number): string {
  if (kg >= 10_000) return `${number1.format(kg / 1000)} т`;
  return `${number0.format(kg)} кг`;
}

export function formatRecordValue(type: RecordType, value: number, reps?: number | null): string {
  if (type === 'MAX_REPS') return `${number0.format(value)} повт.`;
  if (type === 'SESSION_VOLUME') return formatVolume(value);
  if (type === 'MAX_WEIGHT' && reps) return `${formatWeight(value)} × ${reps}`;
  return formatWeight(value);
}

/** 3725 → "1 ч 02 мин", 540 → "9 мин". */
export function formatDuration(totalSeconds: number): string {
  const minutes = Math.max(0, Math.round(totalSeconds / 60));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} мин`;
  return `${h} ч ${String(m).padStart(2, '0')} мин`;
}

/** Stopwatch: 65 → "1:05", 3725 → "1:02:05". */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}

export function formatDate(iso: string, pattern = 'd MMMM yyyy'): string {
  return format(parseISO(iso), pattern, { locale: ru });
}

/** "Сегодня, 18:30" / "Вчера, 09:10" / "5 декабря, 18:30". */
export function formatDateTimeHuman(iso: string): string {
  const date = parseISO(iso);
  const time = format(date, 'HH:mm');
  if (isToday(date)) return `Сегодня, ${time}`;
  if (isYesterday(date)) return `Вчера, ${time}`;
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return format(date, sameYear ? 'd MMMM, HH:mm' : 'd MMMM yyyy, HH:mm', { locale: ru });
}

export function formatRelative(iso: string): string {
  return formatDistanceToNowStrict(parseISO(iso), { locale: ru, addSuffix: true });
}

/** `Date` scalar: local calendar day as YYYY-MM-DD. */
export function toDateScalar(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

/** Russian plural: plural(5, ['тренировка', 'тренировки', 'тренировок']). */
export function plural(n: number, forms: readonly [string, string, string]): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return forms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1];
  return forms[2];
}

/** Parses user input like "82,5" or "82.5"; returns null for empty/invalid. */
export function parseDecimal(raw: string): number | null {
  const normalized = raw.trim().replace(',', '.');
  if (normalized === '') return null;
  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}
