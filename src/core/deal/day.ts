// Calendar days as "2026-12-22" texts: what people write down ("bought on the 3rd"), the same in every time zone.
// Pure TS.
import { formatDate, getRegion, type Region } from '../region';

const pad = (n: number) => String(n).padStart(2, '0');
export const dayOf = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = (now = new Date()): string => dayOf(now);

const parts = (day: string) => day.split('-').map(Number) as [number, number, number];
/** Noon that day, so changing the clocks never lands on the day before. */
export const dateOf = (day: string): Date => {
  const [y, m, d] = parts(day);
  return new Date(y, m - 1, d, 12);
};

/** Whole days from one day to another (0 on the same day). */
export function daysBetween(from: string, to: string): number {
  const utc = (day: string) => {
    const [y, m, d] = parts(day);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((utc(to) - utc(from)) / 86_400_000);
}

export const formatDay = (day: string, region: Region = getRegion()): string => formatDate(dateOf(day).getTime(), region);

export const MONTH_LABELS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;
/** Monday first. */
export const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

/** The month as rows of 7 days (null = another month's). `sundayFirst`: the way calendars look in the US. */
export function monthGrid(year: number, month: number, sundayFirst = false): (string | null)[][] {
  const first = new Date(year, month, 1, 12);
  const lead = sundayFirst ? first.getDay() : (first.getDay() + 6) % 7;
  const count = new Date(year, month + 1, 0, 12).getDate();
  const cells: (string | null)[] = Array.from({ length: lead }, () => null);
  for (let d = 1; d <= count; d++) cells.push(`${year}-${pad(month + 1)}-${pad(d)}`);
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
}
