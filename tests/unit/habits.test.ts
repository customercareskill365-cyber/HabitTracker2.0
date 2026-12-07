import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Habit, HabitLogs } from '../../src/types/habit.ts';
import { getWeekDays } from '../../src/utils/dates.ts';
import {
  calculateDailyMomentumStreak,
  calculateHabitStats,
  calculateWeeklyConsistency,
  getHabitIconLabel,
  getHabitWeekTrail,
  getTimeOfDayLabel,
  getTopActiveStreakHabit,
  HABIT_COLORS,
  HABIT_ICON_IDS,
  HABIT_ICON_META,
  inferHabitIconFromName,
  isHabitCompleted,
  TIME_OF_DAY_OPTIONS,
} from '../../src/utils/habits.ts';

function makeHabit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'h1',
    name: 'Hydrate',
    icon: 'droplets',
    color: 'sky',
    targetDaysPerWeek: 7,
    timeOfDay: 'morning',
    order: 0,
    archived: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('habits utilities & metadata', () => {
  it('preserves all 8 HABIT_COLORS with required properties and 25 3D depiction IDs', () => {
    const colorKeys = Object.keys(HABIT_COLORS);
    assert.equal(colorKeys.length, 8);
    assert.equal(colorKeys[0], 'sky');
    assert.ok(colorKeys.includes('emerald'));

    for (const theme of Object.values(HABIT_COLORS)) {
      assert.ok(theme.id);
      assert.ok(theme.label);
      assert.ok(theme.bgSoft);
      assert.ok(theme.text);
      assert.ok(theme.solid);
      assert.ok(theme.border);
      assert.ok(theme.ring);
      assert.ok(theme.dot);
    }

    assert.equal(HABIT_ICON_IDS.length, 25);
    assert.equal(HABIT_ICON_META.length, 25);
    assert.equal(new Set(HABIT_ICON_IDS).size, 25);
    assert.equal(getHabitIconLabel('meditation'), 'Meditation');
    assert.equal(getHabitIconLabel('book'), 'Reading');
  });

  it('infers matching 3D depictions accurately from habit names', () => {
    assert.equal(inferHabitIconFromName('Meditation'), 'meditation');
    assert.equal(inferHabitIconFromName('Morning Guided Meditation'), 'meditation');
    assert.equal(inferHabitIconFromName('Read 25 Pages'), 'book');
    assert.equal(inferHabitIconFromName('2L Hydration'), 'droplets');
    assert.equal(inferHabitIconFromName('30m Strength & Mobility'), 'dumbbell');
    assert.equal(inferHabitIconFromName('90m Deep Study'), 'brain');
    assert.equal(inferHabitIconFromName('Sketchbook / Design Practice'), 'sparkles');
    assert.equal(inferHabitIconFromName('No Screens After 10:30 PM'), 'moon');
    assert.equal(inferHabitIconFromName('Morning Yoga Flow'), 'yoga');
    assert.equal(inferHabitIconFromName('Daily Gratitude Journal'), 'journal');
    assert.equal(inferHabitIconFromName('Spanish Vocabulary'), 'language');
    assert.equal(inferHabitIconFromName('Save Money Monthly'), 'finance');
    assert.equal(inferHabitIconFromName('Random Custom Thing'), null);
  });

  it('exposes all 5 TIME_OF_DAY_OPTIONS including night and defaults missing timeOfDay to All Day', () => {
    const ids = TIME_OF_DAY_OPTIONS.map((o) => o.id);
    assert.deepEqual(ids, ['morning', 'afternoon', 'evening', 'night', 'all-day']);
    assert.equal(getTimeOfDayLabel('morning'), 'Morning');
    assert.equal(getTimeOfDayLabel('afternoon'), 'Afternoon');
    assert.equal(getTimeOfDayLabel('evening'), 'Evening');
    assert.equal(getTimeOfDayLabel('night'), 'Night');
    assert.equal(getTimeOfDayLabel('all-day'), 'All Day');
    assert.equal(getTimeOfDayLabel(undefined), 'All Day');
  });

  it('computes zero streaks for new unchecked habits and excludes future dates', () => {
    const habit = makeHabit();
    const emptyStats = calculateHabitStats(habit, {}, 1, '2026-12-06');
    assert.deepEqual(emptyStats, {
      currentStreak: 0,
      bestStreak: 0,
      totalCompletions: 0,
      weeklyCompletions: 0,
      completionRate30d: 0,
    });

    const futureOnlyLogs: HabitLogs = {
      '2026-12-07': { h1: true },
      '2026-12-08': { h1: true },
    };
    const stats = calculateHabitStats(habit, futureOnlyLogs, 1, '2026-12-06');
    assert.equal(stats.currentStreak, 0);
    assert.equal(stats.bestStreak, 0);
    assert.equal(stats.totalCompletions, 0);
    assert.equal(stats.weeklyCompletions, 0);
    assert.equal(stats.completionRate30d, 0);
  });

  it('tracks current streak ending yesterday vs today, best streak, and referenceDateKey week', () => {
    const habit = makeHabit();
    const logs: HabitLogs = {
      // Historical 4-day run in November (prev week)
      '2026-11-23': { h1: true },
      '2026-11-24': { h1: true },
      '2026-11-25': { h1: true },
      '2026-11-26': { h1: true },
      // Active 2-day run ending yesterday (Dec 4 & Dec 5; Dec 6 unchecked)
      '2026-12-04': { h1: true },
      '2026-12-05': { h1: true },
    };

    assert.equal(isHabitCompleted(logs, '2026-12-05', 'h1'), true);
    assert.equal(isHabitCompleted(logs, '2026-12-06', 'h1'), false);

    // 4-arg call anchors weeklyCompletions to todayKey (week Nov 30..Dec 6 -> 2 completions)
    const todayStats = calculateHabitStats(habit, logs, 1, '2026-12-06');
    assert.equal(todayStats.currentStreak, 2);
    assert.equal(todayStats.bestStreak, 4);
    assert.equal(todayStats.totalCompletions, 6);
    assert.equal(todayStats.weeklyCompletions, 2);
    assert.equal(todayStats.completionRate30d, Math.round((6 / 30) * 100));

    // 5-arg call anchors weeklyCompletions to referenceDateKey (week Nov 23..Nov 29 -> 4 completions)
    const pastWeekStats = calculateHabitStats(habit, logs, 1, '2026-12-06', '2026-11-25');
    assert.equal(pastWeekStats.weeklyCompletions, 4);
    assert.equal(pastWeekStats.currentStreak, 2);

    // Gap on both today and yesterday resets currentStreak to 0 while retaining bestStreak
    const gapStats = calculateHabitStats(habit, logs, 1, '2026-12-07');
    assert.equal(gapStats.currentStreak, 0);
    assert.equal(gapStats.bestStreak, 4);
  });

  it('computes daily momentum streak across mixed active habits while ignoring archived and future logs', () => {
    const h1 = makeHabit({ id: 'h1', order: 0 });
    const h2 = makeHabit({ id: 'h2', order: 1 });
    const archived = makeHabit({ id: 'h3', order: 2, archived: true });

    assert.equal(calculateDailyMomentumStreak([], {}, '2026-12-06'), 0);

    const archivedOnlyLogs: HabitLogs = {
      '2026-12-05': { h3: true },
      '2026-12-06': { h3: true },
    };
    assert.equal(calculateDailyMomentumStreak([archived], archivedOnlyLogs, '2026-12-06'), 0);
    assert.equal(calculateDailyMomentumStreak([h1, archived], archivedOnlyLogs, '2026-12-06'), 0);

    // Different active habits checked on consecutive days crossing month boundary
    const mixedLogs: HabitLogs = {
      '2026-11-30': { h1: true },
      '2026-12-01': { h2: true },
      '2026-12-02': { h1: true },
      '2026-12-04': { h1: true }, // future relative to Dec 3
    };
    // Today (Dec 3) unchecked, yesterday (Dec 2), Dec 1, Nov 30 checked -> 3-day momentum streak
    assert.equal(calculateDailyMomentumStreak([h1, h2, archived], mixedLogs, '2026-12-03'), 3);
    // On Dec 2 (today checked) -> 3
    assert.equal(calculateDailyMomentumStreak([h1, h2, archived], mixedLogs, '2026-12-02'), 3);
  });

  it('calculates weekly consistency excluding archived habits and future days, clamping percentage at 100', () => {
    const weekDays = getWeekDays('2026-12-06', 1); // Nov 30 .. Dec 6
    assert.deepEqual(calculateWeeklyConsistency([], {}, weekDays, '2026-12-06'), {
      completed: 0,
      target: 0,
      percentage: 0,
    });

    // 6 active habits * 7 = 42 target; 36 check-ins -> 86%
    const sixHabits = Array.from({ length: 6 }, (_, i) =>
      makeHabit({ id: `h${i + 1}`, order: i, targetDaysPerWeek: 7 }),
    );
    const archived = makeHabit({ id: 'arch', order: 6, archived: true, targetDaysPerWeek: 7 });
    const logs: HabitLogs = {};
    // 6 days * 6 active habits = 36 check-ins; plus archived check-in ignored; plus future day ignored
    for (const day of weekDays.slice(0, 6)) {
      logs[day] = {
        h1: true,
        h2: true,
        h3: true,
        h4: true,
        h5: true,
        h6: true,
        arch: true,
      };
    }
    // Mark Dec 6 as checked, but evaluate as of Dec 5 so Dec 6 is a future day
    logs['2026-12-06'] = { h1: true, h2: true };
    const result = calculateWeeklyConsistency(
      [...sixHabits, archived],
      logs,
      weekDays,
      '2026-12-06',
    );
    assert.equal(result.target, 42);
    assert.equal(result.completed, 38); // 36 + 2 on Dec 6

    const asOfDec5 = calculateWeeklyConsistency(
      [...sixHabits, archived],
      logs,
      weekDays,
      '2026-12-05',
    );
    assert.deepEqual(asOfDec5, { completed: 36, target: 42, percentage: 86 });

    // Over-target clamping: 1 habit with target 3d/wk checked 5 times -> completed 5, percentage 100
    const lowTarget = makeHabit({ id: 'lt', targetDaysPerWeek: 3 });
    const overLogs: HabitLogs = {
      '2026-11-30': { lt: true },
      '2026-12-01': { lt: true },
      '2026-12-02': { lt: true },
      '2026-12-03': { lt: true },
      '2026-12-04': { lt: true },
    };
    assert.deepEqual(calculateWeeklyConsistency([lowTarget], overLogs, weekDays, '2026-12-06'), {
      completed: 5,
      target: 3,
      percentage: 100,
    });
  });

  it('selects top active streak habit with deterministic tie-breaking and excludes archived/zero streaks', () => {
    const hA = makeHabit({ id: 'hA', name: 'Alpha', order: 1 });
    const hB = makeHabit({ id: 'hB', name: 'Beta', order: 0 });
    const hC = makeHabit({ id: 'hC', name: 'Gamma', order: 2 });
    const hArch = makeHabit({ id: 'hArch', name: 'Archived', order: 0, archived: true });

    assert.equal(getTopActiveStreakHabit([], {}, 1, '2026-12-06'), null);
    assert.equal(getTopActiveStreakHabit([hA, hB], {}, 1, '2026-12-06'), null);

    // Archived has longer streak (4) but is excluded; hA & hB tie at currentStreak 2,
    // hA wins via higher bestStreak (3 vs 2).
    const logs: HabitLogs = {
      '2026-11-20': { hA: true },
      '2026-11-21': { hA: true },
      '2026-11-22': { hA: true },
      '2026-12-03': { hArch: true },
      '2026-12-04': { hArch: true },
      '2026-12-05': { hA: true, hB: true, hArch: true },
      '2026-12-06': { hA: true, hB: true, hArch: true },
    };

    const winnerByBest = getTopActiveStreakHabit([hA, hB, hArch], logs, 1, '2026-12-06');
    assert.equal(winnerByBest?.habit.id, 'hA');
    assert.equal(winnerByBest?.stats.currentStreak, 2);
    assert.equal(winnerByBest?.stats.bestStreak, 3);

    // When both currentStreak and bestStreak tie, lowest order wins (hB order 0 < hC order 2)
    const tieLogs: HabitLogs = {
      '2026-12-05': { hB: true, hC: true },
      '2026-12-06': { hB: true, hC: true },
    };
    const winnerByOrder = getTopActiveStreakHabit([hC, hB], tieLogs, 1, '2026-12-06');
    assert.equal(winnerByOrder?.habit.id, 'hB');
  });

  it('builds a 7-day completion trail ending at endDateKey across month boundaries', () => {
    const logs: HabitLogs = {
      '2026-02-24': { h1: true },
      '2026-02-28': { h1: true },
      '2026-03-02': { h1: true },
    };

    const trail = getHabitWeekTrail('h1', logs, '2026-03-02');
    assert.equal(trail.length, 7);
    assert.deepEqual(
      trail.map((t) => t.dateKey),
      [
        '2026-02-24',
        '2026-02-25',
        '2026-02-26',
        '2026-02-27',
        '2026-02-28',
        '2026-03-01',
        '2026-03-02',
      ],
    );
    assert.deepEqual(
      trail.map((t) => t.completed),
      [true, false, false, false, true, false, true],
    );
    assert.deepEqual(
      trail.map((t) => t.isEndDay),
      [false, false, false, false, false, false, true],
    );
  });
});
