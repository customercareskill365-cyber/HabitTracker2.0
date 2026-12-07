# Project: GOGIGI HabitTracker2.0

## Architecture
GOGIGI is a local-first, offline-ready Habit Tracker PWA built with **React 19 + Vite 8 + TypeScript 7 (`erasableSyntaxOnly`, `verbatimModuleSyntax`) + Tailwind CSS v4 (`@tailwindcss/vite`) + `lucide-react` + `vite-plugin-pwa`**.

The visual identity follows **`Gogigi — Cyber Cobalt`** from `stitch_gogigi_habit_tracker_ui.zip`: Sharp Modular geometry (`6px` controls, `8px` cards/modals, `9999px` chips/dots), strictly zero drop shadows and zero backdrop blur, 1px crisp borders, deep navy-slate tonal surface elevation (`#040E1E` → `#2F3A4B`), neon sky/cyan/cobalt accents (`#38BDF8`, `#8ED5FF`, `#00E3FD`, `#BDF4FF`, `#0284C7`), and tri-family typography (`Barlow Condensed`, `Commissioner`, `Fragment Mono` with `tabular-nums`). Dark mode (**Cyber Cobalt**) is the default for fresh installs, paired with an **Arctic Cobalt Light** counterpart and a full `Dark / Light / System` switcher.

### Architectural Layers
1. **Design Tokens & Styling (`src/index.css`, `index.html`, `src/main.tsx`)**:
   - Semantic CSS custom properties mapped into Tailwind CSS v4 `@theme` (`:root` = Arctic Cobalt Light, `.dark` = exact 37 Cyber Cobalt Dark hex tokens).
   - Pre-paint inline `<script>` in `index.html` applies `.dark` synchronously from `gogigi_data_v1` (defaulting to `'dark'`) to prevent cold-load FOUC and sets `<meta name="theme-color">`.
   - Fonts (`Barlow Condensed` 600/700, `Commissioner` 400/500/600, `Fragment Mono` 400) bundled offline via `@fontsource/*` (precached by Workbox `**/*.woff2`) if npm install succeeds, or Google Fonts with Workbox `CacheFirst` (`maxEntries: 30`) + tight system fallbacks.
   - Icons exclusively via `lucide-react` inline SVGs (never CDN Material Symbols ligature fonts).
2. **Domain Types & Pure Utilities (`src/types/habit.ts`, `src/utils/{dates,habits,storage}.ts`)**:
   - Zero-break `localStorage` persistence under `gogigi_data_v1` (`version: 1`) with strictly optional `timeOfDay?: HabitTimeOfDay` added to `Habit`.
   - Pure local-timezone date math (`YYYY-MM-DD`), deterministic streak/consistency/trail calculators, defensive schema sanitization on load/import, and local-date JSON backup export.
3. **Extracted State & Platform Hooks (`src/hooks/`)**:
   - `useHabitStore.ts`: manages `GogigiData` state, `localStorage` persistence (with quota error state), CRUD, reorder, archive/restore (collision-free `order`), permanent delete (purges logs), starter habits, JSON import, and reset (also clears `gogigi_notified_*`).
   - `useTheme.ts`: resolves `'light' | 'dark' | 'system'` against `prefers-color-scheme`, toggles `document.documentElement.classList`, syncs `<meta name="theme-color">`, provides quick toggle.
   - `useReminders.ts`: 60s ticker tracking local `todayKey` + `currentMins` (handles midnight rollover cleanly), fixes `00:xx` midnight parsing bug, fires once-per-day `Notification`, manages dismissible in-app banner & permission state.
   - `usePwaInstall.ts`: captures `beforeinstallprompt` and triggers install prompt.
4. **Responsive 3-Breakpoint Shell (`src/components/AppShell.tsx`, `src/App.tsx`)**:
   - Mobile (`< 768px`): compact top header (`GOGIGI`, date, quick theme toggle, `+` CTA) + fixed 4-column bottom nav (`Today`, `Calendar`, `Streaks`, `Settings`) with safe-area padding.
   - Tablet (`768px–1023px`): top nav bar (`GOGIGI`, **all 4 nav buttons** including `Settings`, quick theme toggle, `+ New Habit`).
   - Desktop (`>= 1024px`): persistent `240px` (`w-60`) left nav rail (`GOGIGI` / `HABIT TRACKER`, all 4 nav items with icons, Local-First Device footer showing live active streak + offline-ready status + quick theme toggle) + `max-w-5xl` workspace.
