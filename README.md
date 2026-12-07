# GOGIGI — Daily Habit Tracker PWA

A local-first, offline-ready daily habit tracker Progressive Web App built with **React 19**, **Vite 8**, **TypeScript 7**, **Tailwind CSS v4**, and **vite-plugin-pwa**, styled after the **Gogigi — Cyber Cobalt** design system.

## Features

- **Today (`Today's Check-In`)**: Hero streak momentum banner, interactive 7-day consistency strip (tap any past day or today to log/edit), `All / Remaining / Completed` filter chips, one-tap check-in cards with 7-day completion trails, `Manage` mode (reorder ↑/↓, edit), plus responsive progress bars and SVG completion rings across Mobile, Tablet, and Desktop.
- **New Daily Habit Modal**: Create and edit Target Habits with Name, Time of Day (`Morning`, `Afternoon`, `Evening`, `Night`, `All Day`), Weekly Target (`1–7 days/wk`), Archive, and 2-step Delete.
- **Streaks (`Streaks & History`)**: Overview KPIs (`Check-ins`, `Best Streak`, `30-Day Avg`), interactive Monthly Calendar with single-habit filter pills and past-day inspector, per-habit 30-day consistency breakdown, and Archived Habits manager (Restore / 2-step Delete).
- **Routines (`Daily Routines`)**: Habits grouped by time window (`Morning`, `Afternoon`, `Evening`, `Night`, `All Day`) with live completion ratios, quick check-ins, reordering, and window-specific `+ Add`.
- **Settings & Offline PWA**: Editable Display Name, `Dark / Light / System` theme switcher (Cyber Cobalt Dark default + Arctic Cobalt Light), `Mon / Sun` week start, daily browser & in-app reminder notifications (`00:xx` midnight precision), validated JSON backup export/import, 2-step Reset All Data, and full Workbox Service Worker offline caching with bundled `@fontsource` fonts (`Barlow Condensed`, `Commissioner`, `Fragment Mono`).

## Tech Stack

- **Frontend**: React 19, TypeScript 7 (`erasableSyntaxOnly`, `verbatimModuleSyntax`), Tailwind CSS v4 (`@tailwindcss/vite`)
- **Fonts & Icons**: `@fontsource/barlow-condensed`, `@fontsource/commissioner`, `@fontsource/fragment-mono`, inline vector SVGs (`StitchIcons.tsx` & `lucide-react`)
- **PWA**: `vite-plugin-pwa` (Workbox `generateSW`, `clientsClaim`, `skipWaiting`)
- **Testing**: `node --test` (56 unit tests in `tests/unit/`) + Python Playwright (`e2e/run_e2e.py`)

## Run Locally (Git Bash / Terminal)

```bash
npm install
```

- **Development server:**
  ```bash
  npm run dev
  ```
- **Production + PWA preview:**
  ```bash
  npm run build && npm run preview
  ```
- **Lint, Typecheck & Unit Tests:**
  ```bash
  npm run lint
  npx tsc -b --noEmit
  npm test
  ```
- **End-to-End Playwright Suite (against `dist/`):**
  ```bash
  /opt/pyenv/shims/python e2e/run_e2e.py
  ```
