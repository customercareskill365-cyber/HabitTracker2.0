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

export interface Habit {
  id: string;
  name: string;
  description?: string;
  icon: HabitIconId;
  color: HabitColorId;
  /** Target days per week (1-7). Defaults to 7 (every day). */
  targetDaysPerWeek: number;
  order: number;
  archived: boolean;
  createdAt: string;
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
}

export interface GogigiData {
  version: number;
  habits: Habit[];
  logs: HabitLogs;
  settings: AppSettings;
}

export type ActiveTab = 'today' | 'calendar' | 'stats' | 'settings';
