import type {
  AppSettings,
  GogigiData,
  Habit,
  HabitColorId,
  HabitIconId,
  HabitLogs,
  HabitTimeOfDay,
  SaveResult,
  ThemeMode,
} from '../types/habit.ts';
import { addDays, getTodayKey, isValidDateKey } from './dates.ts';
import {
  clampWeeklyTarget,
  HABIT_COLORS,
  HABIT_ICON_IDS,
  inferHabitIconFromName,
  TIME_OF_DAY_OPTIONS,
} from './habits.ts';

export const STORAGE_KEY = 'gogigi_data_v1';
export const CURRENT_VERSION = 2;
export const NOTIFIED_KEY_PREFIX = 'gogigi_notified_';
export const MEDITATION_SEED_KEY = 'gogigi_meditation_seeded_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  weekStartsOn: 1,
  reminderEnabled: false,
  reminderTime: '09:00',
  profileName: 'Gogigi',
};

export const DEFAULT_DATA: GogigiData = {
  version: CURRENT_VERSION,
  habits: [],
  logs: {},
  settings: DEFAULT_SETTINGS,
};

export function createDefaultData(): GogigiData {
  return {
    version: CURRENT_VERSION,
    habits: [],
    logs: {},
    settings: { ...DEFAULT_SETTINGS },
  };
}

export const STARTER_HABITS: Omit<Habit, 'id' | 'order' | 'archived' | 'createdAt'>[] = [
  {
    name: '90m Deep Study',
    icon: 'brain',
    color: 'sky',
    targetDaysPerWeek: 7,
    timeOfDay: 'morning',
  },
  {
    name: 'Read 25 Pages',
    icon: 'book',
    color: 'sky',
    targetDaysPerWeek: 7,
    timeOfDay: 'morning',
  },
  {
    name: '2L Hydration',
    icon: 'droplets',
    color: 'sky',
    targetDaysPerWeek: 7,
    timeOfDay: 'all-day',
  },
  {
    name: '30m Strength & Mobility',
    icon: 'dumbbell',
    color: 'sky',
    targetDaysPerWeek: 7,
    timeOfDay: 'afternoon',
  },
  {
    name: 'Sketchbook / Design Practice',
    icon: 'sparkles',
    color: 'sky',
    targetDaysPerWeek: 7,
    timeOfDay: 'evening',
  },
  {
    name: 'No Screens After 10:30 PM',
    icon: 'moon',
    color: 'sky',
    targetDaysPerWeek: 7,
    timeOfDay: 'night',
  },
  {
    name: 'Meditation',
    description: '10m mindful breathwork',
    icon: 'meditation',
    color: 'indigo',
    targetDaysPerWeek: 7,
    timeOfDay: 'morning',
  },
];

/**
 * Generates the initial Stitch Cyber Cobalt showcase dataset anchored to `todayKey`
 * so fresh installs display an authentic, immediately interactive workspace matching the design.
 */
