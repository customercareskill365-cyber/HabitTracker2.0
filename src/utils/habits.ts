import type {
  Habit,
  HabitColorId,
  HabitIconId,
  HabitLogs,
  HabitTimeOfDay,
} from '../types/habit.ts';
import { addDays, getTodayKey, getWeekDays } from './dates.ts';

export interface ColorTheme {
  id: HabitColorId;
  label: string;
  bgSoft: string;
  text: string;
  solid: string;
  border: string;
  ring: string;
  dot: string;
}

export const HABIT_COLORS: Record<HabitColorId, ColorTheme> = {
  sky: {
    id: 'sky',
    label: 'Sky',
    bgSoft: 'bg-primary-container/15 dark:bg-primary-container/20',
    text: 'text-primary',
    solid: 'bg-primary-container hover:bg-primary text-on-primary-container hover:text-on-primary',
    border: 'border-primary-container',
    ring: 'ring-primary/50',
    dot: 'bg-primary-container',
  },
  teal: {
    id: 'teal',
    label: 'Cyan',
    bgSoft: 'bg-secondary-container/15 dark:bg-secondary-container/20',
    text: 'text-secondary',
    solid:
      'bg-secondary-container hover:bg-secondary text-on-secondary-container hover:text-on-secondary',
    border: 'border-secondary-container',
    ring: 'ring-secondary/50',
    dot: 'bg-secondary-container',
  },
  indigo: {
    id: 'indigo',
    label: 'Indigo',
    bgSoft: 'bg-indigo-500/15 dark:bg-indigo-400/20',
    text: 'text-indigo-700 dark:text-indigo-300',
    solid: 'bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-400 dark:hover:bg-indigo-300 text-white dark:text-slate-950',
    border: 'border-indigo-500 dark:border-indigo-400',
    ring: 'ring-indigo-500/50',
    dot: 'bg-indigo-500 dark:bg-indigo-400',
  },
  emerald: {
    id: 'emerald',
    label: 'Emerald',
    bgSoft: 'bg-emerald-500/15 dark:bg-emerald-400/20',
    text: 'text-emerald-700 dark:text-emerald-300',
    solid: 'bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-400 dark:hover:bg-emerald-300 text-white dark:text-slate-950',
    border: 'border-emerald-500 dark:border-emerald-400',
    ring: 'ring-emerald-500/50',
    dot: 'bg-emerald-500 dark:bg-emerald-400',
  },
  coral: {
    id: 'coral',
    label: 'Coral',
    bgSoft: 'bg-orange-500/15 dark:bg-orange-400/20',
    text: 'text-orange-700 dark:text-orange-300',
    solid: 'bg-orange-600 hover:bg-orange-700 dark:bg-orange-400 dark:hover:bg-orange-300 text-white dark:text-slate-950',
    border: 'border-orange-500 dark:border-orange-400',
    ring: 'ring-orange-500/50',
    dot: 'bg-orange-500 dark:bg-orange-400',
  },
  amber: {
    id: 'amber',
    label: 'Amber',
    bgSoft: 'bg-amber-500/15 dark:bg-amber-400/20',
    text: 'text-amber-800 dark:text-amber-300',
    solid: 'bg-amber-500 hover:bg-amber-600 dark:bg-amber-400 dark:hover:bg-amber-300 text-slate-950',
    border: 'border-amber-500 dark:border-amber-400',
    ring: 'ring-amber-500/50',
    dot: 'bg-amber-500 dark:bg-amber-400',
  },
  rose: {
    id: 'rose',
    label: 'Rose',
    bgSoft: 'bg-rose-500/15 dark:bg-rose-400/20',
    text: 'text-rose-700 dark:text-rose-300',
    solid: 'bg-rose-600 hover:bg-rose-700 dark:bg-rose-400 dark:hover:bg-rose-300 text-white dark:text-slate-950',
    border: 'border-rose-500 dark:border-rose-400',
    ring: 'ring-rose-500/50',
    dot: 'bg-rose-500 dark:bg-rose-400',
  },
  lime: {
    id: 'lime',
    label: 'Lime',
    bgSoft: 'bg-lime-500/15 dark:bg-lime-400/20',
    text: 'text-lime-800 dark:text-lime-300',
    solid: 'bg-lime-500 hover:bg-lime-600 dark:bg-lime-400 dark:hover:bg-lime-300 text-slate-950',
    border: 'border-lime-500 dark:border-lime-400',
    ring: 'ring-lime-500/50',
    dot: 'bg-lime-500 dark:bg-lime-400',
  },
};

