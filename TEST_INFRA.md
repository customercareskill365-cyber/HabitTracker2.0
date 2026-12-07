# Test Infrastructure — GOGIGI HabitTracker2.0 E2E Suite

## 1. Test Philosophy

GOGIGI HabitTracker2.0 uses an **opaque-box, requirement-driven End-to-End (E2E) testing strategy** powered by Python Playwright (`playwright.sync_api`) against the real production Vite/PWA build (`vite preview`).

### Core Principles
- **Strict Opaque-Box Discipline:** Every test case is derived exclusively from user requirements (`ORIGINAL_REQUEST.md`), shared system contracts (`PROJECT.md` Feature Inventory `F01`–`F15` & Interface Contracts `§1`–`§4`), and the `Gogigi — Cyber Cobalt` UI/UX design specification (`stitch_gogigi_habit_tracker_ui.zip`). Tests NEVER inspect `src/` internals, private React hooks, component state, or unstable CSS utility hashes.
- **Contract-First Targeting:** Interactions bind strictly to the canonical `data-testid` registry in `PROJECT.md § Interface Contracts §4`, semantic WAI-ARIA attributes (`role="dialog"`, `aria-modal`, `aria-current="page"`, `aria-pressed`, `aria-checked`, `disabled`, `data-status`), and computed browser styles (canvas-normalized sRGB colors, border widths/radii, typography families, `tabular-nums`, zero `box-shadow`, zero `backdrop-filter` blur, and zero horizontal viewport overflow).
- **Per-Test Isolation:** A single headless Chromium process is shared across the run for speed, while **every test executes inside its own fresh `browser.new_context()`** (isolated `localStorage`, `sessionStorage`, Service Worker state, viewport, `color_scheme`, `reduced_motion`, `timezone_id`, and download sandbox) guaranteed to close in `finally:`.
- **Deterministic Clocks & Local Timezones:** Time-, streak-, calendar-, backup-filename-, and reminder-sensitive tests pin `page.clock.install(time=...)` with explicit RFC3339 timezone offsets (`Z` or `±HH:MM`) and explicit `timezone_id` (e.g., `UTC` or `America/Los_Angeles`). Tests never depend on host system weekday or UTC drift.
- **Anti-Fragile Black-Box Adaptation:**
  - Multi-shell responsive controls (`nav-*`, `new-habit-btn`, `theme-quick-toggle`, `hero-streak-value`, etc.) always target `:visible` elements while preserving Playwright strict mode.
  - One-shot `localStorage` seeding uses a `sessionStorage`-guarded IIFE inside `page.add_init_script(...)` so pre-paint FOUC scripts read seeded state on initial load without ever re-seeding across `page.reload()` or after Reset All.
  - Computed CSS Color 4 values (`oklab(...)`, `oklch(...)`, `color(srgb ...)`, `rgba(...)`) emitted by Tailwind CSS v4 opacity modifiers are normalized via exact Oklab math and in-page 1×1 `<canvas>` sRGB pixel readouts (`±2`–`±3` RGB tolerance).
  - Browser `Notification` permissions are deterministically mocked via `Object.defineProperty(window, "Notification", ...)` inside an IIFE `add_init_script` (avoiding Chromium headless's hardcoded native `Notification.permission === "denied"`).
  - Storage seeding adapts automatically to the live app's `gogigi_data_v1` `logs` and `weekStartsOn` format via a single cached opaque-box UI probe (`get_app_schema`), requiring zero assumptions about private storage serialization internals.
- **Honest Failure Semantics:** Zero stubbed tests, zero skipped assertions, and zero swallowed errors. `e2e/run_e2e.py` exits `0` **only** when 100% of executed tests pass (`1` on any failure, `2` on 0 matched tests or server preflight failure).

---

## 2. Feature Inventory (F01–F15)

All 15 features defined in `PROJECT.md` are mapped to dedicated Tier 1 (Happy Path) and Tier 2 (Boundary & Corner Cases) coverage, plus Tier 3 pairwise combinations and Tier 4 user journeys:

| # | Feature | Milestone | Core UI / Storage Contracts (`PROJECT.md §4`) | Owning Modules | T1 | T2 |
|---|---|---|---|---|---:|---:|
| **F01** | Cyber Cobalt Dark Design System | M1 | 37 exact dark hex tokens (`#040E1E`→`#2F3A4B`, `#38BDF8`, `#8ED5FF`, `#00E3FD`, `#BDF4FF`), 1px borders, `6px`/`8px`/`9999px` radii, zero shadows/blur, `prefers-reduced-motion` | `tier1_design_shell.py`, `tier2_design_shell.py` | 6 | 6 |
| **F02** | Light / Dark / System Theme Toggle | M1, M3 | `theme-quick-toggle`, `theme-option-dark`, `theme-option-light`, `theme-option-system`, Arctic Cobalt Light (`#F3F7FC`), pre-paint FOUC script, `<meta name="theme-color">` | `tier1_design_shell.py`, `tier2_design_shell.py` | 6 | 6 |
| **F03** | Tri-Family Typography Scale | M1 | `Barlow Condensed` (600/700), `Commissioner` (400/500/600), `Fragment Mono` (`tabular-nums`), responsive H1 (`48/36/32px`), zero Material Symbols | `tier1_design_shell.py`, `tier2_design_shell.py` | 6 | 6 |
| **F04** | Responsive 3-Breakpoint App Shell | M1 | `nav-today`, `nav-calendar`, `nav-stats`, `nav-settings` (`aria-current="page"`), Mobile bottom bar (`390x844`), Tablet 4-tab top bar incl. Settings (`768x1024`), Desktop `240px` left rail + Local-First footer (no `"Maya Lin"`) | `tier1_design_shell.py`, `tier2_design_shell.py` | 6 | 6 |
| **F05** | Local-First Persistence & Hardened Storage | M1, M3 | `gogigi_data_v1` (`version: 1`), legacy load without `timeOfDay`, corrupt `logs` & target sanitization, `QuotaExceededError` resilience, `reset-all-btn` → `reset-all-confirm-btn` clearing `gogigi_notified_*` | `tier1_design_shell.py`, `tier2_design_shell.py` | 6 | 6 |
| **F06** | Offline-First PWA & Cyber Cobalt Icons | M1, M3 | Web App Manifest (`#091424`, standalone, no portrait lock, non-duplicate `192`/`512` Cyber Cobalt PNGs), `apple-touch-icon`, SW offline reload/CRUD, inline Lucide SVGs, `beforeinstallprompt` | `tier1_design_shell.py`, `tier2_design_shell.py` | 6 | 6 |
| **F07** | Hero Streak Momentum Banner & Daily Progress Visualizations | M2 | `hero-streak-banner`, `hero-streak-value`, `hero-remaining-text`, `weekly-consistency`, `daily-progress-percent`, `daily-progress-ratio`, `progress-ring-svg`, `progress-linear-bar`, `top-habit-streak-card`, `remaining-focus-card` | `tier1_today_modal.py`, `tier2_today_modal.py` | 6 | 6 |
| **F08** | Interactive 7-Day Week Strip | M2 | `week-strip`, `week-prev-btn`, `week-next-btn`, `week-today-btn`, `week-day-YYYY-MM-DD` (`aria-pressed`, `disabled` future dates), semantic completion dots (`#00E3FD`/`#38BDF8`/hollow), Mon/Sun alignment | `tier1_today_modal.py`, `tier2_today_modal.py` | 6 | 6 |
| **F09** | Habit Filter Chips & Empty States | M2 | `filter-all`, `filter-remaining`, `filter-completed` (`aria-pressed`), `today-empty-state`, `load-starters-btn`, `filter-empty-state`, Desktop helper hint, Mobile horizontal scroll bar | `tier1_today_modal.py`, `tier2_today_modal.py` | 6 | 6 |
| **F10** | Interactive Habit Cards & Reordering | M2 | `habit-card-<id>`, `habit-toggle-<id>` (`aria-pressed`, Enter/Space), `habit-trail-<id>`, sibling `habit-up-<id>`, `habit-down-<id>`, `habit-edit-<id>`, `focus-within`, filtered reorder guard, XSS escaping | `tier1_today_modal.py`, `tier2_today_modal.py` | 6 | 6 |
| **F11** | Create / Edit / Archive / Delete Habit Modal | M2 | `habit-modal` (`role="dialog" aria-modal="true"`), `habit-name-input`, `habit-desc-input`, `habit-time-select` (incl. `night`), `habit-target-1..7`, `habit-color-*` (8), `habit-icon-*` (16), `habit-archive-btn`, `habit-delete-btn` → `habit-delete-confirm-btn`, `Escape`/backdrop dismiss | `tier1_today_modal.py`, `tier2_today_modal.py` | 6 | 6 |
| **F12** | Monthly Calendar History View | M3 | `calendar-view`, `calendar-month-label`, `calendar-prev-month`, `calendar-next-month`, `calendar-today-btn`, `calendar-filter-all`, `calendar-filter-<id>`, `calendar-day-YYYY-MM-DD`, `calendar-day-detail`, `calendar-detail-toggle-<id>` | `tier1_secondary.py`, `tier2_secondary.py` | 6 | 6 |
| **F13** | Streaks & Completion Analytics + Archive Manager | M3 | `stats-view`, `stat-total-checkins`, `stat-best-streak`, `stat-30d-avg`, `stat-habit-<id>`, `archived-habits-section`, `archive-restore-<id>` (collision-free `maxOrder+1`), `archive-delete-<id>` → `archive-delete-confirm-<id>` | `tier1_secondary.py`, `tier2_secondary.py` | 6 | 6 |
| **F14** | JSON Backup Export & Validated Import | M1, M3 | `export-json-btn` (local-date filename `gogigi-backup-YYYY-MM-DD.json`), `import-json-input`, `import-confirm-btn`, `import-cancel-btn`, `import-status-message` (`data-status="success\|error"`), strict rejection of malformed JSON & `null`/array `logs` | `tier1_secondary.py`, `tier2_secondary.py` | 6 | 6 |
| **F15** | Daily Browser Reminders & Week-Start Settings | M1, M3 | `week-start-mon`, `week-start-sun`, `reminder-toggle`, `reminder-time-input`, `reminder-permission-warning`, `reminder-banner`, `reminder-banner-dismiss`, `00:xx` midnight precision & midnight day rollover | `tier1_secondary.py`, `tier2_secondary.py` | 6 | 6 |

---

## 3. Test Architecture

### Runtime Stack
- **Python:** `/opt/pyenv/shims/python` (`Python 3.12.16`)
- **Playwright:** `playwright` `1.65.2` (`playwright.sync_api`)
- **Browser:** Pre-cached headless Chromium (`/opt/ms-playwright/chromium-1255`, Chromium `159.x`)
- **Preview Server:** `npx --no-install vite preview --host 127.0.0.1 --port <free-port> --strictPort --clearScreen false` against built `dist/`

### Modular Directory Layout (`e2e/`)
```text
e2e/
├── __init__.py              # Package metadata
├── registry.py              # RunContext, TestCase, @register_test (uniqueness & tier checks), loader & filter
├── helpers.py               # Cyber/Arctic token maps, Oklab/canvas color normalizer, black-box schema probe,
│                            # one-shot localStorage seeder, RFC3339 clock & Notification mocks, layout/a11y assertions
├── tier1_design_shell.py    # Tier 1 Happy Path: F01–F06 (36 tests)
├── tier1_today_modal.py     # Tier 1 Happy Path: F07–F11 (30 tests)
├── tier1_secondary.py       # Tier 1 Happy Path: F12–F15 (24 tests)
├── tier2_design_shell.py    # Tier 2 Boundary & Corner Cases: F01–F06 (36 tests)
├── tier2_today_modal.py     # Tier 2 Boundary & Corner Cases: F07–F11 (30 tests)
├── tier2_secondary.py       # Tier 2 Boundary & Corner Cases: F12–F15 (24 tests)
├── tier3_cross_feature.py   # Tier 3 Cross-Feature Pairwise Combinations (18 tests)
├── tier4_journeys.py        # Tier 4 Real-World Multi-Step User Journeys (9 tests)
└── run_e2e.py               # CLI entry point, PreviewServer process-group lifecycle, browser pool, screenshot matrix
```

### Runner CLI Specification (`e2e/run_e2e.py`)
```bash
/opt/pyenv/shims/python e2e/run_e2e.py [OPTIONS]
```

| Flag | Description |
|---|---|
| `--tier {1,2,3,4,all}` | Select tier to list or run (default: `all`). |
| `--list` | Enumerate matching tests, per-feature `F01`–`F15` counts, and threshold check without starting Vite or Chromium (exits `0`). |
| `--base-url URL` | Connect to an already running HTTP server (skips spawning `vite preview`). |
| `--screenshots-dir DIR` | Capture all 6 canonical viewport × theme visual verification PNGs (`mobile_dark.png`, `mobile_light.png`, `tablet_dark.png`, `tablet_light.png`, `desktop_dark.png`, `desktop_light.png`) plus supplementary view captures (`DIR/views/{calendar,streaks,settings,modal}_dark.png`). |
| `--screenshots-only` | Capture visual screenshots into `--screenshots-dir` and exit without executing test cases. |
| `--filter PATTERN` | Case-insensitive regex/substring match across test `id`, `feature`, `description`, and `tags`. Exits `2` if 0 tests match when executing. |
| `--fail-fast` | Stop immediately after the first failed test while still tearing down Chromium and `vite preview` cleanly. |
| `--timeout-ms INT` | Override default Playwright timeout in milliseconds (default: `10000`). |

### Preview Server & Isolation Lifecycle
1. When `--base-url` is omitted, `PreviewServer` checks `dist/index.html`, allocates an ephemeral localhost port via `socket.bind(("127.0.0.1", 0))`, spawns `npx --no-install vite preview --host 127.0.0.1 --port <port> --strictPort --clearScreen false` inside a dedicated process group (`start_new_session=True`), drains stdout on a daemon thread, and polls HTTP readiness up to `15s`.
2. Shutdown is guaranteed via `os.killpg(os.getpgid(proc.pid), signal.SIGTERM)` (with `SIGKILL` escalation) in `finally:`, `atexit`, and `SIGINT`/`SIGTERM` handlers so no orphan Vite/Node processes linger.
3. One Chromium instance is launched for the run; each test opens its own `open_app_context(...)` context manager with isolated `browser.new_context(accept_downloads=True, ...)`, `ConsoleErrorCollector`, and guaranteed `context.close()`.

### Visual Verification Screenshot Matrix (`--screenshots-dir`)
| File | Viewport | Theme | Key Visual Verification Targets |
|---|---|---|---|
| `mobile_dark.png` | `390×844` | Cyber Cobalt Dark | Top header, linear progress bar, 1-letter week strip, 4-tab fixed bottom nav, zero overflow |
| `mobile_light.png` | `390×844` | Arctic Cobalt Light | Light palette contrast (`#F3F7FC`/`#FFFFFF`/`#091424`), zero drop shadows, crisp 1px borders |
| `tablet_dark.png` | `768×1024` | Cyber Cobalt Dark | Top nav with **all 4 tabs including Settings**, 7/5 split, `w-32` SVG ring, Top Habit Streak card |
| `tablet_light.png` | `768×1024` | Arctic Cobalt Light | Arctic Cobalt Light tokens across 4-tab tablet shell and SVG ring |
| `desktop_dark.png` | `1280×1024` | Cyber Cobalt Dark | `240px` left rail, Local-First footer (no `"Maya Lin"`), Hero Streak Banner, `w-36` SVG ring, right-rail insights |
| `desktop_light.png` | `1280×1024` | Arctic Cobalt Light | Full Arctic Cobalt Light desktop layout with sharp `6px`/`8px` geometry and zero shadows |

---

## 4. Real-World Application Scenarios (Tier 4 Journeys)

All 9 multi-step journeys live in `e2e/tier4_journeys.py`:

| Journey ID | Persona & Viewport | Step-by-Step Real-World Flow |
|---|---|---|
| **`T4-01_new_user_onboarding_to_perfect_day`** | New User Onboarding (`1280×1024`) | Lands in Cyber Cobalt Dark on `today-empty-state` → loads starter habits → creates `"Night Meditation"` (`night`, `target=5`, `indigo`, `moon`) → completes all habits via click, `Enter`, and `Space` → checks `Remaining` (`filter-empty-state`) → verifies `100%` SVG ring (`stroke-dashoffset ≈ 0`) & `1-DAY STREAK` → reloads and confirms persistence. |
| **`T4-02_mobile_commuter_daily_workflow`** | Mobile Commuter (`390×844`) | Verifies 4-tab fixed bottom nav & zero horizontal overflow → creates 3 habits via bottom-anchored sheet → completes 2/3 watching linear bar (~`67%`) & filter chips → backfills yesterday in `Calendar` → verifies `2`-day best streak & `3` total check-ins in `Streaks` → switches to Light mode via header quick toggle → reloads and verifies Light mode & layout integrity. |
| **`T4-03_retroactive_week_and_month_catchup`** | Returning Traveler (`1280×1024`, `2026-12-10`) | Creates 2 habits → confirms future Friday tile is disabled → backfills 3 current-week days and 1 previous-week day via `week-strip` & `week-prev-btn` (verifying selected-week `X/Y wk`) → jumps via `week-today-btn` and checks in today (`5-DAY STREAK`) → backfills Nov 30 via Calendar single-habit mode & Dec 5 via All-Habits day detail → verifies exact `7` total check-ins & `5` best streak in `Streaks`. |
| **`T4-04_tablet_habit_lifecycle_mastery`** | Tablet Power User (`768×1024`) | Verifies all 4 top-nav tabs including `Settings` → creates 3 habits (`Alpha`, `Beta`, `Gamma`) → logs 3-day streak on `Beta` + 1 day on `Alpha` → reorders (`Gamma` to top) → edits `Beta` → `Beta Pro` (`evening`, `target=6`, `teal`) preserving 3d streak → archives & restores `Beta Pro` confirming unique collision-free `order` & intact streak → archives `Alpha`, confirms 1-click delete abort survives reload, then completes 2-step delete purging `Alpha` & its logs. |
| **`T4-05_backup_export_malformed_defense_reset_restore`** | Cross-Device Backup (`1280×1024`, `America/Los_Angeles`) | Populates active `night` habit, archived habit, logs, Light theme, Sunday week-start → exports `gogigi-backup-2026-12-06.json` at `20:30 PST` (verifying local date when UTC is `2026-12-07`) → uploads `{invalid`, `logs: null`, `logs: []` (all rejected with `data-status="error"`) → cancels overwrite guard → runs 2-step Reset All (verifying `gogigi_notified_*` cleared) → imports backup → reloads & confirms 100% restoration. |
| **`T4-06_midnight_reminder_denied_permission_and_rollover`** | Night Owl (`1280×1024`, Clock `23:58Z`) | Under mocked `Notification.permission='denied'`, creates 2 habits → enables `00:05` reminder verifying `reminder-permission-warning` → advances to `00:04` (hidden) → advances to `00:06` (`reminder-banner` visible, proving zero `09:05` coercion) → dismisses banner → fast-forwards 24h across next midnight (banner re-appears after rollover) → completes both habits (banner auto-clears). |
| **`T4-07_legacy_upgrade_and_offline_airplane_mode`** | Legacy PWA User (`1280×1024`, Offline) | Loads legacy v1 storage (no `timeOfDay`, saved Light theme, 2d streak) verifying Light theme preserved & `All Day` shown → confirms SW controller active → sets `context.set_offline(True)` → creates habit, checks in, toggles Dark mode, navigates all 4 views, exports JSON backup offline → restores online, reloads, and verifies zero data loss. |
| **`T4-08_keyboard_only_accessibility_power_user`** | Keyboard-Only User (`1280×1024`) | Loads starters → selects Sunday week-start → opens modal via `Enter`, discards draft via `Escape` → creates `"Read <C++> & 'Rust'"` via keyboard (verifying JSX escaping) → toggles via `Enter`/`Space` → reorders via `focus-within` keyboard `Enter` without hovering → edits via keyboard → reloads & verifies persisted order, text, and Sunday week start. |
| **`T4-09_multi_viewport_continuity_and_visual_contract`** | Multi-Viewport Visual Audit (`390→768→1280`, Dark & Light) | Single session seeds 6 active habits (4 done = `67%`) + 1 archived → steps across Mobile (`390×844`), Tablet (`768×1024`), and Desktop (`1280×1024`) in Dark then Light mode → verifies shell morphing, progress bar ↔ ring morphing, bottom sheet ↔ centered modal morphing, live `67% → 83%` continuity, zero overflow, and zero shadows/blur throughout. |

---

## 5. Coverage Thresholds & Sequential Execution Protocol

### Delivered Coverage vs Required Thresholds (`N = 15` Features)

| Tier | Scope | Minimum Threshold | Delivered Count | Status |
|---|---|---:|---:|---|
| **Tier 1** | Isolated Happy Path (`F01`–`F15`, `>= 5`/feature) | `>= 75` (`>= 5` each) | **90** (`6` per feature × 15) | PASS (+15) |
| **Tier 2** | Boundary & Corner Cases (`F01`–`F15`, `>= 5`/feature) | `>= 75` (`>= 5` each) | **90** (`6` per feature × 15) | PASS (+15) |
| **Tier 3** | Cross-Feature Pairwise Combinations | `>= 15` | **18** | PASS (+3) |
| **Tier 4** | Real-World Multi-Step User Journeys | `>= 8` | **9** | PASS (+1) |
| **Total** | Complete Opaque-Box E2E Suite | `>= 173` | **207** | PASS (+34) |

### Canonical Sequential Execution Protocol (M4 Integration Phase)
```bash
# 0. Inspect catalog & thresholds (no Chromium / Vite launched)
/opt/pyenv/shims/python e2e/run_e2e.py --list

# 1. Run Tiers sequentially (fix all failures in Tier K before advancing to Tier K+1)
/opt/pyenv/shims/python e2e/run_e2e.py --tier 1
/opt/pyenv/shims/python e2e/run_e2e.py --tier 2
/opt/pyenv/shims/python e2e/run_e2e.py --tier 3
/opt/pyenv/shims/python e2e/run_e2e.py --tier 4

# 2. Full regression sweep + 6 canonical visual verification screenshots
/opt/pyenv/shims/python e2e/run_e2e.py --tier all --screenshots-dir /tmp/gogigi_screenshots
```