5. **Views & Modal (`src/components/`)**:
   - `TodayView.tsx` + `WeekStrip.tsx` + `ProgressSummaryRail.tsx` + `HabitModal.tsx` (M2)
   - `CalendarView.tsx` + `StatsView.tsx` + `SettingsView.tsx` (M3)

---

## Code Layout

### Canonical Verification Commands
- **Lint**: `npm run lint` (`oxlint` — must pass with 0 errors, 0 warnings)
- **Typecheck**: `npx tsc -b --noEmit` (NOTE: bare `npx tsc --noEmit` is a no-op due to solution `tsconfig.json`; ALWAYS use `npx tsc -b --noEmit`)
- **Production + PWA Build**: `npm run build` (`tsc -b && vite build`)
- **Unit Tests**: `npm test` (configured in M1 — Node 22 `node --test` or verified-compatible Vitest)
- **E2E Tests**: Python Playwright runner documented in `TEST_INFRA.md` / `TEST_READY.md` (using preinstalled `/opt/pyenv/shims/python` + Playwright `1.65.2` + `/opt/ms-playwright/chromium-1255` against `npm run preview`)

### TypeScript 7 Constraints (`tsconfig.app.json`)
- `erasableSyntaxOnly: true` — do NOT use TS `enum`, parameter properties (`constructor(private x: number)`), or runtime `namespace`. Use union types / `as const` objects.
- `verbatimModuleSyntax: true` — ALWAYS use `import type { ... }` for type-only imports.

### File Ownership by Milestone
| Milestone | Owned Paths |
|---|---|
| **M1** | `package.json`, `package-lock.json`, `index.html`, `vite.config.ts`, `src/main.tsx`, `src/index.css`, `src/types/habit.ts`, `src/utils/dates.ts`, `src/utils/habits.ts`, `src/utils/storage.ts`, `src/hooks/useHabitStore.ts`, `src/hooks/useTheme.ts`, `src/hooks/useReminders.ts`, `src/hooks/usePwaInstall.ts`, `src/components/AppShell.tsx`, `src/components/HabitIcon.tsx`, `src/App.tsx`, `public/pwa-192x192.png`, `public/pwa-512x512.png`, `public/apple-touch-icon.png`, `tests/unit/*`, delete unused scaffold (`src/App.css`, `src/assets/hero.png`, `src/assets/react.svg`, `src/assets/vite.svg`, `public/favicon.svg`, `public/icons.svg`) |
| **M2** | `src/components/TodayView.tsx`, `src/components/WeekStrip.tsx`, `src/components/ProgressSummaryRail.tsx`, `src/components/HabitModal.tsx` |
| **M3** | `src/components/CalendarView.tsx`, `src/components/StatsView.tsx`, `src/components/SettingsView.tsx` |
| **E2E** | `TEST_INFRA.md`, `TEST_READY.md`, `e2e/*` |
| **M4** | Integration fixes across `src/` & `e2e/` (Tier 5 adversarial tests) after M2, M3, and E2E complete |

---

## Feature Inventory
Every Survey feature and `ORIGINAL_REQUEST.md` requirement is assigned a Milestone (zero unassigned).

