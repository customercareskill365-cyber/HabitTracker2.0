export type HabitColorId =
  | 'emerald'
  | 'coral'
  | 'sky'
  | 'amber'
  | 'rose'
  | 'teal'
  | 'indigo'
  | 'lime';

export type HabitIconId =
  | 'flame'
  | 'droplets'
  | 'book'
  | 'dumbbell'
  | 'moon'
  | 'sun'
  | 'heart'
  | 'code'
  | 'music'
  | 'leaf'
  | 'coffee'
  | 'sparkles'
  | 'target'
  | 'zap'
  | 'brain'
  | 'footprints';

export type HabitTimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night' | 'all-day';

export type HabitFilter = 'all' | 'remaining' | 'completed';

export interface Habit {
  id: string;
  name: string;
  description?: string;
  icon: HabitIconId;
  color: HabitColorId;
  /** Target days per week (1-7). Defaults to 7 (every day). */
  targetDaysPerWeek: number;
  /** Optional routine window; omitted in legacy v1 records and displayed as 'all-day'. */
  timeOfDay?: HabitTimeOfDay;
  order: number;
  archived: boolean;
  createdAt: string;
}

export interface HabitInput {
  name: string;
  description?: string;
  icon: HabitIconId;
  color: HabitColorId;
  targetDaysPerWeek: number;
  timeOfDay?: HabitTimeOfDay;
}

export interface SaveResult {
  ok: boolean;
  error?: string;
}

/**
 * Map of dateKey ("YYYY-MM-DD") -> { [habitId]: true }
 */
export type HabitLogs = Record<string, Record<string, boolean>>;

export type ThemeMode = 'light' | 'dark' | 'system';

export interface AppSettings {
  theme: ThemeMode;
  weekStartsOn: 0 | 1; // 0 = Sunday, 1 = Monday
  reminderEnabled: boolean;
  reminderTime: string; // "HH:mm"
  profileName?: string;
}

export interface GogigiData {
  version: number;
  habits: Habit[];
  logs: HabitLogs;
  settings: AppSettings;
}

export type ActiveTab = 'today' | 'streaks' | 'routines' | 'settings';
