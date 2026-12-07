const STITCH_WEEKDAYS_LONG = [
  'SUNDAY',
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
] as const;

const STITCH_WEEKDAYS_SHORT = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const;
const STITCH_WEEKDAYS_SINGLE = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;
const STITCH_MONTHS_SHORT = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
] as const;

export const DEFAULT_REMINDER_MINS = 9 * 60; // 09:00 (540 minutes)

/**
 * Formats a Date object as local "YYYY-MM-DD" without UTC timezone drift.
 */
export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function isValidDateKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  return toDateKey(parseDateKey(value)) === value;
}

export function getTodayKey(): string {
  return toDateKey(new Date());
}

export function addDays(dateKey: string, delta: number): string {
  const dt = parseDateKey(dateKey);
  dt.setDate(dt.getDate() + delta);
  return toDateKey(dt);
}

export function isFutureDate(dateKey: string, todayKey: string = getTodayKey()): boolean {
  return dateKey > todayKey;
}

/**
 * Returns the 7 dateKeys of the week containing `refDateKey`.
 */
export function getWeekDays(refDateKey: string, weekStartsOn: 0 | 1 = 1): string[] {
  const dt = parseDateKey(refDateKey);
  const day = dt.getDay(); // 0=Sun..6=Sat
  const diff = (day - weekStartsOn + 7) % 7;
  const start = new Date(dt);
  start.setDate(dt.getDate() - diff);

  const days: string[] = [];
  for (let i = 0; i < 7; i++) {
    const cur = new Date(start);
    cur.setDate(start.getDate() + i);
    days.push(toDateKey(cur));
  }
  return days;
}

export interface CalendarCell {
  dateKey: string;
  dayNumber: number;
  inCurrentMonth: boolean;
}

/**
 * Returns a 6-row (42-cell) or 5-row (35-cell) calendar grid for a given year & 0-indexed month.
 */
export function getMonthGrid(year: number, month: number, weekStartsOn: 0 | 1 = 1): CalendarCell[] {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startOffset = (firstDay.getDay() - weekStartsOn + 7) % 7;
  const totalDays = lastDay.getDate();

  const totalCells = Math.ceil((startOffset + totalDays) / 7) * 7;
  const cells: CalendarCell[] = [];

  for (let i = 0; i < totalCells; i++) {
    const dt = new Date(year, month, 1 - startOffset + i);
    cells.push({
      dateKey: toDateKey(dt),
      dayNumber: dt.getDate(),
      inCurrentMonth: dt.getMonth() === month,
    });
  }
  return cells;
}

export function getShortWeekdayNames(weekStartsOn: 0 | 1 = 1): string[] {
  const base = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  if (weekStartsOn === 0) return base;
  return [...base.slice(1), base[0]];
}

/**
 * e.g., "2026-12-06" -> "SUNDAY, DEC 6"
 */
export function formatStitchDateKicker(dateKey: string): string {
  const dt = parseDateKey(dateKey);
  return `${STITCH_WEEKDAYS_LONG[dt.getDay()]}, ${STITCH_MONTHS_SHORT[dt.getMonth()]} ${dt.getDate()}`;
}

/**
 * e.g., "2026-12-06" -> "SUN, DEC 6"
 */
export function formatStitchDateCompact(dateKey: string): string {
  const dt = parseDateKey(dateKey);
  return `${STITCH_WEEKDAYS_SHORT[dt.getDay()]}, ${STITCH_MONTHS_SHORT[dt.getMonth()]} ${dt.getDate()}`;
}

/**
 * weekStartsOn=1 -> ['MON'..'SUN']; weekStartsOn=0 -> ['SUN'..'SAT']
 */
export function getWeekdayAbbrev3(weekStartsOn: 0 | 1 = 1): string[] {
  if (weekStartsOn === 0) return [...STITCH_WEEKDAYS_SHORT];
  return [...STITCH_WEEKDAYS_SHORT.slice(1), STITCH_WEEKDAYS_SHORT[0]];
}

/**
 * weekStartsOn=1 -> ['M','T','W','T','F','S','S']; weekStartsOn=0 -> ['S','M','T','W','T','F','S']
 */
export function getWeekdayAbbrev1(weekStartsOn: 0 | 1 = 1): string[] {
  if (weekStartsOn === 0) return [...STITCH_WEEKDAYS_SINGLE];
  return [...STITCH_WEEKDAYS_SINGLE.slice(1), STITCH_WEEKDAYS_SINGLE[0]];
}

/**
 * Parses an "HH:mm" (or "H:mm") local reminder time into minutes since midnight (0..1439).
 * Properly handles midnight "00:xx" (returns 0..59) without falsy coercion to 09:00.
 * Falls back to DEFAULT_REMINDER_MINS (540 = 09:00) for invalid values.
 */
export function parseReminderTime(timeStr: string): number {
  if (typeof timeStr !== 'string') return DEFAULT_REMINDER_MINS;
  const match = /^(\d{1,2}):(\d{2})$/.exec(timeStr.trim());
  if (!match) return DEFAULT_REMINDER_MINS;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (
    !Number.isFinite(hours) ||
    !Number.isFinite(minutes) ||
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return DEFAULT_REMINDER_MINS;
  }
  return hours * 60 + minutes;
}

export function formatHeaderDate(dateKey: string, todayKey: string = getTodayKey()): string {
  if (dateKey === todayKey) return 'Today';
  if (dateKey === addDays(todayKey, -1)) return 'Yesterday';
  const dt = parseDateKey(dateKey);
  return dt.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function formatFullDate(dateKey: string): string {
  const dt = parseDateKey(dateKey);
  return dt.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatMonthYear(year: number, month: number): string {
  const dt = new Date(year, month, 1);
  return dt.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}
