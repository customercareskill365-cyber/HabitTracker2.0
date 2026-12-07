import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  addDays,
  formatHeaderDate,
  formatStitchDateCompact,
  formatStitchDateKicker,
  getMonthGrid,
  getShortWeekdayNames,
  getWeekDays,
  getWeekdayAbbrev1,
  getWeekdayAbbrev3,
  isFutureDate,
  isValidDateKey,
  parseDateKey,
  toDateKey,
} from '../../src/utils/dates.ts';

describe('dates utilities', () => {
  it('formats and parses local date keys accurately without UTC drift', () => {
    const dt = new Date(2026, 0, 5); // Jan 5, 2026
    assert.equal(toDateKey(dt), '2026-01-05');

    const parsed = parseDateKey('2026-12-06');
    assert.equal(parsed.getFullYear(), 2026);
    assert.equal(parsed.getMonth(), 11);
    assert.equal(parsed.getDate(), 6);
    assert.equal(toDateKey(parsed), '2026-12-06');
  });

  it('adds and subtracts days across month, year, and leap-year boundaries', () => {
    assert.equal(addDays('2024-02-28', 1), '2024-02-29');
    assert.equal(addDays('2024-02-29', 1), '2024-03-01');
    assert.equal(addDays('2026-02-28', 1), '2026-03-01');
    assert.equal(addDays('2026-03-01', -1), '2026-02-28');
    assert.equal(addDays('2026-12-31', 1), '2027-01-01');
    assert.equal(addDays('2026-01-01', -1), '2025-12-31');
  });

  it('validates real calendar date keys and rejects impossible dates', () => {
    assert.equal(isValidDateKey('2026-12-06'), true);
    assert.equal(isValidDateKey('2024-02-29'), true);
    assert.equal(isValidDateKey('2026-02-29'), false);
    assert.equal(isValidDateKey('2026-02-30'), false);
    assert.equal(isValidDateKey('2026-13-01'), false);
    assert.equal(isValidDateKey('2026-00-10'), false);
    assert.equal(isValidDateKey('2026-2-6'), false);
    assert.equal(isValidDateKey('0050-01-01'), false);
    assert.equal(isValidDateKey('not-a-date'), false);
    assert.equal(isValidDateKey(null), false);
    assert.equal(isValidDateKey(20261206), false);
  });

  it('detects future dates relative to todayKey', () => {
    assert.equal(isFutureDate('2026-12-05', '2026-12-06'), false);
    assert.equal(isFutureDate('2026-12-06', '2026-12-06'), false);
    assert.equal(isFutureDate('2026-12-07', '2026-12-06'), true);
  });

  it('computes 7-day weeks for both Monday and Sunday week starts', () => {
    // 2026-12-06 is a Sunday
    const monWeek = getWeekDays('2026-12-06', 1);
    assert.deepEqual(monWeek, [
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
    ]);

    const sunWeek = getWeekDays('2026-12-06', 0);
    assert.deepEqual(sunWeek, [
      '2026-12-06',
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
    ]);
  });

  it('generates 35-cell and 42-cell month grids with accurate inCurrentMonth flags', () => {
    // Feb 2026 starts on Sunday (28 days) -> Sunday start = 28 cells (4 rows), Monday start = 35 cells
    const febMon = getMonthGrid(2026, 1, 1);
    assert.equal(febMon.length, 35);
    assert.equal(febMon.filter((c) => c.inCurrentMonth).length, 28);

    // Nov 2026 starts on Sunday (30 days) -> Monday start needs 6 rows (42 cells)
    const novMon = getMonthGrid(2026, 10, 1);
    assert.equal(novMon.length, 42);
    assert.equal(novMon.filter((c) => c.inCurrentMonth).length, 30);
    assert.equal(novMon[6]?.dateKey, '2026-11-01');
    assert.equal(novMon[6]?.inCurrentMonth, true);
  });

  it('formats deterministic Stitch date kickers, compact dates, and weekday abbreviations', () => {
    assert.equal(formatStitchDateKicker('2026-12-06'), 'SUNDAY, DEC 6');
    assert.equal(formatStitchDateKicker('2026-01-01'), 'THURSDAY, JAN 1');
    assert.equal(formatStitchDateCompact('2026-12-06'), 'SUN, DEC 6');
    assert.equal(formatStitchDateCompact('2026-07-04'), 'SAT, JUL 4');

    assert.deepEqual(getWeekdayAbbrev3(1), ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']);
    assert.deepEqual(getWeekdayAbbrev3(0), ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']);
    assert.deepEqual(getWeekdayAbbrev1(1), ['M', 'T', 'W', 'T', 'F', 'S', 'S']);
    assert.deepEqual(getWeekdayAbbrev1(0), ['S', 'M', 'T', 'W', 'T', 'F', 'S']);
    assert.deepEqual(getShortWeekdayNames(1), ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
    assert.deepEqual(getShortWeekdayNames(0), ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
  });

  it('formats Today and Yesterday labels in formatHeaderDate', () => {
    assert.equal(formatHeaderDate('2026-12-06', '2026-12-06'), 'Today');
    assert.equal(formatHeaderDate('2026-12-05', '2026-12-06'), 'Yesterday');
    const older = formatHeaderDate('2026-12-01', '2026-12-06');
    assert.notEqual(older, 'Today');
    assert.notEqual(older, 'Yesterday');
    assert.ok(older.length > 0);
  });
});
