import { afterEach, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { GogigiData } from '../../src/types/habit.ts';
import {
  clearNotifiedKeys,
  createDefaultData,
  createShowcaseData,
  CURRENT_VERSION,
  DEFAULT_DATA,
  DEFAULT_SETTINGS,
  getBackupFilename,
  loadGogigiData,
  MEDITATION_SEED_KEY,
  NOTIFIED_KEY_PREFIX,
  parseGogigiImport,
  saveGogigiData,
  STARTER_HABITS,
  STORAGE_KEY,
} from '../../src/utils/storage.ts';

class MemoryStorage implements Storage {
  private readonly map = new Map<string, string>();
  public throwOnSet: Error | null = null;

  get length(): number {
    return this.map.size;
  }

  clear(): void {
    this.map.clear();
  }

  getItem(key: string): string | null {
    return this.map.has(key) ? (this.map.get(key) ?? null) : null;
  }

  key(index: number): string | null {
    return Array.from(this.map.keys())[index] ?? null;
  }

  removeItem(key: string): void {
    this.map.delete(key);
  }

  setItem(key: string, value: string): void {
    if (this.throwOnSet) {
      throw this.throwOnSet;
    }
    this.map.set(key, String(value));
  }
}

describe('storage utilities & hardened validation', () => {
  const originalLocalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  let mockStorage: MemoryStorage;

  beforeEach(() => {
    mockStorage = new MemoryStorage();
    Object.defineProperty(globalThis, 'localStorage', {
      value: mockStorage,
      configurable: true,
      writable: true,
    });
  });

  afterEach(() => {
    if (originalLocalStorage) {
      Object.defineProperty(globalThis, 'localStorage', originalLocalStorage);
    } else {
      Reflect.deleteProperty(globalThis, 'localStorage');
    }
  });

  it('defaults fresh installs to dark theme with 7 Stitch showcase habits (including Meditation) and returns isolated clones', () => {
    assert.equal(DEFAULT_SETTINGS.theme, 'dark');
    assert.equal(CURRENT_VERSION, 2);

    const first = loadGogigiData();
    assert.equal(first.version, 2);
    assert.equal(first.settings.theme, 'dark');
    assert.equal(first.habits.length, 7);
    assert.ok(first.habits.some((h) => h.id === 'stitch-7' && h.name === 'Meditation' && h.icon === 'meditation'));
    assert.ok(Object.keys(first.logs).length >= 14);

    first.settings.theme = 'light';
    first.habits.push({
      id: 'mut',
      name: 'Mutated',
      icon: 'zap',
      color: 'sky',
      targetDaysPerWeek: 7,
      order: 99,
      archived: false,
      createdAt: '2026-12-06T00:00:00.000Z',
    });

    assert.equal(DEFAULT_DATA.habits.length, 0);
    assert.equal(DEFAULT_DATA.settings.theme, 'dark');
    assert.equal(loadGogigiData().habits.length, 7);
    assert.equal(loadGogigiData().settings.theme, 'dark');
  });

  it('migrates legacy v1 records with user habits to v2 dark theme while preserving all habits and logs', () => {
    const legacyPayload = {
      version: 1,
      habits: [
        {
          id: 'legacy-1',
          name: 'Drink Water',
          icon: 'droplets',
          color: 'emerald',
          targetDaysPerWeek: 7,
          order: 0,
          archived: false,
          createdAt: '2025-10-01T08:00:00.000Z',
        },
      ],
      logs: {
        '2026-12-05': { 'legacy-1': true },
      },
      settings: {
        theme: 'system',
        weekStartsOn: 0,
        reminderEnabled: true,
        reminderTime: '00:15',
      },
    };
    mockStorage.setItem(STORAGE_KEY, JSON.stringify(legacyPayload));

    const loaded = loadGogigiData();
    assert.equal(loaded.version, 2);
    assert.equal(loaded.habits.length, 1);
    assert.equal(loaded.habits[0]?.id, 'legacy-1');
    assert.equal(loaded.habits[0]?.timeOfDay, undefined);
    assert.equal(loaded.settings.theme, 'dark');
    assert.equal(loaded.settings.weekStartsOn, 0);
    assert.equal(loaded.settings.reminderTime, '00:15');
    assert.equal(loaded.logs['2026-12-05']?.['legacy-1'], true);
  });

  it('preserves v2 user theme choices and empty state after Reset All Data', () => {
    const resetState: GogigiData = {
      ...createDefaultData(),
      settings: {
        ...DEFAULT_SETTINGS,
        theme: 'light',
        weekStartsOn: 0,
      },
    };
    mockStorage.setItem(STORAGE_KEY, JSON.stringify(resetState));

    const loaded = loadGogigiData();
    assert.equal(loaded.version, 2);
    assert.deepEqual(loaded.habits, []);
    assert.deepEqual(loaded.logs, {});
    assert.equal(loaded.settings.theme, 'light');
    assert.equal(loaded.settings.weekStartsOn, 0);
  });

  it('recovers cleanly from corrupted localStorage JSON to showcase defaults', () => {
    mockStorage.setItem(STORAGE_KEY, '{not-valid-json');
    const loaded = loadGogigiData();
    const expected = createShowcaseData();
    assert.equal(loaded.version, 2);
    assert.equal(loaded.habits.length, expected.habits.length);
    assert.deepEqual(
      loaded.habits.map((h) => h.name),
      expected.habits.map((h) => h.name),
    );
    assert.equal(loaded.settings.theme, 'dark');
  });

  it('returns structured SaveResult on success and QuotaExceededError', () => {
    const sample = createDefaultData();
    const okResult = saveGogigiData(sample);
    assert.deepEqual(okResult, { ok: true });
    assert.ok(mockStorage.getItem(STORAGE_KEY));

    const quotaErr = new Error('Storage full');
    quotaErr.name = 'QuotaExceededError';
    mockStorage.throwOnSet = quotaErr;
    const failResult = saveGogigiData(sample);
    assert.equal(failResult.ok, false);
    assert.ok(failResult.error && failResult.error.toLowerCase().includes('quota'));
  });

  it('removes all consecutive gogigi_notified_* keys without skipping and preserves app data', () => {
    mockStorage.setItem(STORAGE_KEY, '{"version":2}');
    mockStorage.setItem(`${NOTIFIED_KEY_PREFIX}2026-12-01`, '1');
    mockStorage.setItem(`${NOTIFIED_KEY_PREFIX}2026-12-02`, '1');
    mockStorage.setItem(`${NOTIFIED_KEY_PREFIX}2026-12-03`, '1');
    mockStorage.setItem(`${NOTIFIED_KEY_PREFIX}2026-12-04`, '1');
    mockStorage.setItem('unrelated_key', 'keep');

    clearNotifiedKeys();

    assert.equal(mockStorage.getItem(STORAGE_KEY), '{"version":2}');
    assert.equal(mockStorage.getItem('unrelated_key'), 'keep');
    assert.equal(mockStorage.getItem(`${NOTIFIED_KEY_PREFIX}2026-12-01`), null);
    assert.equal(mockStorage.getItem(`${NOTIFIED_KEY_PREFIX}2026-12-02`), null);
    assert.equal(mockStorage.getItem(`${NOTIFIED_KEY_PREFIX}2026-12-03`), null);
    assert.equal(mockStorage.getItem(`${NOTIFIED_KEY_PREFIX}2026-12-04`), null);
  });

  it('generates local-date backup filenames and defines timeOfDay on all 7 Stitch starter habits', () => {
    assert.equal(getBackupFilename('2026-12-06'), 'gogigi-backup-2026-12-06.json');
    assert.equal(STARTER_HABITS.length, 7);
    assert.ok(STARTER_HABITS.some((s) => s.name === 'Meditation' && s.icon === 'meditation'));
    for (const starter of STARTER_HABITS) {
      assert.ok(starter.timeOfDay);
    }
  });

  it('upgrades existing 6-habit Stitch workspaces once to include Meditation while leaving custom workspaces untouched', () => {
    const legacy6 = createShowcaseData('2026-12-06');
    legacy6.habits = legacy6.habits.slice(0, 6);
    mockStorage.setItem(STORAGE_KEY, JSON.stringify(legacy6));

    const upgraded = loadGogigiData();
    assert.equal(upgraded.habits.length, 7);
    assert.ok(upgraded.habits.some((h) => h.id === 'stitch-7' && h.icon === 'meditation'));
    assert.equal(mockStorage.getItem(MEDITATION_SEED_KEY), '1');

    // Subsequent loads respect user changes and do not re-seed if user deletes stitch-7
    upgraded.habits = upgraded.habits.filter((h) => h.id !== 'stitch-7');
    mockStorage.setItem(STORAGE_KEY, JSON.stringify(upgraded));
    assert.equal(loadGogigiData().habits.length, 6);

    // Non-Stitch custom workspaces remain completely untouched
    mockStorage.clear();
    const custom: GogigiData = {
      ...createDefaultData(),
      habits: [
        {
          id: 'custom-1',
          name: 'Custom One',
          icon: 'zap',
          color: 'sky',
          targetDaysPerWeek: 7,
          order: 0,
          archived: false,
          createdAt: '2026-12-01T00:00:00.000Z',
        },
      ],
    };
    mockStorage.setItem(STORAGE_KEY, JSON.stringify(custom));
    assert.deepEqual(
      loadGogigiData().habits.map((h) => h.id),
      ['custom-1'],
    );
  });

  it('strictly rejects malformed JSON and invalid import structures', () => {
    const invalidPayloads = [
      '{broken',
      'null',
      '[]',
      '"hello"',
      '{}',
      JSON.stringify({ habits: 'not-array', logs: {} }),
      JSON.stringify({ habits: [], logs: null }),
      JSON.stringify({ habits: [], logs: [] }),
      JSON.stringify({ habits: [], logs: 'bad' }),
      JSON.stringify({ habits: [], logs: {}, settings: null }),
      JSON.stringify({ habits: [], logs: {}, settings: [] }),
      JSON.stringify({ habits: [{}], logs: {} }),
      JSON.stringify({ habits: [{ id: '   ', name: 'Valid' }], logs: {} }),
      JSON.stringify({ habits: [{ id: 'h1', name: '   ' }], logs: {} }),
      JSON.stringify({ habits: [null], logs: {} }),
      JSON.stringify({ habits: [], logs: { '2026-12-06': null } }),
      JSON.stringify({ habits: [], logs: { '2026-12-06': [] } }),
      JSON.stringify({ habits: [], logs: { '2026-12-06': 'bad' } }),
    ];

    for (const payload of invalidPayloads) {
      assert.throws(() => parseGogigiImport(payload), Error, `Expected rejection for: ${payload}`);
    }
  });

  it('sanitizes fields, clamps targetDaysPerWeek, guards prototype keys, and round-trips valid backups', () => {
    const rawImport =
      '{"version":1,"habits":[' +
      '{"id":"h1","name":"  Focus  ","description":" Deep work ","icon":"invalid-icon","color":"invalid-color","targetDaysPerWeek":99,"timeOfDay":"night","order":0,"archived":false,"createdAt":"2026-01-01T00:00:00.000Z"},' +
      '{"id":"h2","name":"Stretch","icon":"flame","color":"teal","targetDaysPerWeek":0,"timeOfDay":"bogus","order":1,"archived":true,"createdAt":"2026-01-02T00:00:00.000Z"},' +
      '{"id":"h1","name":"Duplicate ID Ignored","icon":"zap","color":"sky","targetDaysPerWeek":5,"order":2,"archived":false,"createdAt":"2026-01-03T00:00:00.000Z"}' +
      '],"logs":{' +
      '"2026-12-06":{"h1":true,"h2":false,"__proto__":true,"constructor":true},' +
      '"2026-02-30":{"h1":true}' +
      '},"settings":{"theme":"system","weekStartsOn":0,"reminderEnabled":true,"reminderTime":"25:00"}}';

    const imported = parseGogigiImport(rawImport);
    assert.equal(imported.version, 2);
    assert.equal(imported.habits.length, 2);
    assert.equal(imported.habits[0]?.name, 'Focus');
    assert.equal(imported.habits[0]?.description, 'Deep work');
    assert.equal(imported.habits[0]?.icon, 'target');
    assert.equal(imported.habits[0]?.color, 'sky');
    assert.equal(imported.habits[0]?.targetDaysPerWeek, 7);
    assert.equal(imported.habits[0]?.timeOfDay, 'night');

    assert.equal(imported.habits[1]?.targetDaysPerWeek, 1);
    assert.equal(imported.habits[1]?.timeOfDay, undefined);
    assert.equal(imported.habits[1]?.archived, true);

    assert.deepEqual(imported.logs, { '2026-12-06': { h1: true } });
    assert.equal(imported.settings.theme, 'system');
    assert.equal(imported.settings.weekStartsOn, 0);
    assert.equal(imported.settings.reminderEnabled, true);
    assert.equal(imported.settings.reminderTime, '09:00');
    assert.equal(imported.settings.profileName, 'Gogigi');

    // Valid midnight reminder time round-trips cleanly
    const validBackup: GogigiData = {
      ...imported,
      settings: {
        ...imported.settings,
        reminderTime: '00:05',
      },
    };
    const roundTripped = parseGogigiImport(JSON.stringify(validBackup));
    assert.deepEqual(roundTripped, validBackup);
  });
});