| # | Feature | Description | Milestone | Source |
|---|---------|-------------|-----------|--------|
| F01 | Cyber Cobalt Dark Design System | All 37 exact Stitch dark-mode color tokens, zero drop shadows, zero backdrop blur, 1px structural borders, Sharp Modular radii (`4/6/8/12/16/9999px`), spacing gutters (`4–40px`), motion presets (`120ms`/`280ms`/`220ms`) + `prefers-reduced-motion` | M1 | Survey 1, Survey 3, `stitch_gogigi_habit_tracker_ui.zip` |
| F02 | Light / Dark / System Theme Toggle | Default fresh installs to Cyber Cobalt Dark (`theme: 'dark'`), preserve existing saved `settings.theme`, implement Arctic Cobalt Light palette (`>=4.5:1` contrast), pre-paint FOUC script, dynamic `<meta name="theme-color">`, quick toggle in shell + 3-way selector in Settings | M1 (core/shell), M3 (Settings UI) | `ORIGINAL_REQUEST.md`, Survey 1, Survey 3 |
| F03 | Tri-Family Typography Scale | `Barlow Condensed` (600/700 display/headlines), `Commissioner` (400/500/600 UI/body/labels), `Fragment Mono` (400 `tabular-nums` numbers/streaks/ratios), all 14 scale tokens, bundled offline via `@fontsource/*` (or Workbox-cached Google Fonts fallback) | M1 | Survey 1, Survey 3 |
| F04 | Responsive 3-Breakpoint App Shell | Mobile (`<768px`) top header + fixed 4-tab bottom bar (`pb-safe`); Tablet (`768–1023px`) top nav bar with ALL 4 tabs (`Today`, `Calendar`, `Streaks`, `Settings`) + `+ New Habit`; Desktop (`>=1024px`) `240px` left rail + Local-First Device footer (`Nd active streak · Local-first`, no fake `"Maya Lin"`) | M1 | Survey 1, Survey 3 |
| F05 | Local-First Persistence & Hardened Storage | `localStorage` (`gogigi_data_v1`, `version: 1`) backward-compatible with legacy records lacking `timeOfDay`, defensive sanitization on load & import (rejects `null`/array `logs`, clamps `targetDaysPerWeek` 1..7), storage quota error reporting, 2-step Reset All clearing `gogigi_notified_*` | M1 (storage/hooks), M3 (Settings UI) | `ORIGINAL_REQUEST.md`, Survey 2, Survey 3 |
| F06 | Offline-First PWA & Cyber Cobalt Icons | `vite-plugin-pwa` Workbox precaching without duplicate icon entries, `#091424` Cyber Cobalt manifest without `portrait` lock, refreshed Cyber Cobalt electric bolt PNG icons (`192`, `512`, `apple-touch-icon`), `lucide-react` SVGs exclusively, unused Vite template leftovers deleted, install prompt card | M1 (PWA/icons/cleanup), M3 (Install card) | `ORIGINAL_REQUEST.md`, Survey 1, Survey 2, Survey 3 |
| F07 | Hero Streak Momentum Banner & Daily Progress Visualizations | Derived active daily momentum streak (`N-DAY STREAK`), dynamic remaining prompt, Desktop `This Week's Consistency` (`X / Y CHECK-INS (Z%)`), Mobile linear progress bar, Tablet (`w-32`) & Desktop (`w-36`) animated SVG radial progress ring (`280ms`), `Top Habit Streak` card & Desktop `Remaining Focus` insight card | M2 | Survey 1, Survey 3 |
| F08 | Interactive 7-Day Week Strip | Cyber Cobalt 7-day consistency tiles (`MON`–`SUN` / `M`–`S`), prev/next week navigation, day numbers, semantic completion dots (`#00E3FD` all done, `#38BDF8` partial, hollow none), click any past/today date to view & toggle check-ins, future days disabled, `Today` jump button | M2 | `ORIGINAL_REQUEST.md`, Survey 1, Survey 2, Survey 3 |
| F09 | Habit Filter Chips & Empty States | Pill filter chips `All (N)`, `Remaining (N)`, `Completed (N)` with live counts and `aria-pressed` (horizontally scrollable on mobile, Desktop helper hint `"Click any habit to check in"`), Cyber Cobalt onboarding empty state (`New Habit` + `Load Starter Habits`) and filtered empty states | M2 | Survey 1, Survey 3 |
| F10 | Interactive Habit Cards & Reordering | Accessible sibling controls (no nested buttons): primary check-in button with check box, custom color accent + Lucide icon, title, optional description, `Time of Day • Nd streak • X/Y wk` (selected week!), trailing 7-day completion dots ending at `selectedDateKey`, desktop `Done`/`Check in` status pill; sibling Up/Down reorder buttons (visible on hover AND `focus-within`, disabled/hidden when filtered) and Edit button | M2 | `ORIGINAL_REQUEST.md`, Survey 1, Survey 2, Survey 3 |
| F11 | Create / Edit / Archive / Delete Habit Modal | Centered dialog on Desktop/Tablet (`max-w-md`), bottom sheet on Mobile (`items-end`), `bg-surface-container-lowest/80` flat backdrop; fields: Habit Name (required), Note/Description, Time of Day (`Morning`, `Afternoon`, `Evening`, `Night`, `All Day`), Weekly Target Frequency (`1–7d`, default `7`), 8 custom colors (default `'sky'`), 16 Lucide icons; Archive (keeps history) & 2-step Permanent Delete when editing; `Escape` & backdrop dismiss + focus management | M2 | `ORIGINAL_REQUEST.md`, Survey 1, Survey 2, Survey 3 |
| F12 | Monthly Calendar History View | Cyber Cobalt monthly grid with Desktop `7/5` split (calendar left, day check-ins right), month prev/next + `Today` jump, habit filter pills (`All Habits` + each active habit), heatmap intensity, direct day toggle (single-habit mode), day-detail checklist (`All Habits` mode), future dates disabled, fixed scrollbar & opacity classes | M3 | `ORIGINAL_REQUEST.md`, Survey 2, Survey 3 |
| F13 | Streaks & Completion Analytics + Archive Manager | Cyber Cobalt `Streaks` tab (`StatsView`): 3 KPI overview cards (`Total Check-ins`, `Best Streak`, `30-Day Avg`), per-habit consistency cards with current/best streak, total check-ins, weekly target, 7-day circular trail dots & 30-day progress bar, plus Archived Habits list with Restore (collision-free order) and **2-step confirmed** Permanent Delete | M3 | `ORIGINAL_REQUEST.md`, Survey 2, Survey 3 |
| F14 | JSON Backup Export & Validated Import | Local-date backup filename (`gogigi-backup-YYYY-MM-DD.json`), strict schema validation rejecting malformed JSON/null/array logs, confirmation prompt before overwriting existing habits on import, distinct semantic `error` vs `secondary`/`primary` status feedback | M1 (utils), M3 (Settings UI) | `ORIGINAL_REQUEST.md`, Survey 2, Survey 3 |
| F15 | Daily Browser Reminders & Week-Start Settings | `Monday`/`Sunday` week-start toggle, daily reminder switch + `HH:mm` time picker, fixed `00:xx` midnight parsing (`hh` not coerced to `9`), midnight day rollover resetting `reminderBannerDismissed`, `Notification.requestPermission()` with explicit denied-permission feedback, dismissible Cyber Cobalt in-app reminder banner | M1 (hook/banner), M3 (Settings UI) | `ORIGINAL_REQUEST.md`, Survey 2, Survey 3 |

