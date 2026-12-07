import type { ReactNode } from 'react';
import {
  Bell,
  CalendarDays,
  CheckCircle2,
  Flame,
  Moon,
  Plus,
  SlidersHorizontal,
  Sun,
  X,
  Zap,
} from 'lucide-react';
import type { ActiveTab } from '../types/habit';
import { formatStitchDateCompact, formatStitchDateKicker } from '../utils/dates';

export interface AppShellProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  headerDateKey: string;
  activeStreak: number;
  resolvedTheme: 'light' | 'dark';
  onQuickThemeToggle: () => void;
  onOpenNewHabit: () => void;
  showReminderBanner: boolean;
  remainingToday: number;
  onDismissReminder: () => void;
  storageError: string | null;
  children: ReactNode;
}

const NAV_ITEMS = [
  { id: 'today', label: 'Today', testId: 'nav-today', icon: CheckCircle2 },
  { id: 'calendar', label: 'Calendar', testId: 'nav-calendar', icon: CalendarDays },
  { id: 'stats', label: 'Streaks', testId: 'nav-stats', icon: Flame },
  { id: 'settings', label: 'Settings', testId: 'nav-settings', icon: SlidersHorizontal },
] as const;

const DESKTOP_PAGE_TITLES: Record<ActiveTab, string> = {
  today: "Today's Check-In",
  calendar: 'Monthly Calendar',
  stats: 'Streaks & Stats',
  settings: 'Settings',
};

