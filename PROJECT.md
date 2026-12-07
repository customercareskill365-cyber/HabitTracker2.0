# Project: GOGIGI HabitTracker2.0

## Status: COMPLETED (`main` @ `e37c0de`)

All Cyber Cobalt UI/UX features, responsive shells, offline PWA caching, unit tests, and Playwright E2E checks are implemented and passing.

## Architecture
GOGIGI is a local-first, offline-ready Habit Tracker PWA built with **React 19 + Vite 8 + TypeScript 7 (`erasableSyntaxOnly`, `verbatimModuleSyntax`) + Tailwind CSS v4 (`@tailwindcss/vite`) + `vite-plugin-pwa`**.

The visual identity implements **`Gogigi — Cyber Cobalt`** from `stitch_gogigi_habit_tracker_ui.zip`: Sharp Modular geometry (`6px` controls, `8px` cards/modals, `9999px` chips/dots), zero drop shadows, zero backdrop blur, crisp 1px borders, deep navy-slate tonal surface elevation (`#040E1E` → `#2F3A4B`), neon sky/cyan/cobalt accents (`#38BDF8`, `#8ED5FF`, `#00E3FD`, `#BDF4FF`, `#0284C7`), and tri-family typography (`Barlow Condensed`, `Commissioner`, `Fragment Mono` with `tabular-nums`) bundled offline via `@fontsource/*`. Cyber Cobalt Dark is the default theme (`version: 2`), paired with an **Arctic Cobalt Light** counterpart and a `Dark / Light / System` selector in Settings.

### Architectural Layers
1. **Design Tokens & Styling (`src/index.css`, `index.html`, `src/main.tsx`)**:
   - Semantic CSS custom properties mapped into Tailwind CSS v4 `@theme` (`:root` = Arctic Cobalt Light, `.dark` = exact 37 Cyber Cobalt Dark hex tokens).
   - Pre-paint inline `<script>` in `index.html` applies `.dark` synchronously (`version === 2` honors saved `settings.theme`; fresh installs and legacy `v1` records default to `'dark'`).
   - Offline fonts (`@fontsource/barlow-condensed`, `@fontsource/commissioner`, `@fontsource/fragment-mono`) precached by Workbox.
   - Safe one-time `controllerchange` SW reload guard in `src/main.tsx`.
2. **Domain Types & Pure Utilities (`src/types/habit.ts`, `src/utils/{dates,habits,storage}.ts`)**:
   - `localStorage` persistence under `gogigi_data_v1` (`version: 2`) with `createShowcaseData()` seeding the 6 Stitch habits on fresh install, upgrading legacy `v1` records cleanly, and preserving `createDefaultData()` empty state after `Reset All Data`.
   - Prototype-safe own-property checks (`hasOwn`), monotonic `clampWeeklyTarget(1..7)`, `getLocalStorageSafe()` guard against `SecurityError`, pure local-timezone `YYYY-MM-DD` date math, and strict JSON backup import validation.
3. **State & Platform Hooks (`src/hooks/`)**:
   - `useHabitStore.ts`, `useTheme.ts`, `useReminders.ts`, `usePwaInstall.ts`, `AppPlatformContext.tsx`.
4. **Responsive 3-Breakpoint Stitch Shell (`src/components/AppShell.tsx`, `src/components/StitchIcons.tsx`, `src/App.tsx`)**:
   - 4 primary tabs across all viewports: **`Today`**, **`Streaks`**, **`Routines`**, **`Settings`**.
   - Mobile (`< 768px`): compact top header (`GOGIGI` + date + `+`) and fixed 4-tab bottom navigation bar (`pb-safe`).
   - Tablet (`768px–1023px`): top nav bar (`GOGIGI`, 4 tabs, `+ New Habit`).
   - Desktop (`>= 1024px`): persistent `240px` (`w-60`) left navigation rail with Display Name initials & live active streak footer.
5. **Views & Modal (`src/components/`)**:
   - `TodayView.tsx`, `WeekStrip.tsx`, `ProgressSummaryRail.tsx`, `HabitModal.tsx`
   - `StatsView.tsx` (Streaks KPIs + embedded `CalendarView.tsx` + consistency & archive manager)
   - `RoutinesView.tsx` (`Morning`, `Afternoon`, `Evening`, `Night`, `All Day` groupings)
   - `SettingsView.tsx` (Display Name, `Dark / Light / System`, `Mon / Sun` week start, Reminders, JSON Export/Import, 2-step Reset)

## Milestones
| # | Name | Status |
|---|---|---|
| M1 | Design System, Core Data/Hooks, Responsive Shell & Unit Tests | COMPLETED |
| M2 | Stitch-Aligned Today Workspace, Week Strip, Progress Rail & Habit Modal | COMPLETED |
| M3 | Streaks + Monthly Calendar, Daily Routines & Settings Views | COMPLETED |
| M4 | Visual Side-by-Side Verification & Playwright E2E Suite | COMPLETED |

## Verification Commands
- **Lint**: `npm run lint` (0 errors, 0 warnings)
- **Typecheck**: `npx tsc -b --noEmit` (exit 0)
- **Unit Tests**: `npm test` (56 / 56 passing across 8 suites)
- **Production + PWA Build**: `npm run build` (exit 0, generates `dist/sw.js` & `dist/manifest.webmanifest`)
- **Playwright E2E**: `/opt/pyenv/shims/python e2e/run_e2e.py` (10 / 10 passing against built `dist/`)
