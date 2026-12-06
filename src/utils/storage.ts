import type { AppSettings, GogigiData, Habit } from '../types/habit';

const STORAGE_KEY = 'gogigi_data_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  weekStartsOn: 1,
  reminderEnabled: false,
  reminderTime: '09:00',
};

export const DEFAULT_DATA: GogigiData = {
  version: 1,
  habits: [],
  logs: {},
  settings: DEFAULT_SETTINGS,
};

export const STARTER_HABITS: Omit<Habit, 'id' | 'order' | 'archived' | 'createdAt'>[] = [
  {
    name: 'Drink 2L Water',
    description: 'Stay hydrated throughout the day',
    icon: 'droplets',
    color: 'sky',
    targetDaysPerWeek: 7,
  },
  {
    name: 'Read 20 Minutes',
    description: 'Books, articles, or deep learning',
    icon: 'book',
    color: 'amber',
    targetDaysPerWeek: 7,
  },
  {
    name: 'Move & Exercise',
    description: '30 mins walk, run, or workout',
    icon: 'dumbbell',
    color: 'emerald',
    targetDaysPerWeek: 5,
  },
  {
    name: 'Sleep Before 11 PM',
    description: 'Consistent wind-down routine',
    icon: 'moon',
    color: 'indigo',
    targetDaysPerWeek: 7,
  },
];

export function loadGogigiData(): GogigiData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_DATA;
    const parsed = JSON.parse(raw) as Partial<GogigiData>;
    return {
      version: 1,
      habits: Array.isArray(parsed.habits) ? parsed.habits : [],
      logs: parsed.logs && typeof parsed.logs === 'object' ? parsed.logs : {},
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    return DEFAULT_DATA;
  }
}

export function saveGogigiData(data: GogigiData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error('Failed to save GOGIGI data:', err);
  }
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `hab_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function exportGogigiJson(data: GogigiData): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const today = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `gogigi-backup-${today}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseGogigiImport(jsonText: string): GogigiData {
  const parsed = JSON.parse(jsonText) as Partial<GogigiData>;
  if (!parsed || !Array.isArray(parsed.habits) || typeof parsed.logs !== 'object') {
    throw new Error('Invalid GOGIGI backup file format.');
  }
  return {
    version: 1,
    habits: parsed.habits,
    logs: parsed.logs ?? {},
    settings: {
      ...DEFAULT_SETTINGS,
      ...(parsed.settings ?? {}),
    },
  };
}
