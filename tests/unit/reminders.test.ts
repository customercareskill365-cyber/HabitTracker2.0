import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { GogigiData, Habit } from '../../src/types/habit.ts';
import { DEFAULT_REMINDER_MINS, parseReminderTime } from '../../src/utils/dates.ts';
import {
  DEFAULT_REMINDER_MINS as HOOK_DEFAULT_REMINDER_MINS,
  parseReminderTime as hookParseReminderTime,
} from '../../src/hooks/useReminders.ts';
import {
  applyDeleteHabit,
  applyLoadStarters,
  applyReorderHabit,
  applyRestoreHabit,
  applySwapHabitOrder,
} from '../../src/hooks/useHabitStore.ts';
import { createDefaultData } from '../../src/utils/storage.ts';

function makeHabit(id: string, order: number, archived = false): Habit {
  return {
    id,
    name: `Habit ${id}`,
    icon: 'zap',
    color: 'sky',
    targetDaysPerWeek: 7,
    timeOfDay: 'morning',
    order,
    archived,
    createdAt: '2026-12-01T00:00:00.000Z',
  };
}

describe('parseReminderTime (midnight 00:xx bug fix)', () => {
  it('re-exports the exact helper from useReminders', () => {
    assert.equal(hookParseReminderTime, parseReminderTime);
    assert.equal(HOOK_DEFAULT_REMINDER_MINS, DEFAULT_REMINDER_MINS);
    assert.equal(DEFAULT_REMINDER_MINS, 540);
  });

  it('parses midnight 00:xx accurately without coercing 0 hours to 09:00', () => {
    assert.equal(parseReminderTime('00:00'), 0);
    assert.equal(parseReminderTime('00:05'), 5);
    assert.equal(parseReminderTime('00:30'), 30);
    assert.equal(parseReminderTime('00:59'), 59);
    assert.equal(parseReminderTime(' 00:15 '), 15);
  });

  it('parses standard daytime and end-of-day reminder times accurately', () => {
    assert.equal(parseReminderTime('01:00'), 60);
    assert.equal(parseReminderTime('09:00'), 540);
    assert.equal(parseReminderTime('14:45'), 885);
    assert.equal(parseReminderTime('23:59'), 1439);
  });

  it('falls back to DEFAULT_REMINDER_MINS (540) on invalid inputs', () => {
    assert.equal(parseReminderTime(''), DEFAULT_REMINDER_MINS);
    assert.equal(parseReminderTime('24:00'), DEFAULT_REMINDER_MINS);
    assert.equal(parseReminderTime('25:10'), DEFAULT_REMINDER_MINS);
    assert.equal(parseReminderTime('12:60'), DEFAULT_REMINDER_MINS);
    assert.equal(parseReminderTime('-1:00'), DEFAULT_REMINDER_MINS);
    assert.equal(parseReminderTime('09:5'), DEFAULT_REMINDER_MINS);
    assert.equal(parseReminderTime('abc'), DEFAULT_REMINDER_MINS);
  });
});

describe('useHabitStore pure state transitions', () => {
  it('applyRestoreHabit assigns collision-free maxOrder + 1', () => {
    const state: GogigiData = {
      ...createDefaultData(),
      habits: [
        makeHabit('a1', 0, false),
        makeHabit('a2', 2, false),
        makeHabit('arch1', 0, true), // collides with a1's order 0 before restore
      ],
    };

    const restored = applyRestoreHabit(state, 'arch1');
    const arch1 = restored.habits.find((h) => h.id === 'arch1');
    assert.equal(arch1?.archived, false);
    assert.equal(arch1?.order, 3);

    const activeOrders = restored.habits.filter((h) => !h.archived).map((h) => h.order);
    assert.equal(new Set(activeOrders).size, activeOrders.length);

    // Unknown habit ID is a clean no-op
    assert.equal(applyRestoreHabit(state, 'missing'), state);
  });

  it('applyLoadStarters assigns collision-free maxOrder + 1 + idx even with sparse orders', () => {
    const state: GogigiData = {
      ...createDefaultData(),
      habits: [makeHabit('existing', 10, false)], // length is 1, maxOrder is 10
    };

    let counter = 0;
    const next = applyLoadStarters(state, () => `starter-${++counter}`, '2026-12-06T00:00:00.000Z');
    assert.equal(next.habits.length, 8);
    assert.deepEqual(
      next.habits.map((h) => h.order),
      [10, 11, 12, 13, 14, 15, 16, 17],
    );
    for (const starter of next.habits.slice(1)) {
      assert.ok(starter.timeOfDay);
      assert.equal(starter.archived, false);
    }
  });

  it('applyDeleteHabit removes the habit, purges its logs, and prunes empty date buckets', () => {
    const state: GogigiData = {
      ...createDefaultData(),
      habits: [makeHabit('h1', 0), makeHabit('h2', 1)],
      logs: {
        '2026-12-04': { h1: true },
        '2026-12-05': { h1: true, h2: true },
        '2026-12-06': { h2: true },
      },
    };

    const next = applyDeleteHabit(state, 'h1');
    assert.deepEqual(
      next.habits.map((h) => h.id),
      ['h2'],
    );
    assert.deepEqual(next.logs, {
      '2026-12-05': { h2: true },
      '2026-12-06': { h2: true },
    });
  });

  it('applyReorderHabit swaps active habits cleanly, preserves archived orders, and supports chained moves', () => {
    const state: GogigiData = {
      ...createDefaultData(),
      habits: [
        makeHabit('h1', 0, false),
        makeHabit('arch', 1, true),
        makeHabit('h2', 2, false),
        makeHabit('h3', 5, false),
      ],
    };

    // Out-of-bounds move up on first active habit is no-op
    assert.equal(applyReorderHabit(state, 'h1', 'up'), state);

    // Move h3 up twice: h3 should reach index 0 (before h1 and h2), archived stays order 1
    const step1 = applyReorderHabit(state, 'h3', 'up');
    const step2 = applyReorderHabit(step1, 'h3', 'up');

    const sortedActive = step2.habits
      .filter((h) => !h.archived)
      .sort((a, b) => a.order - b.order);
    assert.deepEqual(
      sortedActive.map((h) => h.id),
      ['h3', 'h1', 'h2'],
    );
    assert.deepEqual(
      sortedActive.map((h) => h.order),
      [0, 1, 2],
    );
    assert.equal(step2.habits.find((h) => h.id === 'arch')?.order, 1);

    // Move h3 down once -> [h1, h3, h2]
    const step3 = applyReorderHabit(step2, 'h3', 'down');
    const afterDown = step3.habits
      .filter((h) => !h.archived)
      .sort((a, b) => a.order - b.order);
    assert.deepEqual(
      afterDown.map((h) => h.id),
      ['h1', 'h3', 'h2'],
    );
  });

  it('applySwapHabitOrder swaps only the two targeted active habits', () => {
    const morning1 = makeHabit('m1', 0);
    const evening1 = { ...makeHabit('e1', 1), timeOfDay: 'evening' as const };
    const morning2 = makeHabit('m2', 2);
    const archived = makeHabit('arch', 3, true);
    const initial: GogigiData = {
      ...createDefaultData(),
      habits: [morning1, evening1, morning2, archived],
    };

    const swapped = applySwapHabitOrder(initial, 'm1', 'm2');
    const byId = new Map(swapped.habits.map((h) => [h.id, h.order]));
    assert.equal(byId.get('m1'), 2);
    assert.equal(byId.get('m2'), 0);
    assert.equal(byId.get('e1'), 1);
    assert.equal(byId.get('arch'), 3);
  });
});
