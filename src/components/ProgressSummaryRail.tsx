import type { Habit, HabitLogs } from '../types/habit';
import {
  getTimeOfDayLabel,
  getTopActiveStreakHabit,
  isHabitCompleted,
} from '../utils/habits';

export interface ProgressSummaryRailProps {
  habits: Habit[];
  logs: HabitLogs;
  selectedDateKey: string;
  todayKey: string;
  weekStartsOn: 0 | 1;
}

const RING_RADIUS = 50;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS; // 314.16

/**
 * Right-hand summary rail matching Stitch Tablet (2 cards, w-32 ring, "DONE")
 * and Stitch Desktop (3 cards, w-36 ring, "COMPLETE" + Focus card).
 */
export function ProgressSummaryRail({
  habits,
  logs,
  selectedDateKey,
  todayKey,
  weekStartsOn,
}: ProgressSummaryRailProps) {
  const total = habits.length;
  const done = habits.filter((h) => isHabitCompleted(logs, selectedDateKey, h.id)).length;
  const remaining = habits.filter((h) => !isHabitCompleted(logs, selectedDateKey, h.id));
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  const offset = RING_CIRCUMFERENCE - (pct / 100) * RING_CIRCUMFERENCE;
  const isToday = selectedDateKey === todayKey;

  const top = getTopActiveStreakHabit(habits, logs, weekStartsOn, todayKey);

  const firstRemaining = remaining[0];
  const focusLabel =
    firstRemaining && firstRemaining.timeOfDay && firstRemaining.timeOfDay !== 'all-day'
      ? `${getTimeOfDayLabel(firstRemaining.timeOfDay)} Focus`
      : 'Remaining Focus';
  const remainingNames = remaining.slice(0, 2).map((h) => h.name);
  const moreCount = remaining.length - remainingNames.length;

  const card = 'rounded-md bg-surface-container border border-outline-variant';

  return (
    <aside aria-label="Daily Progress Summary" className="flex flex-col gap-gutter-md">
      {/* Completion Ring Card */}
      <article className={`${card} p-gutter-lg flex flex-col items-center gap-gutter-md`}>
        <header className="w-full flex items-center justify-between gap-gutter-sm">
          <h2 className="font-title text-title-md lg:text-title-lg text-on-surface">
            {isToday ? "Today's Progress" : 'Day Progress'}
          </h2>
          <span
            data-testid="daily-progress-ratio"
            className="font-mono text-mono-md text-primary tabular-nums"
          >
            {done} / {total}
          </span>
        </header>

        <div className="relative w-32 h-32 lg:w-36 lg:h-36 flex items-center justify-center">
          <svg
            data-testid="progress-ring-svg"
            className="w-full h-full -rotate-90"
            viewBox="0 0 120 120"
            role="img"
            aria-label={`${pct}% complete`}
          >
            <circle
              cx="60"
              cy="60"
              r={RING_RADIUS}
              fill="none"
              stroke="currentColor"
              strokeWidth="10"
              className="text-surface-container-highest"
            />
            <circle
              cx="60"
              cy="60"
              r={RING_RADIUS}
              fill="none"
              stroke="currentColor"
              strokeWidth="10"
              strokeLinecap={pct === 0 ? 'butt' : 'round'}
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={offset}
              className="text-primary-container transition-[stroke-dashoffset] duration-progress-fill ease-progress-fill"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span
              data-testid="daily-progress-percent"
              className="font-headline text-headline-md lg:text-headline-lg text-on-surface tabular-nums"
            >
              {pct}%
            </span>
            <span className="lg:hidden font-label text-label-sm text-on-surface-variant">DONE</span>
            <span className="hidden lg:inline font-label text-label-sm text-on-surface-variant">
              COMPLETE
            </span>
          </div>
        </div>

        {/* Tablet footer text */}
        <p className="lg:hidden font-body text-body-md text-on-surface-variant text-center">
          {total === 0
            ? 'Add a habit to start tracking.'
            : remaining.length === 0
              ? 'All habits complete today.'
              : `${remaining.length} ${remaining.length === 1 ? 'habit' : 'habits'} left before midnight reset.`}
        </p>

        {/* Desktop footer text */}
        <p className="hidden lg:block font-body text-body-md text-on-surface-variant text-center">
          {total === 0
            ? 'Add a habit to start tracking your day.'
            : remaining.length === 0
              ? `All ${total} habits checked in. Perfect neon-blue day.`
              : `Complete all ${total} habits to earn a perfect neon-blue day.`}
        </p>
      </article>

      {/* Longest Active Streak Card */}
      <article
        data-testid="top-habit-streak-card"
        className={`${card} p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-xs lg:gap-gutter-sm`}
      >
        <header className="flex items-center justify-between gap-gutter-sm">
          <h3 className="font-title text-title-md text-on-surface">Top Habit Streak</h3>
          <span className="font-mono text-mono-md text-secondary tabular-nums shrink-0">
            {top ? `${top.stats.currentStreak} ${top.stats.currentStreak === 1 ? 'DAY' : 'DAYS'}` : '0 DAYS'}
          </span>
        </header>
        <p className="font-body text-body-md text-on-surface-variant">
          {top
            ? `${top.habit.name} is your longest active chain${top.stats.currentStreak >= 7 ? `—${Math.floor(top.stats.currentStreak / 7)} ${Math.floor(top.stats.currentStreak / 7) === 1 ? 'week' : 'weeks'} unbroken.` : '.'}`
            : 'Check in on consecutive days to build your first streak.'}
        </p>
      </article>

      {/* Quick Insight Card (Desktop only, matching Stitch Desktop) */}
      <article
        data-testid="remaining-focus-card"
        className={`${card} hidden lg:flex p-gutter-lg flex-col gap-gutter-sm`}
      >
        <header className="flex items-center justify-between gap-gutter-sm">
          <h3 className="font-title text-title-md text-on-surface">{focusLabel}</h3>
          <span className="font-label text-label-md text-tertiary shrink-0">
            {remaining.length} REMAINING
          </span>
        </header>
        <p className="font-body text-body-md text-on-surface-variant">
          {total === 0
            ? 'No habits yet.'
            : remaining.length === 0
              ? 'Nothing left for this day. Enjoy the momentum.'
              : `${remainingNames.join(' and ')}${moreCount > 0 ? ` + ${moreCount} more` : ''} still ${remaining.length === 1 ? 'needs' : 'need'} a check-in.`}
        </p>
      </article>
    </aside>
  );
}
