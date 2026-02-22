/**
 * Australian date utility functions.
 * All dates use dd/mm/yyyy format as standard in Australia.
 */

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

/** Parse dd/mm/yyyy string to a Date object (midnight local time). */
export function parseAUDate(dateStr: string): Date {
  const [day, month, year] = dateStr.split('/').map(Number);
  return new Date(year, month - 1, day);
}

/** Format Date to dd/mm/yyyy. */
export function formatAUDate(date: Date): string {
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const y = date.getFullYear();
  return `${d}/${m}/${y}`;
}

/** Get day-of-week name for a dd/mm/yyyy string. */
export function getDayName(dateStr: string): string {
  const date = parseAUDate(dateStr);
  return DAY_NAMES[date.getDay()];
}

/** Get numeric day of week (0=Sun, 6=Sat) from dd/mm/yyyy. */
export function getDayOfWeek(dateStr: string): number {
  return parseAUDate(dateStr).getDay();
}

/** Check if a dd/mm/yyyy is a Saturday. */
export function isSaturday(dateStr: string): boolean {
  return getDayOfWeek(dateStr) === 6;
}

/** Check if a dd/mm/yyyy is a Sunday. */
export function isSunday(dateStr: string): boolean {
  return getDayOfWeek(dateStr) === 0;
}

/** Check if a dd/mm/yyyy is Saturday or Sunday. */
export function isWeekend(dateStr: string): boolean {
  const day = getDayOfWeek(dateStr);
  return day === 0 || day === 6;
}

/** Check if a dd/mm/yyyy is a Friday. */
export function isFriday(dateStr: string): boolean {
  return getDayOfWeek(dateStr) === 5;
}

/** Check if a dd/mm/yyyy is a Monday. */
export function isMonday(dateStr: string): boolean {
  return getDayOfWeek(dateStr) === 1;
}

/**
 * Determine which week (1 or 2) a date falls in within a fortnightly pay period.
 * payPeriodStart is dd/mm/yyyy — the first day of the 14-day pay period.
 * Days 0-6 = week 1, days 7-13 = week 2.
 */
export function getWeekInPayPeriod(dateStr: string, payPeriodStart: string): 1 | 2 {
  const date = parseAUDate(dateStr);
  const start = parseAUDate(payPeriodStart);
  const diffMs = date.getTime() - start.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  return diffDays < 7 ? 1 : 2;
}

/** Convert decimal hours to HH:MM string (e.g. 14.5 → "14:30"). */
export function decimalToTime(decimal: number): string {
  const h = Math.floor(decimal);
  const m = Math.round((decimal - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Convert HH:MM string to decimal hours (e.g. "14:30" → 14.5). */
export function timeToDecimal(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h + m / 60;
}

/** Add N days to a dd/mm/yyyy string. */
export function addDays(dateStr: string, n: number): string {
  const date = parseAUDate(dateStr);
  date.setDate(date.getDate() + n);
  return formatAUDate(date);
}