---

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| M1 | Design System, Core Data/Hooks, Responsive Shell & Unit Tests | Design tokens (`index.css`), offline fonts, PWA manifest/icons & scaffold cleanup, `types/habit.ts`, `utils/{dates,habits,storage}.ts`, `hooks/*`, `AppShell.tsx`, `HabitIcon.tsx`, `App.tsx`, unit tests | none | IN_PROGRESS (`1cb7f42ee94d95001e40c14c044a6079`) |
| E2E | E2E Testing Track (Opaque-Box Playwright Suite) | Requirement-driven Playwright test harness (`TEST_INFRA.md`, `e2e/*`, Tiers 1–4 covering F01–F15, `TEST_READY.md`) | none | IN_PROGRESS (`740618d0dacbd8a12d384089309303b7`) |
| M2 | Today Workspace & Habit Modal | `TodayView.tsx`, `WeekStrip.tsx`, `ProgressSummaryRail.tsx`, `HabitModal.tsx` | M1 | PLANNED |
| M3 | Secondary Views (Calendar, Streaks & Settings) | `CalendarView.tsx`, `StatsView.tsx`, `SettingsView.tsx` | M1 | PLANNED |
| M4 | Final Milestone: E2E Pass (Tiers 1–4) & Tier 5 Adversarial Hardening | Phase 1: Sequential Tiers 1→2→3→4 E2E pass + visual screenshot verification (390/768/1280 Dark+Light+Offline). Phase 2: Tier 5 white-box adversarial loop + Whole-Project Forensic Audit | M2, M3, E2E | PLANNED |

---

## Interface Contracts