export const HABIT_ICON_IDS: HabitIconId[] = [
  'flame',
  'droplets',
  'book',
  'dumbbell',
  'moon',
  'sun',
  'heart',
  'code',
  'music',
  'leaf',
  'coffee',
  'sparkles',
  'target',
  'zap',
  'brain',
  'footprints',
];

export interface TimeOfDayOption {
  id: HabitTimeOfDay;
  label: string;
}

export const TIME_OF_DAY_OPTIONS: readonly TimeOfDayOption[] = [
  { id: 'morning', label: 'Morning' },
  { id: 'afternoon', label: 'Afternoon' },
  { id: 'evening', label: 'Evening' },
  { id: 'night', label: 'Night' },
  { id: 'all-day', label: 'All Day' },
];

const TIME_OF_DAY_LABEL_MAP: Record<HabitTimeOfDay, string> = {
  morning: 'Morning',
  afternoon: 'Afternoon',
  evening: 'Evening',
  night: 'Night',
  'all-day': 'All Day',
};

export function getTimeOfDayLabel(timeOfDay?: HabitTimeOfDay): string {
  if (!timeOfDay || !hasOwn(TIME_OF_DAY_LABEL_MAP, timeOfDay)) {
    return TIME_OF_DAY_LABEL_MAP['all-day'];
  }
  return TIME_OF_DAY_LABEL_MAP[timeOfDay];
}

/** Own-property check so habit ids like "toString" never match inherited Object.prototype members. */
export function hasOwn(obj: object | null | undefined, key: string): boolean {
  return obj != null && Object.prototype.hasOwnProperty.call(obj, key);
}

/** True only when the day bucket has an own `true` entry for `habitId`. */
function isCheckedIn(dayMap: Record<string, boolean> | undefined, habitId: string): boolean {
  return hasOwn(dayMap, habitId) && dayMap![habitId] === true;
}

/** Clamps a weekly target to an integer in 1..7 (non-finite values fall back to 7). */
export function clampWeeklyTarget(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 7;
  return Math.max(1, Math.min(7, Math.round(raw)));
}

export interface HabitStats {
  currentStreak: number;
  bestStreak: number;
  totalCompletions: number;
  weeklyCompletions: number;
  completionRate30d: number;
}

export interface WeeklyConsistency {
  completed: number;
  target: number;
  percentage: number;
}

export interface TopStreakHabit {
  habit: Habit;
  stats: HabitStats;
}

export interface HabitTrailDay {
  dateKey: string;
  completed: boolean;
  isEndDay: boolean;
}

export function isHabitCompleted(logs: HabitLogs, dateKey: string, habitId: string): boolean {
  return hasOwn(logs, dateKey) && isCheckedIn(logs[dateKey], habitId);
}

export function calculateHabitStats(
  habit: Habit,
  logs: HabitLogs,
  weekStartsOn: 0 | 1 = 1,
  todayKey: string = getTodayKey(),
  referenceDateKey?: string,
): HabitStats {
  // Collect all completed dateKeys for this habit up to todayKey (never future dates)
  const completedDates = new Set<string>();
  for (const [dateKey, dayMap] of Object.entries(logs)) {
    if (dateKey <= todayKey && isCheckedIn(dayMap, habit.id)) {
      completedDates.add(dateKey);
    }
  }

  // Current streak: consecutive days ending today (or yesterday if today isn't checked yet)
  let currentStreak = 0;
  let cursor = completedDates.has(todayKey) ? todayKey : addDays(todayKey, -1);
  while (completedDates.has(cursor)) {
    currentStreak++;
    cursor = addDays(cursor, -1);
  }

  // Best streak across all logged history
  const sortedDates = Array.from(completedDates).sort();
  let bestStreak = 0;
  let run = 0;
  let prevDate: string | null = null;
  for (const d of sortedDates) {
    if (prevDate && addDays(prevDate, 1) === d) {
      run++;
    } else {
      run = 1;
    }
    if (run > bestStreak) bestStreak = run;
    prevDate = d;
  }

  // Weekly completions anchored to referenceDateKey (defaults to todayKey for 4-arg callers)
  const weekAnchor = referenceDateKey ?? todayKey;
  const weekDays = getWeekDays(weekAnchor, weekStartsOn);
  const weeklyCompletions = weekDays.filter((d) => completedDates.has(d)).length;

  // 30-day completion rate
  let completed30 = 0;
  for (let i = 0; i < 30; i++) {
    const d = addDays(todayKey, -i);
    if (completedDates.has(d)) completed30++;
  }
  const completionRate30d = Math.round((completed30 / 30) * 100);

  return {
    currentStreak,
    bestStreak,
    totalCompletions: completedDates.size,
    weeklyCompletions,
    completionRate30d,
  };
}

