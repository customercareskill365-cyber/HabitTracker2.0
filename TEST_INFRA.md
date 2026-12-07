# Test Infrastructure — GOGIGI HabitTracker2.0

## 1. Unit Tests (`tests/unit/`)

Executed via `npm test` (`node --test "tests/unit/*.test.ts"`):

- `tests/unit/dates.test.ts` — local `YYYY-MM-DD` formatting, leap-year/DST/month rollovers, `isFutureDate`, `getWeekDays`, `getMonthGrid`, Stitch date kickers & weekday abbreviations.
- `tests/unit/habits.test.ts` — `HABIT_COLORS`, `HABIT_ICON_IDS`, `TIME_OF_DAY_OPTIONS`, `calculateHabitStats`, `calculateDailyMomentumStreak`, `calculateWeeklyConsistency`, `getTopActiveStreakHabit`, `getHabitWeekTrail`.
- `tests/unit/reminders.test.ts` — `parseReminderTime` (`00:xx` midnight precision) and `useHabitStore` pure transitions (`applyRestoreHabit`, `applyLoadStarters`, `applyDeleteHabit`, `applyReorderHabit`).
- `tests/unit/storage.test.ts` — `v2` showcase seeding on fresh install, `v1 -> v2` dark-theme migration, `Reset All Data` empty state preservation, `QuotaExceededError` handling, `clearNotifiedKeys`, local-date backup filenames, and strict JSON import rejection.
- `tests/unit/regressions.test.ts` — `Object.prototype` habit ID isolation (`hasOwn`), monotonic `clampWeeklyTarget`, and throwing `localStorage` getter resilience.

Current status: **56 / 56 passing** across 8 suites.

---

## 2. Playwright E2E Suite (`e2e/run_e2e.py`)

Powered by `/opt/pyenv/shims/python` + `playwright.sync_api` against the built `vite preview` server (`dist/`):

| Test | Coverage |
|---|---|
| `01_fresh_install_stitch_showcase_and_tokens` | Desktop (`1280×1024`), Tablet (`768×1024`), Mobile (`390×884`) Cyber Cobalt Dark tokens, `Barlow Condensed` responsive H1 scale, zero shadow/blur, zero overflow, `Today \| Streaks \| Routines \| Settings` tabs, 6-habit initial state (`4 / 6`, `67%`) |
| `02_legacy_v1_migration_upgrades_to_cyber_cobalt_dark` | Upgrades `v1` `theme: 'system'` on light OS to Cyber Cobalt Dark for both empty and populated user stores |
| `03_today_checkin_filter_chips_and_progress_sync` | Full-card check/uncheck (`aria-pressed`, `Done` / `Check in`), SVG radial ring `stroke-dashoffset`, Mobile progress bar, and `All / Remaining / Completed` filter chips |
| `04_week_strip_past_day_backfill_and_return_to_today` | Selecting past tiles in `week-strip`, future-day disabling, historical toggle persistence, and `Back to Today` (`week-today-btn`) |
| `05_manage_mode_reorder_edit_archive_and_2step_delete` | `Manage` toggle (`toggle-manage-habits`), ↑/↓ reorder across reloads, editing, archiving, and 2-step permanent deletion purging logs |
| `06_new_daily_habit_modal_create_escape_and_backdrop` | Modal auto-focus, `Escape` dismiss, creating a `Night` habit (`5d/wk`) starting at `0d streak` with JSX-safe escaping |
| `07_streaks_kpis_monthly_calendar_and_past_day_inspector` | `Streaks` KPIs (`Check-ins`, `Best Streak`), Monthly Calendar past-day inspector, single-habit filter toggling, and month navigation |
| `08_routines_grouping_toggle_reorder_and_add_in_window` | `Morning / Afternoon / Evening / Night / All Day` groupings, live completion counts, inline check-in, and window-specific `+ Add` |
| `09_settings_profile_theme_week_start_reminders_json_and_reset` | Display Name sidebar sync, Light/Dark switching + WCAG contrast, `00:05` midnight reminder banner, local-date JSON export, invalid/confirmed JSON import, and 2-step Reset All |
| `10_offline_pwa_service_worker_reload_and_crud` | Workbox Service Worker registration/activation, offline reload, and offline check-in persistence |

Current status: **10 / 10 passing**.

### Running E2E Tests
```bash
npm run build
/opt/pyenv/shims/python e2e/run_e2e.py
# With viewport x theme screenshots:
/opt/pyenv/shims/python e2e/run_e2e.py --screenshots-dir /tmp/gogigi_screenshots
```