### 1. Design Tokens & Tailwind CSS v4 Contract (`src/index.css`)
All components MUST consume semantic theme utilities (zero raw emerald/slate classes left in production UI):
- **Surface utilities**: `bg-surface-container-lowest`, `bg-surface`, `bg-surface-container-low`, `bg-surface-container`, `bg-surface-container-high`, `bg-surface-container-highest`, `bg-surface-bright`
- **Accent & Semantic utilities**: `bg-primary`, `text-primary`, `bg-primary-container`, `text-on-primary-container`, `text-on-primary`, `bg-secondary`, `text-secondary`, `bg-secondary-container`, `text-on-secondary-container`, `text-tertiary`, `border-tertiary-container`, `border-neon-cobalt`, `text-neon-sky`, `text-error`, `bg-error-container`, `text-on-error-container`
- **Content & Border utilities**: `text-on-surface`, `text-on-surface-variant`, `text-outline`, `border-outline-variant`, `border-primary-container`, `border-primary`, `border-secondary`
- **Typography utilities**: `font-display`, `font-headline`, `font-title`, `font-body`, `font-label`, `font-mono` (with `tabular-nums`); scale utilities `text-display-lg`, `text-display-lg-mobile`, `text-headline-lg`, `text-headline-lg-mobile`, `text-headline-md`, `text-title-lg`, `text-title-md`, `text-body-lg`, `text-body-md`, `text-label-lg`, `text-label-md`, `text-label-sm`, `text-mono-lg`, `text-mono-md`
- **Spacing & Radius**: `gutter-xs` (`4px`), `gutter-sm` (`8px`), `gutter-md` (`16px`), `gutter-lg` (`24px`), `gutter-xl` (`32px`), `section` (`40px`); controls = **`6px`** (`rounded-control` / `rounded-[6px]`), cards & modals = **`8px`** (`rounded-card` / `rounded-md` mapped to `8px`), chips & dots = `rounded-full` (`9999px`). **Zero `shadow-*` and zero `backdrop-blur-*`.**
- **Motion**: `duration-state-change` (`120ms`), `ease-state-change` (`ease-out`), `duration-progress-fill` (`280ms`), `ease-progress-fill` (`cubic-bezier(0.2, 0, 0, 1)`), `duration-surface-enter` (`220ms`), `ease-surface-enter` (`cubic-bezier(0.2, 0, 0, 1)`). Respect `@media (prefers-reduced-motion: reduce)`.

#### Dark Mode (`.dark`, exact Stitch hex values) vs Light Mode (`:root`, Arctic Cobalt Light)
| Token | Dark (`.dark` — exact Stitch) | Light (`:root` — Arctic Cobalt) |
|---|---|---|
| `surface-container-lowest` | `#040E1E` | `#E6EFFA` |
| `surface` / `background` / `surface-dim` | `#091424` | `#F3F7FC` |
| `surface-container-low` | `#111C2C` | `#ECF2FA` |
| `surface-container` | `#152030` | `#FFFFFF` |
| `surface-container-high` | `#202A3B` | `#E4EEF9` |
| `surface-container-highest` | `#2B3547` | `#D4E4F7` |
| `surface-bright` | `#2F3A4B` | `#D9E8F8` |
| `on-surface` / `on-background` | `#D8E3FA` | `#091424` |
| `on-surface-variant` | `#BDC8D1` | `#3B4C63` |
| `outline` | `#87929A` | `#5B6E87` |
| `outline-variant` / `surface-variant` | `#3E484F` | `#B8C7DA` |
| `primary` | `#8ED5FF` | `#00668A` |
| `on-primary` | `#00354A` | `#FFFFFF` |
| `primary-container` | `#38BDF8` | `#0284C7` |
| `on-primary-container` | `#004965` | `#FFFFFF` |
| `secondary` | `#BDF4FF` | `#00616D` |
| `on-secondary` | `#00363D` | `#FFFFFF` |
| `secondary-container` | `#00E3FD` | `#0891B2` |
| `on-secondary-container` | `#00616D` | `#FFFFFF` |
| `tertiary` | `#A1D2FF` | `#0369A1` |
| `on-tertiary` | `#003351` | `#FFFFFF` |
| `tertiary-container` | `#5CB9FF` | `#0EA5E9` |
| `on-tertiary-container` | `#00486F` | `#002C44` |
| `neon-cobalt` | `#0284C7` | `#0284C7` |
| `neon-sky` | `#00A3FF` | `#0080C9` |
| `neon-ice` | `#E0F2FE` | `#0C4A6E` |
| `error` | `#FFB4AB` | `#BA1A1A` |
| `on-error` | `#690005` | `#FFFFFF` |
| `error-container` | `#93000A` | `#FFDAD6` |
| `on-error-container` | `#FFDAD6` | `#690005` |
| `inverse-surface` | `#D8E3FA` | `#152030` |
| `inverse-on-surface` | `#263142` | `#D8E3FA` |
| `inverse-primary` | `#00668A` | `#8ED5FF` |