/**
 * Counts consecutive calendar days (ending today, or yesterday if today has no check-ins yet)
 * on which at least one active (non-archived) habit was completed.
 */
export function calculateDailyMomentumStreak(
  habits: Habit[],
  logs: HabitLogs,
  todayKey: string = getTodayKey(),
): number {
  const activeIds = new Set(habits.filter((h) => !h.archived).map((h) => h.id));
  if (activeIds.size === 0) return 0;

  const activeDays = new Set<string>();
  for (const [dateKey, dayMap] of Object.entries(logs)) {
    if (dateKey > todayKey || !dayMap) continue;
    for (const [habitId, done] of Object.entries(dayMap)) {
      if (done === true && activeIds.has(habitId)) {
        activeDays.add(dateKey);
        break;
      }
    }
  }

  let streak = 0;
  let cursor = activeDays.has(todayKey) ? todayKey : addDays(todayKey, -1);
  while (activeDays.has(cursor)) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/**
 * Computes weekly consistency across active habits for the given `weekDays`,
 * strictly ignoring dates after `todayKey` and clamping percentage to 0..100.
 */
export function calculateWeeklyConsistency(
  habits: Habit[],
  logs: HabitLogs,
  weekDays: string[],
  todayKey: string = getTodayKey(),
): WeeklyConsistency {
  const activeHabits = habits.filter((h) => !h.archived);
  if (activeHabits.length === 0) {
    return { completed: 0, target: 0, percentage: 0 };
  }

  const target = activeHabits.reduce((sum, h) => sum + clampWeeklyTarget(h.targetDaysPerWeek), 0);

  let completed = 0;
  for (const dateKey of weekDays) {
    if (dateKey > todayKey) continue;
    if (!hasOwn(logs, dateKey)) continue;
    const dayMap = logs[dateKey];
    for (const h of activeHabits) {
      if (isCheckedIn(dayMap, h.id)) completed++;
    }
  }

  const percentage =
    target > 0 ? Math.max(0, Math.min(100, Math.round((completed / target) * 100))) : 0;

  return { completed, target, percentage };
}

/**
 * Returns the active habit with the highest active currentStreak (> 0),
 * deterministically tie-breaking by bestStreak desc, order asc, then id asc.
 */
export function getTopActiveStreakHabit(
  habits: Habit[],
  logs: HabitLogs,
  weekStartsOn: 0 | 1 = 1,
  todayKey: string = getTodayKey(),
): TopStreakHabit | null {
  let top: TopStreakHabit | null = null;

  for (const habit of habits) {
    if (habit.archived) continue;
    const stats = calculateHabitStats(habit, logs, weekStartsOn, todayKey);
    if (stats.currentStreak <= 0) continue;

    if (!top) {
      top = { habit, stats };
      continue;
    }

    const betterCurrent = stats.currentStreak > top.stats.currentStreak;
    const tiedCurrent = stats.currentStreak === top.stats.currentStreak;
    const betterBest = stats.bestStreak > top.stats.bestStreak;
    const tiedBest = stats.bestStreak === top.stats.bestStreak;
    const betterOrder = habit.order < top.habit.order;
    const tiedOrder = habit.order === top.habit.order;
    const betterId = habit.id < top.habit.id;

    if (
      betterCurrent ||
      (tiedCurrent && betterBest) ||
      (tiedCurrent && tiedBest && betterOrder) ||
      (tiedCurrent && tiedBest && tiedOrder && betterId)
    ) {
      top = { habit, stats };
    }
  }

  return top;
}

/**
 * Returns a 7-day completion trail ending on `endDateKey` ([endDateKey - 6 .. endDateKey]).
 */
export function getHabitWeekTrail(
  habitId: string,
  logs: HabitLogs,
  endDateKey: string,
): HabitTrailDay[] {
  const trail: HabitTrailDay[] = [];
  for (let offset = -6; offset <= 0; offset++) {
    const dateKey = addDays(endDateKey, offset);
    trail.push({
      dateKey,
      completed: isHabitCompleted(logs, dateKey, habitId),
      isEndDay: offset === 0,
    });
  }
  return trail;
}
