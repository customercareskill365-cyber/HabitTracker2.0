import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Habit, HabitLogs } from '../../src/types/habit.ts';
import { getWeekDays } from '../../src/utils/dates.ts';
import {
  calculateDailyMomentumStreak,
  calculateHabitStats,
  calculateWeeklyConsistency,
  clampWeeklyTarget,
  getTimeOfDayLabel,
  getTopActiveStreakHabit,
  isHabitCompleted,
} from '../../src/utils/habits.ts';
import { getLocalStorageSafe, loadGogigiData, saveGogigiData, clearNotifiedKeys } from '../../src/utils/storage.ts';
import { applyDeleteHabit } from '../../src/hooks/useHabitStore.ts';

const TODAY = '2026-12-06';

function makeHabit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'h1',
    name: 'Hydrate',
    icon: 'droplets',
    color: 'sky',
    targetDaysPerWeek: 7,
    order: 0,
    archived: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('regression: inherited Object.prototype names as habit ids', () => {
  const protoIds = ['toString', 'valueOf', 'hasOwnProperty', 'constructor', 'isPrototypeOf'];

  for (const id of protoIds) {
    it(`habit id "${id}" has no phantom check-ins or streaks`, () => {
      const habit = makeHabit({ id });
      const logs: HabitLogs = { [TODAY]: { other: true } };
      assert.equal(isHabitCompleted(logs, TODAY, id), false);
      const stats = calculateHabitStats(habit, logs, 1, TODAY);
      assert.equal(stats.currentStreak, 0);
      assert.equal(stats.totalCompletions, 0);
      assert.equal(calculateDailyMomentumStreak([habit], logs, TODAY), 0);
      assert.equal(getTopActiveStreakHabit([habit], logs, 1, TODAY), null);
      const consistency = calculateWeeklyConsistency([habit], logs, getWeekDays(TODAY, 1), TODAY);
      assert.equal(consistency.completed, 0);
    });
  }

  it('a real own check-in for "toString" still counts', () => {
    const habit = makeHabit({ id: 'toString' });
    const logs: HabitLogs = { [TODAY]: { toString: true } };
    assert.equal(isHabitCompleted(logs, TODAY, 'toString'), true);
    assert.equal(calculateHabitStats(habit, logs, 1, TODAY).currentStreak, 1);
  });

  it('dateKey matching a prototype name never resolves', () => {
    assert.equal(isHabitCompleted({}, 'constructor', 'h1'), false);
  });

  it('getTimeOfDayLabel never returns an inherited member', () => {
    // @ts-expect-error deliberately hostile input
    assert.equal(getTimeOfDayLabel('toString'), 'All Day');
    assert.equal(getTimeOfDayLabel('night'), 'Night');
  });

  it('applyDeleteHabit purges a prototype-named habit cleanly', () => {
    const data = {
      version: 1,
      habits: [makeHabit({ id: 'toString' })],
      logs: { [TODAY]: { toString: true } },
      settings: { theme: 'dark' as const, weekStartsOn: 1 as const, reminderEnabled: false, reminderTime: '09:00' },
    };
    const next = applyDeleteHabit(data, 'toString');
    assert.deepEqual(next.logs, {});
    assert.equal(next.habits.length, 0);
  });
});

describe('regression: weekly target clamping is monotonic', () => {
  const cases: Array<[unknown, number]> = [
    [-5, 1],
    [0, 1],
    [0.4, 1],
    [0.5, 1],
    [1, 1],
    [3.6, 4],
    [7, 7],
    [99, 7],
    [Number.NaN, 7],
    [Number.POSITIVE_INFINITY, 7],
    ['5', 7],
    [undefined, 7],
  ];
  for (const [input, expected] of cases) {
    it(`clampWeeklyTarget(${String(input)}) === ${expected}`, () => {
      assert.equal(clampWeeklyTarget(input), expected);
    });
  }

  it('calculateWeeklyConsistency treats target 0 as 1, not 7', () => {
    const res = calculateWeeklyConsistency(
      [makeHabit({ targetDaysPerWeek: 0 })],
      {},
      getWeekDays(TODAY, 1),
      TODAY,
    );
    assert.equal(res.target, 1);
  });
});

describe('regression: localStorage getter that throws SecurityError', () => {
  it('load/save/clear never throw when the localStorage getter throws', () => {
    const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new Error("Failed to read the 'localStorage' property: Access is denied.");
      },
    });
    try {
      assert.equal(getLocalStorageSafe(), undefined);
      const data = loadGogigiData();
      assert.equal(data.version, 2);
      assert.equal(data.habits.length, 7);
      const res = saveGogigiData(data);
      assert.equal(res.ok, false);
      assert.doesNotThrow(() => clearNotifiedKeys());
    } finally {
      if (original) {
        Object.defineProperty(globalThis, 'localStorage', original);
      } else {
        delete (globalThis as { localStorage?: unknown }).localStorage;
      }
    }
  });
});
