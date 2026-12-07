import { useCallback, useMemo, useRef, useState } from 'react';
import type {
  AppSettings,
  GogigiData,
  Habit,
  HabitColorId,
  HabitIconId,
  HabitTimeOfDay,
} from '../types/habit.ts';
import {
  clearNotifiedKeys,
  createDefaultData,
  generateId,
  loadGogigiData,
  parseGogigiImport,
  saveGogigiData,
  STARTER_HABITS,
} from '../utils/storage.ts';
import { hasOwn } from '../utils/habits.ts';

export interface SaveHabitInput {
  name: string;
  description?: string;
  icon: HabitIconId;
  color: HabitColorId;
  targetDaysPerWeek: number;
  timeOfDay?: HabitTimeOfDay;
}

export interface HabitStore {
  data: GogigiData;
  activeHabits: Habit[];
  archivedHabits: Habit[];
  storageError: string | null;
  toggleHabit: (habitId: string, dateKey: string) => void;
  saveHabit: (payload: SaveHabitInput, editingHabitId?: string | null) => void;
  archiveHabit: (habitId: string) => void;
  restoreHabit: (habitId: string) => void;
  deleteHabit: (habitId: string) => void;
  reorderHabit: (habitId: string, direction: 'up' | 'down') => void;
  swapHabitOrder: (idA: string, idB: string) => void;
  loadStarters: () => void;
  updateSettings: (partial: Partial<AppSettings>) => void;
  importData: (jsonText: string) => void;
  resetAll: () => void;
}

/**
 * Pure helper: restores an archived habit to active status with collision-free order (maxOrder + 1).
 */
export function applyRestoreHabit(prev: GogigiData, habitId: string): GogigiData {
  const exists = prev.habits.some((h) => h.id === habitId);
  if (!exists) return prev;
  const maxOrder = prev.habits.reduce((m, h) => Math.max(m, h.order), -1);
  return {
    ...prev,
    habits: prev.habits.map((h) =>
      h.id === habitId ? { ...h, archived: false, order: maxOrder + 1 } : h,
    ),
  };
}

/**
 * Pure helper: appends starter habits with collision-free order (maxOrder + 1 + idx).
 */
export function applyLoadStarters(
  prev: GogigiData,
  idFactory: () => string = generateId,
  createdAt: string = new Date().toISOString(),
): GogigiData {
  const maxOrder = prev.habits.reduce((m, h) => Math.max(m, h.order), -1);
  const created: Habit[] = STARTER_HABITS.map((starter, idx) => ({
    ...starter,
    id: idFactory(),
    order: maxOrder + 1 + idx,
    archived: false,
    createdAt,
  }));
  return {
    ...prev,
    habits: [...prev.habits, ...created],
  };
}

/**
 * Pure helper: permanently deletes a habit and purges all its logged check-ins & empty date buckets.
 */
export function applyDeleteHabit(prev: GogigiData, habitId: string): GogigiData {
  const nextLogs: GogigiData['logs'] = {};
  for (const [dateKey, dayMap] of Object.entries(prev.logs)) {
    const copy = { ...dayMap };
    delete copy[habitId];
    if (Object.keys(copy).length > 0) {
      nextLogs[dateKey] = copy;
    }
  }
  return {
    ...prev,
    habits: prev.habits.filter((h) => h.id !== habitId),
    logs: nextLogs,
  };
}

/**
 * Pure helper: reorders an active habit up/down using fresh state (immune to stale closures).
 */
export function applyReorderHabit(
  prev: GogigiData,
  habitId: string,
  direction: 'up' | 'down',
): GogigiData {
  const active = prev.habits.filter((h) => !h.archived).sort((a, b) => a.order - b.order);
  const idx = active.findIndex((h) => h.id === habitId);
  if (idx === -1) return prev;

  const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= active.length) return prev;

  const reordered = [...active];
  const [moved] = reordered.splice(idx, 1);
  reordered.splice(swapIdx, 0, moved);

  const orderMap = new Map<string, number>();
  reordered.forEach((h, i) => orderMap.set(h.id, i));

  return {
    ...prev,
    habits: prev.habits.map((h) =>
      orderMap.has(h.id) ? { ...h, order: orderMap.get(h.id)! } : h,
    ),
  };
}

/**
 * Pure helper: normalizes active habit orders (0..n-1) and swaps two habits' positions directly.
 * Ensures reordering inside grouped views (e.g. RoutinesView) swaps siblings within the same group.
 */
export function applySwapHabitOrder(prev: GogigiData, idA: string, idB: string): GogigiData {
  if (idA === idB) return prev;
  const active = prev.habits.filter((h) => !h.archived).sort((a, b) => a.order - b.order);
  const idxA = active.findIndex((h) => h.id === idA);
  const idxB = active.findIndex((h) => h.id === idB);
  if (idxA === -1 || idxB === -1) return prev;

  const reordered = [...active];
  const temp = reordered[idxA];
  reordered[idxA] = reordered[idxB];
  reordered[idxB] = temp;

  const orderMap = new Map<string, number>();
  reordered.forEach((h, i) => orderMap.set(h.id, i));

  return {
    ...prev,
    habits: prev.habits.map((h) =>
      orderMap.has(h.id) ? { ...h, order: orderMap.get(h.id)! } : h,
    ),
  };
}