### 2. Data Model & Utilities Contract (`src/types/habit.ts`, `src/utils/*`)
```ts
export type HabitColorId = 'emerald' | 'coral' | 'sky' | 'amber' | 'rose' | 'teal' | 'indigo' | 'lime';
export type HabitIconId = 'flame' | 'droplets' | 'book' | 'dumbbell' | 'moon' | 'sun' | 'heart' | 'code' | 'music' | 'leaf' | 'coffee' | 'sparkles' | 'target' | 'zap' | 'brain' | 'footprints';
export type HabitTimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night' | 'all-day';
export type HabitFilter = 'all' | 'remaining' | 'completed';
export type ActiveTab = 'today' | 'calendar' | 'stats' | 'settings';
export type ThemeMode = 'light' | 'dark' | 'system';

export interface Habit {
  id: string;
  name: string;
  description?: string;
  icon: HabitIconId;
  color: HabitColorId;
  targetDaysPerWeek: number; // 1–7, defaults to 7
  timeOfDay?: HabitTimeOfDay; // optional for 100% legacy compatibility; displays as 'all-day' if omitted
  order: number;
  archived: boolean;
  createdAt: string;
}
```
- **Storage Key**: `gogigi_data_v1` (`version: 1`). Legacy data without `timeOfDay` MUST load without loss; existing `settings.theme` MUST be preserved; fresh installs default to `settings.theme = 'dark'`.
- **Exported Utility Functions**:
  - `src/utils/dates.ts`: existing exports + `formatStitchDateKicker(dateKey)` (e.g. `"SUNDAY, DEC 6"`), `formatStitchDateCompact(dateKey)` (e.g. `"SUN, DEC 6"`), `getWeekdayAbbrev3(weekStartsOn)` (`['MON'..'SUN']` / `['SUN'..'SAT']`), `getWeekdayAbbrev1(weekStartsOn)` (`['M','T','W','T','F','S','S']` / `['S','M','T','W','T','F','S']`).
  - `src/utils/habits.ts`: `HABIT_COLORS`, `HABIT_ICON_IDS`, `TIME_OF_DAY_OPTIONS` (`morning`, `afternoon`, `evening`, `night`, `all-day` with labels), `getTimeOfDayLabel(timeOfDay?)`, `isHabitCompleted(logs, dateKey, habitId)`, `calculateHabitStats(habit, logs, weekStartsOn, todayKey, referenceDateKey?)` (where `weeklyCompletions` anchors to `referenceDateKey ?? todayKey`), `calculateDailyMomentumStreak(habits, logs, todayKey)`, `calculateWeeklyConsistency(habits, logs, weekDays, todayKey)` (`{ completed, target, percentage }` where `target = sum(h.targetDaysPerWeek)`), `getTopActiveStreakHabit(habits, logs, weekStartsOn, todayKey)`, `getHabitWeekTrail(habitId, logs, endDateKey)` (returns 7 `{ dateKey, completed, isEndDay }` items ending on `endDateKey`).
  - `src/utils/storage.ts`: `STORAGE_KEY`, `DEFAULT_SETTINGS` (`theme: 'dark'`), `DEFAULT_DATA`, `STARTER_HABITS` (with `timeOfDay`), `loadGogigiData()`, `saveGogigiData(data)` (returns `{ ok: boolean; error?: string }`), `generateId()`, `exportGogigiJson(data)` (uses local `getTodayKey()`), `parseGogigiImport(jsonText)` (strictly validates object structure, rejects `null`/array `logs`, sanitizes habits/settings).

### 3. Shell & View Component Contracts (`src/components/*`)
- **`AppShell.tsx`** wraps the active view and provides:
  - Navigation between `'today' | 'calendar' | 'stats' | 'settings'` labeled **`Today`**, **`Calendar`**, **`Streaks`**, **`Settings`** across ALL 3 viewports (Mobile bottom nav, Tablet top nav, Desktop `240px` left rail).
  - Primary CTA button (`+` on mobile / `+ New Habit` on tablet & desktop), quick theme toggle button, and optional reminder banner slot.
  - Note: Desktop left rail shows Brand (`GOGIGI` / `HABIT TRACKER`), 4 nav buttons, and Local-First Device footer (`Nd active streak · Local-first` + quick theme toggle).
