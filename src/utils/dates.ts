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