export function createShowcaseData(todayKey: string = getTodayKey()): GogigiData {
  const createdAt = `${todayKey}T00:00:00.000Z`;
  const habits: Habit[] = STARTER_HABITS.map((starter, idx) => ({
    ...starter,
    id: `stitch-${idx + 1}`,
    order: idx,
    archived: false,
    createdAt,
  }));

  const logs: HabitLogs = {};
  const mark = (offsetDays: number, habitId: string) => {
    const key = addDays(todayKey, offsetDays);
    if (!logs[key]) logs[key] = {};
    logs[key][habitId] = true;
  };

  // 90m Deep Study: 14-day streak ending today
  for (let d = 0; d < 14; d++) mark(-d, 'stitch-1');
  // Read 25 Pages: 9-day streak ending today + earlier history
  for (let d = 0; d < 9; d++) mark(-d, 'stitch-2');
  for (let d = 10; d < 14; d++) mark(-d, 'stitch-2');
  // 2L Hydration: 21-day streak ending today (Top Habit Streak)
  for (let d = 0; d < 21; d++) mark(-d, 'stitch-3');
  // 30m Strength & Mobility: 6-day streak ending today + earlier history
  for (let d = 0; d < 6; d++) mark(-d, 'stitch-4');
  for (let d = 7; d < 12; d++) mark(-d, 'stitch-4');
  // Sketchbook / Design Practice: 11-day streak ending yesterday (today pending)
  for (let d = 1; d <= 11; d++) mark(-d, 'stitch-5');
  // No Screens After 10:30 PM: 4-day streak ending yesterday (today pending)
  for (let d = 1; d <= 4; d++) mark(-d, 'stitch-6');
  mark(-6, 'stitch-6');
  // Meditation: 7-day streak ending yesterday (ready to check in today for celebration test)
  for (let d = 1; d <= 7; d++) mark(-d, 'stitch-7');

  return {
    version: CURRENT_VERSION,
    habits,
    logs,
    settings: { ...DEFAULT_SETTINGS },
  };
}

/**
 * Safely resolves `localStorage`: some browsers (privacy modes, sandboxed iframes) throw a
 * SecurityError from the property getter itself, so the lookup must live inside try/catch.
 */