export function AppShell({
  activeTab,
  onSelectTab,
  headerDateKey,
  activeStreak,
  resolvedTheme,
  onQuickThemeToggle,
  onOpenNewHabit,
  showReminderBanner,
  remainingToday,
  onDismissReminder,
  storageError,
  children,
}: AppShellProps) {
  const themeToggleLabel =
    resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col lg:flex-row">
      {/* Desktop Persistent Left Rail (>= 1024px) */}
      <aside className="hidden lg:flex w-60 shrink-0 sticky top-0 h-screen bg-surface-container-lowest border-r border-outline-variant flex-col justify-between p-gutter-lg">
        <div className="flex flex-col gap-gutter-xl">
          {/* Brand Mark */}
          <div className="flex items-center gap-gutter-sm">
            <div className="w-9 h-9 rounded-card bg-primary-container text-on-primary-container border border-primary flex items-center justify-center shrink-0">
              <Zap className="w-[18px] h-[18px] fill-current" aria-hidden="true" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-headline text-headline-md text-on-surface tracking-tight leading-none">
                GOGIGI
              </span>
              <span className="font-label text-label-sm text-primary uppercase mt-0.5">
                HABIT TRACKER
              </span>
            </div>
          </div>

          {/* Primary Navigation */}
          <nav aria-label="Main navigation" className="flex flex-col gap-gutter-xs">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={item.testId}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => onSelectTab(item.id)}
                  className={
                    active
                      ? 'flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-control bg-surface-container-high text-primary border border-primary-container font-label text-label-lg transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer text-left'
                      : 'flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-control text-on-surface-variant border border-transparent hover:bg-surface-container hover:text-on-surface font-label text-label-lg transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer text-left'
                  }
                >
                  <Icon className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Local-First Device Footer */}
        <div className="pt-gutter-md border-t border-outline-variant flex flex-col gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <div className="w-9 h-9 rounded-full bg-surface-container-high border border-neon-cobalt flex items-center justify-center text-secondary shrink-0">
              <Flame className="w-4 h-4 fill-current" aria-hidden="true" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-label text-label-md text-on-surface tabular-nums truncate">
                {' '}
                {activeStreak}d active streak
              </span>
              <span className="font-label text-label-sm text-on-surface-variant truncate">
                Local-first · Offline ready
              </span>
            </div>
          </div>

          <button
            type="button"
            data-testid="theme-quick-toggle"
            aria-label={themeToggleLabel}
            onClick={onQuickThemeToggle}
            className="w-full flex items-center justify-between px-gutter-md py-gutter-xs rounded-control bg-surface-container-high border border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary font-label text-label-md transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer"
          >
            <span>{resolvedTheme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
            {resolvedTheme === 'dark' ? (
              <Sun className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
          </button>
        </div>
      </aside>

      {/* Content Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Top Header (< 768px) */}
        <header className="md:hidden sticky top-0 z-30 bg-surface border-b border-outline-variant px-gutter-md pt-gutter-md pb-gutter-sm flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <div className="w-8 h-8 rounded-card bg-primary-container text-on-primary-container border border-primary flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4 fill-current" aria-hidden="true" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-headline text-headline-md text-on-surface leading-none">
                GOGIGI
              </span>
              <span className="font-label text-label-sm text-primary uppercase mt-0.5 truncate">
                {formatStitchDateCompact(headerDateKey)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-gutter-sm shrink-0">
            <button
              type="button"
              data-testid="theme-quick-toggle"
              aria-label={themeToggleLabel}
              onClick={onQuickThemeToggle}
              className="w-9 h-9 rounded-control bg-surface-container-high border border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary flex items-center justify-center transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer"
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              data-testid="new-habit-btn"
              aria-label="Add new habit"
              onClick={onOpenNewHabit}
              className="w-9 h-9 rounded-control bg-primary-container text-on-primary-container border border-primary hover:bg-primary hover:text-on-primary inline-flex items-center justify-center transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer"
            >
              <Plus className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Tablet Top Navigation Bar (768px - 1023px) */}
        <header className="hidden md:flex lg:hidden sticky top-0 z-30 bg-surface-container-lowest border-b border-outline-variant px-gutter-lg py-gutter-md items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-lg min-w-0">
            <div className="flex items-center gap-gutter-sm shrink-0">
              <div className="w-8 h-8 rounded-card bg-primary-container text-on-primary-container border border-primary flex items-center justify-center shrink-0">
                <Zap className="w-4 h-4 fill-current" aria-hidden="true" />
              </div>
              <span className="font-headline text-headline-md text-on-surface leading-none">
                GOGIGI
              </span>
            </div>

            <nav aria-label="Tablet navigation" className="flex items-center gap-gutter-xs">
              {NAV_ITEMS.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={item.testId}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => onSelectTab(item.id)}
                    className={
                      active
                        ? 'px-gutter-md py-gutter-xs rounded-control bg-surface-container-high text-primary border border-primary-container font-label text-label-md whitespace-nowrap shrink-0 transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer'
                        : 'px-gutter-md py-gutter-xs rounded-control text-on-surface-variant border border-transparent hover:bg-surface-container hover:text-on-surface font-label text-label-md whitespace-nowrap shrink-0 transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer'
                    }
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-gutter-sm shrink-0">
            <button
              type="button"
              data-testid="theme-quick-toggle"
              aria-label={themeToggleLabel}
              onClick={onQuickThemeToggle}
              className="w-9 h-9 rounded-control bg-surface-container-high border border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary flex items-center justify-center transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer"
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              data-testid="new-habit-btn"
              onClick={onOpenNewHabit}
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-control bg-primary-container text-on-primary-container border border-primary hover:bg-primary hover:text-on-primary font-label text-label-md whitespace-nowrap transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>New Habit</span>
            </button>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 min-w-0 px-gutter-md py-gutter-md pb-24 md:p-gutter-lg md:pb-gutter-lg lg:px-gutter-xl lg:py-gutter-lg">
          <div className="max-w-5xl mx-auto flex flex-col gap-gutter-md md:gap-gutter-lg">
            {/* Desktop Workspace Header (>= 1024px) */}
            <header className="hidden lg:flex items-center justify-between gap-gutter-md">
              <div className="flex flex-col">
                <span className="font-label text-label-md text-primary uppercase">
                  {formatStitchDateKicker(headerDateKey)}
                </span>
                <h1 className="font-display text-display-lg text-on-surface">
                  {DESKTOP_PAGE_TITLES[activeTab]}
                </h1>
              </div>

              <button
                type="button"
                data-testid="new-habit-btn"
                onClick={onOpenNewHabit}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-control bg-primary-container text-on-primary-container border border-primary hover:bg-primary hover:text-on-primary font-label text-label-lg whitespace-nowrap transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>New Habit</span>
              </button>
            </header>

            {/* Mobile & Tablet Page Heading (< 1024px) */}
            <header className="lg:hidden flex items-baseline justify-between gap-gutter-sm">
              <h1 className="font-display text-display-lg-mobile md:text-headline-lg text-on-surface">
                {DESKTOP_PAGE_TITLES[activeTab]}
              </h1>
              <span className="hidden md:inline font-label text-label-md text-primary uppercase">
                {formatStitchDateKicker(headerDateKey)}
              </span>
            </header>

            {/* Storage Quota / Persistence Error Alert */}
            {storageError && (
              <div
                role="alert"
                data-testid="storage-error-banner"
                className="rounded-card bg-error-container border border-error px-gutter-md py-gutter-sm font-body text-body-md text-on-error-container"
              >
                {storageError}
              </div>
            )}

            {/* Cyber Cobalt Dismissible Daily Reminder Banner */}
            {showReminderBanner && (
              <div
                role="status"
                data-testid="reminder-banner"
                className="rounded-card bg-surface-container-high border border-primary-container px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md"
              >
                <div className="flex items-center gap-gutter-sm min-w-0">
                  <div className="w-7 h-7 rounded-control bg-primary-container/15 border border-primary-container/40 text-primary flex items-center justify-center shrink-0">
                    <Bell className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <p className="font-body text-body-md text-on-surface">
                    <span className="font-mono text-mono-md text-secondary tabular-nums">
                      {remainingToday}
                    </span>{' '}
                    habit{remainingToday === 1 ? '' : 's'} left to check in today.
                  </p>
                </div>

                <button
                  type="button"
                  data-testid="reminder-banner-dismiss"
                  aria-label="Dismiss reminder"
                  onClick={onDismissReminder}
                  className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-control bg-surface-container text-on-surface-variant border border-outline-variant hover:border-primary hover:text-primary font-label text-label-md shrink-0 transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer"
                >
                  <span>Dismiss</span>
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            {children}
          </div>
        </main>

        {/* Mobile Fixed Bottom Navigation (< 768px) */}
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-surface-container-lowest border-t border-outline-variant px-gutter-md pt-gutter-sm pb-safe grid grid-cols-4 gap-gutter-xs"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={item.testId}
                aria-current={active ? 'page' : undefined}
                onClick={() => onSelectTab(item.id)}
                className={
                  active
                    ? 'flex flex-col items-center gap-1 py-gutter-xs rounded-control text-primary bg-surface-container-high border border-primary-container transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer'
                    : 'flex flex-col items-center gap-1 py-gutter-xs rounded-control text-on-surface-variant border border-transparent hover:text-on-surface transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer'
                }
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="font-label text-label-sm">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
