import type { Habit, HabitColorId, HabitIconId, HabitLogs } from '../types/habit';
import { addDays, getTodayKey, getWeekDays } from './dates';

export interface ColorTheme {
  id: HabitColorId;
  label: string;
  bgSoft: string;
  text: string;
  solid: string;
  ring: string;
  dot: string;
}

export const HABIT_COLORS: Record<HabitColorId, ColorTheme> = {
  emerald: {
    id: 'emerald',
    label: 'Emerald',
    bgSoft: 'bg-emerald-500/12 dark:bg-emerald-500/20',
    text: 'text-emerald-600 dark:text-emerald-400',
    solid: 'bg-emerald-500 hover:bg-emerald-600 text-white',
    ring: 'ring-emerald-500/40',
    dot: 'bg-emerald-500',
  },
  coral: {
    id: 'coral',
    label: 'Coral',
    bgSoft: 'bg-orange-500/12 dark:bg-orange-500/20',
    text: 'text-orange-600 dark:text-orange-400',
    solid: 'bg-orange-500 hover:bg-orange-600 text-white',
    ring: 'ring-orange-500/40',
    dot: 'bg-orange-500',
  },
  sky: {
    id: 'sky',
    label: 'Sky',
    bgSoft: 'bg-sky-500/12 dark:bg-sky-500/20',
    text: 'text-sky-600 dark:text-sky-400',
    solid: 'bg-sky-500 hover:bg-sky-600 text-white',
    ring: 'ring-sky-500/40',
    dot: 'bg-sky-500',
  },
  amber: {
    id: 'amber',
    label: 'Amber',
    bgSoft: 'bg-amber-500/12 dark:bg-amber-500/20',
    text: 'text-amber-600 dark:text-amber-400',
    solid: 'bg-amber-500 hover:bg-amber-600 text-white',
    ring: 'ring-amber-500/40',
    dot: 'bg-amber-500',
  },
  rose: {
    id: 'rose',
    label: 'Rose',
    bgSoft: 'bg-rose-500/12 dark:bg-rose-500/20',
    text: 'text-rose-600 dark:text-rose-400',
    solid: 'bg-rose-500 hover:bg-rose-600 text-white',
    ring: 'ring-rose-500/40',
    dot: 'bg-rose-500',
  },
  teal: {
    id: 'teal',
    label: 'Teal',
    bgSoft: 'bg-teal-500/12 dark:bg-teal-500/20',
    text: 'text-teal-600 dark:text-teal-400',
    solid: 'bg-teal-500 hover:bg-teal-600 text-white',
    ring: 'ring-teal-500/40',
    dot: 'bg-teal-500',
  },
  indigo: {
    id: 'indigo',
    label: 'Indigo',
    bgSoft: 'bg-indigo-500/12 dark:bg-indigo-500/20',
    text: 'text-indigo-600 dark:text-indigo-400',
    solid: 'bg-indigo-500 hover:bg-indigo-600 text-white',
    ring: 'ring-indigo-500/40',
    dot: 'bg-indigo-500',
  },
  lime: {
    id: 'lime',
    label: 'Lime',
    bgSoft: 'bg-lime-500/15 dark:bg-lime-500/20',
    text: 'text-lime-700 dark:text-lime-400',
    solid: 'bg-lime-500 hover:bg-lime-600 text-slate-950',
    ring: 'ring-lime-500/40',
    dot: 'bg-lime-500',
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

export interface HabitStats {
  currentStreak: number;
  bestStreak: number;
  totalCompletions: number;
  weeklyCompletions: number;
  completionRate30d: number;
}

export function isHabitCompleted(logs: HabitLogs, dateKey: string, habitId: string): boolean {
  return Boolean(logs[dateKey]?.[habitId]);
}

export function calculateHabitStats(
  habit: Habit,
  logs: HabitLogs,
  weekStartsOn: 0 | 1 = 1,
  todayKey: string = getTodayKey(),
): HabitStats {
  // Collect all completed dateKeys for this habit
  const completedDates = new Set<string>();
  for (const [dateKey, dayMap] of Object.entries(logs)) {
    if (dayMap?.[habit.id] && dateKey <= todayKey) {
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

  // Weekly completions (in the current week containing todayKey)
  const weekDays = getWeekDays(todayKey, weekStartsOn);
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