export function getLocalStorageSafe(): Storage | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage;
  } catch {
    return undefined;
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitizeSettings(raw: unknown): AppSettings {
  if (!isPlainObject(raw)) {
    return { ...DEFAULT_SETTINGS };
  }

  const theme: ThemeMode =
    typeof raw.theme === 'string' && VALID_THEMES.has(raw.theme as ThemeMode)
      ? (raw.theme as ThemeMode)
      : DEFAULT_SETTINGS.theme;

  const weekStartsOn: 0 | 1 =
    raw.weekStartsOn === 0 || raw.weekStartsOn === 1
      ? raw.weekStartsOn
      : DEFAULT_SETTINGS.weekStartsOn;

  const reminderEnabled =
    typeof raw.reminderEnabled === 'boolean'
      ? raw.reminderEnabled
      : DEFAULT_SETTINGS.reminderEnabled;

  const reminderTime =
    typeof raw.reminderTime === 'string' && REMINDER_TIME_RE.test(raw.reminderTime)
      ? raw.reminderTime
      : DEFAULT_SETTINGS.reminderTime;

  const rawProfileName = typeof raw.profileName === 'string' ? raw.profileName.trim() : '';
  const profileName = rawProfileName.length > 0 ? rawProfileName.slice(0, 40) : DEFAULT_SETTINGS.profileName;

  return {
    theme,
    weekStartsOn,
    reminderEnabled,
    reminderTime,
    profileName,
  };
}

const VALID_THEMES = new Set<ThemeMode>(['light', 'dark', 'system']);
const VALID_COLOR_IDS = new Set<HabitColorId>(Object.keys(HABIT_COLORS) as HabitColorId[]);
const VALID_ICON_IDS = new Set<HabitIconId>(HABIT_ICON_IDS);
const VALID_TIME_OF_DAY = new Set<HabitTimeOfDay>(TIME_OF_DAY_OPTIONS.map((o) => o.id));
const FORBIDDEN_KEYS = new Set<string>(['__proto__', 'constructor', 'prototype']);
const REMINDER_TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function sanitizeHabit(raw: unknown, fallbackOrder: number): Habit | null {
  if (!isPlainObject(raw)) return null;

  const id = typeof raw.id === 'string' ? raw.id.trim() : '';
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  if (!id || !name || FORBIDDEN_KEYS.has(id)) {
    return null;
  }

  const rawDesc = typeof raw.description === 'string' ? raw.description.trim() : '';
  const description = rawDesc.length > 0 ? rawDesc : undefined;

  const icon: HabitIconId =
    typeof raw.icon === 'string' && VALID_ICON_IDS.has(raw.icon as HabitIconId)
      ? (raw.icon as HabitIconId)
      : 'target';

  const color: HabitColorId =
    typeof raw.color === 'string' && VALID_COLOR_IDS.has(raw.color as HabitColorId)
      ? (raw.color as HabitColorId)
      : 'sky';

  const targetDaysPerWeek = clampWeeklyTarget(raw.targetDaysPerWeek);

  const timeOfDay: HabitTimeOfDay | undefined =
    typeof raw.timeOfDay === 'string' && VALID_TIME_OF_DAY.has(raw.timeOfDay as HabitTimeOfDay)
      ? (raw.timeOfDay as HabitTimeOfDay)
      : undefined;

  const order =
    typeof raw.order === 'number' && Number.isFinite(raw.order)
      ? Math.floor(raw.order)
      : fallbackOrder;

  const archived = typeof raw.archived === 'boolean' ? raw.archived : false;

  const createdAt =
    typeof raw.createdAt === 'string' && raw.createdAt.trim().length > 0
      ? raw.createdAt
      : new Date().toISOString();

  const habit: Habit = {
    id,
    name,
    icon,
    color,
    targetDaysPerWeek,
    order,
    archived,
    createdAt,
  };

  if (description !== undefined) {
    habit.description = description;
  }
  if (timeOfDay !== undefined) {
    habit.timeOfDay = timeOfDay;
  }

  return habit;
}

function sanitizeLogs(raw: Record<string, unknown>, strict: boolean): HabitLogs {
  const cleanLogs: HabitLogs = {};
  for (const [dateKey, dayMap] of Object.entries(raw)) {
    if (!isPlainObject(dayMap)) {
      if (strict) {
        throw new Error('Invalid habit logs format in GOGIGI backup file.');
      }
      continue;
    }
    if (FORBIDDEN_KEYS.has(dateKey) || !isValidDateKey(dateKey)) {
      continue;
    }

    const cleanDay: Record<string, boolean> = {};
    let hasEntry = false;
    for (const [habitId, completed] of Object.entries(dayMap)) {
      if (!FORBIDDEN_KEYS.has(habitId) && completed === true) {
        cleanDay[habitId] = true;
        hasEntry = true;
      }
    }
    if (hasEntry) {
      cleanLogs[dateKey] = cleanDay;
    }
  }
  return cleanLogs;
}

export function loadGogigiData(): GogigiData {
  const storage = getLocalStorageSafe();
  if (!storage) {
    return createShowcaseData();
  }
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return createShowcaseData();
    const parsed: unknown = JSON.parse(raw);
    if (!isPlainObject(parsed)) return createShowcaseData();

    const habits: Habit[] = [];
    const seenIds = new Set<string>();
    if (Array.isArray(parsed.habits)) {
      parsed.habits.forEach((entry, idx) => {
        const sanitized = sanitizeHabit(entry, idx);
        if (sanitized && !seenIds.has(sanitized.id)) {
          seenIds.add(sanitized.id);
          habits.push(sanitized);
        }
      });
    }

    const logs = isPlainObject(parsed.logs) ? sanitizeLogs(parsed.logs, false) : {};
    const settings = sanitizeSettings(parsed.settings);

    // Upgrade legacy v1 records (which defaulted to theme: 'system' and empty state) to Cyber Cobalt Dark
    if (parsed.version !== CURRENT_VERSION) {
      const upgradedSettings: AppSettings = { ...settings, theme: 'dark' };
      if (habits.length === 0) {
        const showcase = createShowcaseData();
        return {
          ...showcase,
          settings: upgradedSettings,
        };
      }
      return {
        version: CURRENT_VERSION,
        habits,
        logs,
        settings: upgradedSettings,
      };
    }

    const isStitchShowcase =
      habits.some((h) => h.id === 'stitch-1') && habits.some((h) => h.id === 'stitch-2');

    if (isStitchShowcase && storage.getItem(MEDITATION_SEED_KEY) !== '1') {
      let mutated = false;
      for (const h of habits) {
        if (h.icon === 'target') {
          const inferred = inferHabitIconFromName(h.name);
          if (inferred) {
            h.icon = inferred;
            mutated = true;
          }
        }
      }

      if (!habits.some((h) => h.id === 'stitch-7' || /meditat/i.test(h.name))) {
        const medStarter = STARTER_HABITS.find((s) => s.icon === 'meditation');
        if (medStarter) {
          const todayKey = getTodayKey();
          const maxOrder = habits.reduce((m, h) => Math.max(m, h.order), -1);
          habits.push({
            ...medStarter,
            id: 'stitch-7',
            order: maxOrder + 1,
            archived: false,
            createdAt: `${todayKey}T00:00:00.000Z`,
          });
          for (let d = 1; d <= 7; d++) {
            const k = addDays(todayKey, -d);
            if (!logs[k]) logs[k] = {};
            logs[k]['stitch-7'] = true;
          }
          mutated = true;
        }
      }

      const upgraded: GogigiData = {
        version: CURRENT_VERSION,
        habits,
        logs,
        settings,
      };
      try {
        storage.setItem(MEDITATION_SEED_KEY, '1');
        if (mutated) {
          storage.setItem(STORAGE_KEY, JSON.stringify(upgraded));
        }
      } catch {
        // Ignore storage quota issues during optional seed upgrade
      }
      return upgraded;
    }

    return {
      version: CURRENT_VERSION,
      habits,
      logs,
      settings,
    };
  } catch {
    return createShowcaseData();
  }
}