export function useHabitStore(): HabitStore {
  const [data, setData] = useState<GogigiData>(() => {
    const initial = loadGogigiData();
    saveGogigiData(initial);
    return initial;
  });
  const [storageError, setStorageError] = useState<string | null>(null);
  const dataRef = useRef<GogigiData>(data);

  const commit = useCallback((updater: (prev: GogigiData) => GogigiData) => {
    const next = updater(dataRef.current);
    dataRef.current = next;
    setData(next);
    const res = saveGogigiData(next);
    setStorageError(res.ok ? null : (res.error ?? 'Failed to save changes to local storage.'));
  }, []);

  const activeHabits = useMemo(
    () => data.habits.filter((h) => !h.archived).sort((a, b) => a.order - b.order),
    [data.habits],
  );

  const archivedHabits = useMemo(
    () => data.habits.filter((h) => h.archived).sort((a, b) => a.order - b.order),
    [data.habits],
  );

  const toggleHabit = useCallback(
    (habitId: string, dateKey: string) => {
      commit((prev) => {
        const dayMap = { ...(hasOwn(prev.logs, dateKey) ? prev.logs[dateKey] : {}) };
        if (hasOwn(dayMap, habitId)) {
          delete dayMap[habitId];
        } else {
          dayMap[habitId] = true;
        }
        const nextLogs = { ...prev.logs };
        if (Object.keys(dayMap).length === 0) {
          delete nextLogs[dateKey];
        } else {
          nextLogs[dateKey] = dayMap;
        }
        return { ...prev, logs: nextLogs };
      });
    },
    [commit],
  );

  const saveHabit = useCallback(
    (payload: SaveHabitInput, editingHabitId?: string | null) => {
      const trimmedName = payload.name.trim();
      if (!trimmedName) return;

      const trimmedDesc = payload.description?.trim() || undefined;
      const target = Number.isFinite(payload.targetDaysPerWeek)
        ? Math.min(7, Math.max(1, Math.round(payload.targetDaysPerWeek)))
        : 7;

      commit((prev) => {
        if (editingHabitId) {
          return {
            ...prev,
            habits: prev.habits.map((h) =>
              h.id === editingHabitId
                ? {
                    ...h,
                    name: trimmedName,
                    description: trimmedDesc,
                    icon: payload.icon,
                    color: payload.color,
                    targetDaysPerWeek: target,
                    timeOfDay: payload.timeOfDay !== undefined ? payload.timeOfDay : h.timeOfDay,
                  }
                : h,
            ),
          };
        }

        const maxOrder = prev.habits.reduce((m, h) => Math.max(m, h.order), -1);
        const newHabit: Habit = {
          id: generateId(),
          name: trimmedName,
          description: trimmedDesc,
          icon: payload.icon,
          color: payload.color,
          targetDaysPerWeek: target,
          timeOfDay: payload.timeOfDay ?? 'all-day',
          order: maxOrder + 1,
          archived: false,
          createdAt: new Date().toISOString(),
        };
        return {
          ...prev,
          habits: [...prev.habits, newHabit],
        };
      });
    },
    [commit],
  );

  const archiveHabit = useCallback(
    (habitId: string) => {
      commit((prev) => ({
        ...prev,
        habits: prev.habits.map((h) => (h.id === habitId ? { ...h, archived: true } : h)),
      }));
    },
    [commit],
  );

  const restoreHabit = useCallback(
    (habitId: string) => {
      commit((prev) => applyRestoreHabit(prev, habitId));
    },
    [commit],
  );

  const deleteHabit = useCallback(
    (habitId: string) => {
      commit((prev) => applyDeleteHabit(prev, habitId));
    },
    [commit],
  );

  const reorderHabit = useCallback(
    (habitId: string, direction: 'up' | 'down') => {
      commit((prev) => applyReorderHabit(prev, habitId, direction));
    },
    [commit],
  );

  const swapHabitOrder = useCallback(
    (idA: string, idB: string) => {
      commit((prev) => applySwapHabitOrder(prev, idA, idB));
    },
    [commit],
  );

  const loadStarters = useCallback(() => {
    commit((prev) => applyLoadStarters(prev));
  }, [commit]);

  const updateSettings = useCallback(
    (partial: Partial<AppSettings>) => {
      commit((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...partial },
      }));
    },
    [commit],
  );

  const importData = useCallback(
    (jsonText: string) => {
      const imported = parseGogigiImport(jsonText);
      commit(() => imported);
    },
    [commit],
  );

  const resetAll = useCallback(() => {
    clearNotifiedKeys();
    commit(() => createDefaultData());
  }, [commit]);

  return {
    data,
    activeHabits,
    archivedHabits,
    storageError,
    toggleHabit,
    saveHabit,
    archiveHabit,
    restoreHabit,
    deleteHabit,
    reorderHabit,
    swapHabitOrder,
    loadStarters,
    updateSettings,
    importData,
    resetAll,
  };
}