- **`TodayView.tsx` props**: receives `habits`, `logs`, `selectedDateKey`, `todayKey`, `weekStartsOn`, `onSelectDate`, `onToggleHabit`, `onEditHabit`, `onReorderHabit`, `onOpenNewHabit`, `onLoadStarters`.
- **`HabitModal.tsx` props**: receives `open`, `habit` (`Habit | null`), `onClose`, `onSave(payload: { name: string; description?: string; icon: HabitIconId; color: HabitColorId; targetDaysPerWeek: number; timeOfDay?: HabitTimeOfDay })`, `onArchive(id)`, `onDelete(id)`. *(Because `timeOfDay` is optional in `App.tsx`'s `onSave` handler, M1 compiles cleanly with the baseline `HabitModal` and M2 can immediately pass `timeOfDay` without touching `App.tsx`.)*
- **`CalendarView.tsx` props**: receives `habits`, `logs`, `todayKey`, `weekStartsOn`, `onToggleHabit`.
- **`StatsView.tsx` props**: receives `habits`, `archivedHabits`, `logs`, `todayKey`, `weekStartsOn`, `onRestoreHabit`, `onDeleteHabit`.
- **`SettingsView.tsx` props**: receives `settings`, `habitsCount`, `archivedCount`, `canInstallPwa`, `isPwaInstalled`, `onUpdateSettings`, `onInstallPwa`, `onExportJson`, `onImportJson`, `onResetAll`. Platform status (`notificationPermission: NotificationPermission | 'unsupported'`, `requestNotificationPermission: () => Promise<NotificationPermission | 'unsupported'>`, `storageError: string | null`) is exported from M1 via `src/hooks/AppPlatformContext.tsx` (`AppPlatformProvider` in `App.tsx`, consumed via `useAppPlatform()` in M3 `SettingsView.tsx`) so M1 compiles cleanly with baseline `SettingsView` and M3 needs zero edits to `App.tsx`.

### 4. Stable UI / E2E Testing Contracts (Shared by Implementation & E2E Tracks)
Both tracks MUST adhere to these stable `data-testid` and accessible attributes so opaque-box E2E tests work seamlessly without coupling to internal CSS/DOM details:
- **Navigation buttons** (each visible viewport nav renders active button with `aria-current="page"`):
  - `data-testid="nav-today"` (accessible name: `Today`)
  - `data-testid="nav-calendar"` (accessible name: `Calendar`)
  - `data-testid="nav-stats"` (accessible name: `Streaks`)
  - `data-testid="nav-settings"` (accessible name: `Settings`)
  - *(Note: When responsive shells hide non-active viewport navs with CSS, E2E targets visible elements, e.g., `locator('[data-testid="nav-today"]:visible')` or ARIA role/name!)*
- **Global Actions**:
  - New Habit CTA: `data-testid="new-habit-btn"` (accessible name `New Habit` or `Add new habit`)
  - Quick Theme Toggle: `data-testid="theme-quick-toggle"`
  - Reminder Banner: `data-testid="reminder-banner"` with dismiss `data-testid="reminder-banner-dismiss"`
- **Today Workspace**:
  - Hero Streak Banner: `data-testid="hero-streak-banner"` (contains `data-testid="hero-streak-value"` e.g. `14-DAY STREAK`, `data-testid="hero-remaining-text"`)
  - Weekly Consistency (Desktop): `data-testid="weekly-consistency"`
  - 7-Day Week Strip: `data-testid="week-strip"`, prev `data-testid="week-prev-btn"`, next `data-testid="week-next-btn"`, jump today `data-testid="week-today-btn"`, day tile `data-testid="week-day-YYYY-MM-DD"` (with `aria-pressed` for selected day and `disabled` for future days)
  - Progress Summary: `data-testid="daily-progress-percent"`, `data-testid="daily-progress-ratio"`, Desktop/Tablet SVG ring `data-testid="progress-ring-svg"`, Mobile linear bar `data-testid="progress-linear-bar"`
  - Right-Rail Insights: `data-testid="top-habit-streak-card"`, `data-testid="remaining-focus-card"`
  - Filter Chips: `data-testid="filter-all"`, `data-testid="filter-remaining"`, `data-testid="filter-completed"` (each with `aria-pressed="true|false"`)
  - Empty State: `data-testid="today-empty-state"`, `data-testid="load-starters-btn"`, filtered empty `data-testid="filter-empty-state"`
  - Habit Card (`id`): `data-testid="habit-card-<id>"`, toggle button `data-testid="habit-toggle-<id>"` (`aria-pressed="true|false"`), 7-day trail `data-testid="habit-trail-<id>"`, move up `data-testid="habit-up-<id>"`, move down `data-testid="habit-down-<id>"`, edit `data-testid="habit-edit-<id>"`
- **Habit Modal**:
  - Dialog (`role="dialog" aria-modal="true"`): `data-testid="habit-modal"`
  - Fields: `data-testid="habit-name-input"`, `data-testid="habit-desc-input"`, `data-testid="habit-time-select"`, weekly target buttons `data-testid="habit-target-1"`..`data-testid="habit-target-7"`, color buttons `data-testid="habit-color-<colorId>"`, icon buttons `data-testid="habit-icon-<iconId>"`
  - Actions: `data-testid="habit-modal-close"`, `data-testid="habit-modal-cancel"`, `data-testid="habit-modal-submit"`, `data-testid="habit-archive-btn"`, `data-testid="habit-delete-btn"`, `data-testid="habit-delete-confirm-btn"`
- **Calendar View**:
  - Root `data-testid="calendar-view"`, month label `data-testid="calendar-month-label"`, prev `data-testid="calendar-prev-month"`, next `data-testid="calendar-next-month"`, jump today `data-testid="calendar-today-btn"`
  - Filter pills: `data-testid="calendar-filter-all"`, `data-testid="calendar-filter-<id>"`
  - Day cells: `data-testid="calendar-day-YYYY-MM-DD"` (`disabled` for future dates)
  - All-Habits Day Inspector: `data-testid="calendar-day-detail"`, toggle item `data-testid="calendar-detail-toggle-<id>"`
- **Streaks (Stats) View**:
  - Root `data-testid="stats-view"`, KPI cards `data-testid="stat-total-checkins"`, `data-testid="stat-best-streak"`, `data-testid="stat-30d-avg"`
  - Per-habit card: `data-testid="stat-habit-<id>"`
  - Archived section: `data-testid="archived-habits-section"`, restore `data-testid="archive-restore-<id>"`, delete `data-testid="archive-delete-<id>"`, confirm delete `data-testid="archive-delete-confirm-<id>"`
- **Settings View**:
  - Root `data-testid="settings-view"`
  - Theme buttons: `data-testid="theme-option-dark"`, `data-testid="theme-option-light"`, `data-testid="theme-option-system"`
  - Week start: `data-testid="week-start-mon"`, `data-testid="week-start-sun"`
  - Reminders: `data-testid="reminder-toggle"`, `data-testid="reminder-time-input"`, `data-testid="reminder-permission-warning"`
  - Backup: `data-testid="export-json-btn"`, `data-testid="import-json-input"`, `data-testid="import-confirm-btn"`, `data-testid="import-cancel-btn"`, `data-testid="import-status-message"` (`data-status="success|error"`)
  - Reset: `data-testid="reset-all-btn"`, `data-testid="reset-all-confirm-btn"`

---

## Known Baseline Bugs & Stitch Defects (Mandatory Fixes)
1. **Midnight reminder coercion (`App.tsx:101`)**: `(hh || 9)` turned `00:xx` into `09:xx` → fix with explicit `Number.isFinite` parsing + midnight rollover resetting `todayKey` and `reminderBannerDismissed`.
2. **UTC date in backup filename (`storage.ts:88`)**: replace `toISOString().slice(0, 10)` with local `getTodayKey()`.
3. **Weak JSON import validation & silent overwrite (`storage.ts:99`, `SettingsView.tsx`)**: reject `null`/array `logs`, validate habit fields & settings, require confirmation before overwriting existing habits, render errors with `error` token styling (not green/success).
4. **Unconfirmed archived-habit delete & order collisions (`StatsView.tsx:191`, `App.tsx:195,243`)**: add 2-step confirmation in Streaks/Archived section; use `maxOrder + 1` on restore & starter-habit load; clear `gogigi_notified_*` on Reset All.
5. **Stitch prototype defects**: restore `Settings` in Tablet top nav; include `Night` in `Time of Day` select; never hardcode `min-h-[1024px]`/`min-h-[884px]`; derive all streaks/consistency/insights live (new unchecked habit starts at streak `0`, never `1`); replace fake `"Maya Lin"` footer with local-first status; escape all JSX text; add `Escape` + backdrop close + focus restoration to modal; add keyboard `focus-within:opacity-100` to reorder controls; eliminate undefined `.no-scrollbar` and duplicate Workbox precache icon entries; remove unused Vite scaffold files.