export function saveGogigiData(data: GogigiData): SaveResult {
  const storage = getLocalStorageSafe();
  if (!storage) {
    return { ok: false, error: 'Local storage is unavailable in this environment.' };
  }
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(data));
    return { ok: true };
  } catch (err) {
    const isQuota =
      err instanceof Error &&
      (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED');
    return {
      ok: false,
      error: isQuota
        ? 'Local storage quota exceeded. Export a backup or free device storage to save changes.'
        : 'Unable to save changes to local storage.',
    };
  }
}

export function clearNotifiedKeys(
  storage: Pick<Storage, 'length' | 'key' | 'removeItem'> | undefined = getLocalStorageSafe(),
): void {
  if (!storage) return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (k && k.startsWith(NOTIFIED_KEY_PREFIX)) {
        keysToRemove.push(k);
      }
    }
    for (const key of keysToRemove) {
      storage.removeItem(key);
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `hab_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function getBackupFilename(dateKey: string = getTodayKey()): string {
  return `gogigi-backup-${dateKey}.json`;
}

export function exportGogigiJson(data: GogigiData): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = getBackupFilename();
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseGogigiImport(jsonText: string): GogigiData {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('Invalid JSON syntax in GOGIGI backup file.');
  }

  if (!isPlainObject(parsed)) {
    throw new Error('Invalid GOGIGI backup file format.');
  }

  if (!Array.isArray(parsed.habits) || !isPlainObject(parsed.logs)) {
    throw new Error('Invalid GOGIGI backup file format.');
  }

  if (parsed.settings !== undefined && !isPlainObject(parsed.settings)) {
    throw new Error('Invalid settings format in GOGIGI backup file.');
  }

  const habits: Habit[] = [];
  const seenIds = new Set<string>();
  for (let i = 0; i < parsed.habits.length; i++) {
    const sanitized = sanitizeHabit(parsed.habits[i], i);
    if (!sanitized) {
      throw new Error('Invalid habit entry in GOGIGI backup file.');
    }
    if (!seenIds.has(sanitized.id)) {
      seenIds.add(sanitized.id);
      habits.push(sanitized);
    }
  }

  const logs = sanitizeLogs(parsed.logs, true);
  const settings = sanitizeSettings(parsed.settings);

  return {
    version: CURRENT_VERSION,
    habits,
    logs,
    settings,
  };
}
