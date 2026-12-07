import { useState } from 'react';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import type { Habit, HabitFilter, HabitLogs } from '../types/habit';
import {
  addDays,
  formatStitchDateCompact,
  formatStitchDateKicker,
  getWeekDays,
} from '../utils/dates';
import {
  calculateDailyMomentumStreak,
  calculateHabitStats,
  calculateWeeklyConsistency,
  getHabitWeekTrail,
  getTimeOfDayLabel,
  isHabitCompleted,
} from '../utils/habits';
import { ProgressSummaryRail } from './ProgressSummaryRail';
import {
  AddIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  CheckIcon,
  EditIcon,
  FireIcon,
} from './StitchIcons';
import { WeekStrip } from './WeekStrip';

export interface TodayViewProps {
  habits: Habit[];
  logs: HabitLogs;
  selectedDateKey: string;
  todayKey: string;
  weekStartsOn: 0 | 1;
  onSelectDate: (dateKey: string) => void;
  onToggleHabit: (habitId: string, dateKey: string) => void;
  onEditHabit: (habit: Habit) => void;
  onReorderHabit: (habitId: string, direction: 'up' | 'down') => void;
  onOpenNewHabit: () => void;
  onLoadStarters: () => void;
}

const FILTERS: { id: HabitFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'remaining', label: 'Remaining' },
  { id: 'completed', label: 'Completed' },
];

export function TodayView({
  habits,
  logs,
  selectedDateKey,
  todayKey,
  weekStartsOn,
  onSelectDate,
  onToggleHabit,
  onEditHabit,
  onReorderHabit,
  onOpenNewHabit,
  onLoadStarters,
}: TodayViewProps) {
  const [filter, setFilter] = useState<HabitFilter>('all');
  const [isManaging, setIsManaging] = useState(false);

  const isToday = selectedDateKey === todayKey;
  const total = habits.length;
  const completedCount = habits.filter((h) => isHabitCompleted(logs, selectedDateKey, h.id)).length;
  const remainingCount = total - completedCount;
  const pct = total === 0 ? 0 : Math.round((completedCount / total) * 100);

  const momentum = calculateDailyMomentumStreak(habits, logs, todayKey);
  const weekDays = getWeekDays(selectedDateKey, weekStartsOn);
  const todayWeekDays = getWeekDays(todayKey, weekStartsOn);
  const isCurrentWeek = weekDays[0] === todayWeekDays[0];
  const weekRangeLabel = `${formatStitchDateCompact(weekDays[0]).slice(5)} – ${formatStitchDateCompact(weekDays[6]).slice(5)}`;
  const consistency = calculateWeeklyConsistency(habits, logs, weekDays, todayKey);

  const goPrevWeek = () => {
    onSelectDate(addDays(selectedDateKey, -7));
  };

  const goNextWeek = () => {
    if (isCurrentWeek) return;
    const candidate = addDays(selectedDateKey, 7);
    onSelectDate(candidate > todayKey ? todayKey : candidate);
  };

  const counts: Record<HabitFilter, number> = {
    all: total,
    remaining: remainingCount,
    completed: completedCount,
  };

  const visibleHabits = habits.filter((h) => {
    if (filter === 'all') return true;
    const isDone = isHabitCompleted(logs, selectedDateKey, h.id);
    return filter === 'completed' ? isDone : !isDone;
  });

  const canReorder = filter === 'all';

  return (
    <div className="flex flex-col gap-gutter-md md:gap-gutter-lg">
      {/* Mobile Screen Title Row (< 768px) */}
      <div className="md:hidden flex items-baseline justify-between gap-gutter-sm">
        <h1 className="font-display text-display-lg-mobile text-on-surface">
          Today&apos;s Check-In
        </h1>
        <span
          data-testid="daily-progress-ratio"
          className="font-mono text-mono-md text-secondary tabular-nums shrink-0"
        >
          {completedCount} / {total}
        </span>
      </div>

      {/* Mobile Compact Hero Streak + Progress Card (< 768px) */}
      <section
        aria-label="Streak Momentum"
        data-testid="hero-streak-banner"
        className="md:hidden rounded-md bg-surface-container border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm"
      >
        <div className="flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-xs">
            <FireIcon filled className="w-[18px] h-[18px] text-secondary shrink-0" />
            <span
              data-testid="hero-streak-value"
              className="font-headline text-headline-lg-mobile text-on-surface tabular-nums"
            >
              {momentum}-DAY STREAK
            </span>
          </div>
          <span
            data-testid="daily-progress-percent"
            className="font-mono text-mono-md text-primary tabular-nums"
          >
            {pct}%
          </span>
        </div>

        {/* Linear Progress Bar */}
        <div
          data-testid="progress-linear-bar"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          aria-label="Daily progress"
          className="w-full h-2 rounded-full bg-surface-container-lowest overflow-hidden border border-outline-variant"
        >
          <div
            className="h-full bg-primary-container transition-[width] duration-progress-fill ease-progress-fill"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Compact 7-Day Strip */}
        <div className="flex items-center justify-between gap-gutter-xs pt-gutter-xs border-t border-outline-variant">
          <button
            type="button"
            data-testid="week-prev-btn"
            aria-label="Previous week"
            onClick={goPrevWeek}
            className="w-7 h-7 rounded bg-surface-container-high border border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary flex items-center justify-center transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <span
            data-testid="week-range-label"
            className="font-label text-label-sm uppercase text-on-surface-variant"
          >
            {weekRangeLabel}
          </span>
          <button
            type="button"
            data-testid="week-next-btn"
            aria-label="Next week"
            disabled={isCurrentWeek}
            onClick={goNextWeek}
            className="w-7 h-7 rounded bg-surface-container-high border border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary disabled:opacity-35 disabled:pointer-events-none flex items-center justify-center transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <WeekStrip
          variant="mobile"
          selectedDateKey={selectedDateKey}
          todayKey={todayKey}
          weekStartsOn={weekStartsOn}
          habits={habits}
          logs={logs}
          onSelectDate={onSelectDate}
        />
      </section>

      {/* Tablet Combined Page Header + Hero Streak Banner (768px - 1023px) */}
      <section
        aria-label="Streak Momentum"
        data-testid="hero-streak-banner"
        className="hidden md:flex lg:hidden rounded-md bg-surface-container border border-outline-variant p-gutter-lg flex-col gap-gutter-md"
      >
        <div className="flex items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-primary uppercase">
              {formatStitchDateKicker(selectedDateKey)}
            </span>
            <h1 className="font-headline text-headline-lg text-on-surface">
              Today&apos;s Check-In
            </h1>
          </div>

          <div className="flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-surface-container-high border border-tertiary-container text-secondary shrink-0">
            <FireIcon filled className="w-4 h-4 shrink-0" />
            <span data-testid="hero-streak-value" className="font-mono text-mono-md tabular-nums">
              {momentum}-DAY STREAK
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-gutter-sm">
          <span className="font-label text-label-md text-on-surface-variant">
            {isCurrentWeek ? "This Week's Consistency" : `Week of ${weekRangeLabel}`}
          </span>
          <div className="flex items-center gap-gutter-sm">
            <span
              data-testid="weekly-consistency"
              className="font-mono text-mono-md text-secondary tabular-nums"
            >
              {consistency.completed} / {consistency.target} ({consistency.percentage}%)
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                data-testid="week-prev-btn"
                aria-label="Previous week"
                onClick={goPrevWeek}
                className="w-7 h-7 rounded bg-surface-container-high border border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary flex items-center justify-center transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                data-testid="week-next-btn"
                aria-label="Next week"
                disabled={isCurrentWeek}
                onClick={goNextWeek}
                className="w-7 h-7 rounded bg-surface-container-high border border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary disabled:opacity-35 disabled:pointer-events-none flex items-center justify-center transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <WeekStrip
          variant="tablet"
          selectedDateKey={selectedDateKey}
          todayKey={todayKey}
          weekStartsOn={weekStartsOn}
          habits={habits}
          logs={logs}
          onSelectDate={onSelectDate}
        />
      </section>

      {/* Desktop Hero Streak Momentum Banner + 7-Day Consistency Strip (>= 1024px) */}
      <section
        aria-label="Streak Momentum"
        data-testid="hero-streak-banner"
        className="hidden lg:grid rounded-md bg-surface-container border border-outline-variant p-gutter-lg grid-cols-12 items-center gap-gutter-lg"
      >
        <div className="col-span-5 flex flex-col gap-gutter-xs">
          <div className="flex items-center gap-gutter-sm">
            <FireIcon filled className="w-6 h-6 text-secondary shrink-0" />
            <span
              data-testid="hero-streak-value"
              className="font-headline text-headline-lg text-on-surface tabular-nums"
            >
              {momentum}-DAY STREAK
            </span>
          </div>
          <p className="font-body text-body-md text-on-surface-variant text-balance">
            {total === 0 ? (
              <span data-testid="hero-remaining-text" className="text-primary">
                Add your first habit to start a streak.
              </span>
            ) : remainingCount === 0 ? (
              <span data-testid="hero-remaining-text" className="text-primary">
                {isToday
                  ? 'All habits complete today'
                  : `All habits complete on ${formatStitchDateCompact(selectedDateKey)}`}
              </span>
            ) : (
              <>
                Keep your daily chain alive.{' '}
                <span data-testid="hero-remaining-text" className="text-primary">
                  {remainingCount} {remainingCount === 1 ? 'habit' : 'habits'} left
                </span>{' '}
                {isToday
                  ? 'before midnight reset.'
                  : `on ${formatStitchDateCompact(selectedDateKey)}.`}
              </>
            )}
          </p>
        </div>

        <div className="col-span-7 flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <span className="font-label text-label-md text-on-surface-variant">
                {isCurrentWeek ? "This Week's Consistency" : `Week of ${weekRangeLabel}`}
              </span>
              {!isCurrentWeek && (
                <span className="font-label text-label-sm uppercase text-outline">
                  ({weekRangeLabel})
                </span>
              )}
            </div>
            <div className="flex items-center gap-gutter-sm">
              <span
                data-testid="weekly-consistency"
                className="font-mono text-mono-md text-secondary tabular-nums"
              >
                {consistency.completed} / {consistency.target} CHECK-INS ({consistency.percentage}%)
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  data-testid="week-prev-btn"
                  aria-label="Previous week"
                  onClick={goPrevWeek}
                  className="w-7 h-7 rounded bg-surface-container-high border border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary flex items-center justify-center transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  data-testid="week-next-btn"
                  aria-label="Next week"
                  disabled={isCurrentWeek}
                  onClick={goNextWeek}
                  className="w-7 h-7 rounded bg-surface-container-high border border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary disabled:opacity-35 disabled:pointer-events-none flex items-center justify-center transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          <WeekStrip
            variant="desktop"
            selectedDateKey={selectedDateKey}
            todayKey={todayKey}
            weekStartsOn={weekStartsOn}
            habits={habits}
            logs={logs}
            onSelectDate={onSelectDate}
          />
        </div>
      </section>

      {/* Past-Date Context Banner when viewing a previous day */}
      {!isToday && (
        <div
          data-testid="past-date-banner"
          className="rounded-md bg-surface-container-high border border-primary-container px-gutter-md py-gutter-xs flex items-center justify-between gap-gutter-sm"
        >
          <span className="font-label text-label-md text-on-surface">
            Viewing check-ins for{' '}
            <span className="text-primary">{formatStitchDateKicker(selectedDateKey)}</span>
          </span>
          <button
            type="button"
            data-testid="week-today-btn"
            onClick={() => onSelectDate(todayKey)}
            className="px-gutter-sm py-1 rounded bg-primary-container text-on-primary-container border border-primary font-label text-label-sm hover:bg-primary hover:text-on-primary transition-colors duration-state-change cursor-pointer"
          >
            Back to Today
          </button>
        </div>
      )}

      {/* Main Split Workspace (ALWAYS rendered to match Stitch 8/4 and 7/5 layout) */}
      <div className="flex flex-col gap-gutter-md md:grid md:grid-cols-12 md:gap-gutter-lg md:items-start">
        {/* Left Column: Filter Chips + Today's Habits Checklist */}
        <section
          aria-label={isToday ? "Today's Habits" : 'Habits for selected day'}
          className="md:col-span-7 lg:col-span-8 flex flex-col gap-gutter-md"
        >
          {/* Filter Bar */}
          <div className="flex items-center justify-between gap-gutter-sm md:gap-gutter-md">
            <div
              role="group"
              aria-label="Filter habits"
              className="flex items-center gap-gutter-xs md:gap-gutter-sm overflow-x-auto no-scrollbar pb-gutter-xs md:pb-0"
            >
              {FILTERS.map((f) => {
                const active = filter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    data-testid={`filter-${f.id}`}
                    aria-pressed={active}
                    onClick={() => setFilter(f.id)}
                    className={`shrink-0 inline-flex items-center px-2.5 md:px-gutter-md py-gutter-xs rounded-full border font-label text-label-md transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer ${
                      active
                        ? 'bg-primary-container text-on-primary-container border-primary'
                        : 'bg-surface-container-high text-on-surface-variant border-outline-variant hover:border-primary hover:text-primary'
                    }`}
                  >
                    {f.label} (<span className="font-mono tabular-nums">{counts[f.id]}</span>)
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-gutter-sm shrink-0">
              <span className="hidden lg:inline font-label text-label-sm text-outline">
                Click any habit to check in
              </span>
              {total > 0 && (
                <button
                  type="button"
                  data-testid="toggle-manage-habits"
                  aria-pressed={isManaging}
                  onClick={() => setIsManaging((m) => !m)}
                  className={`px-gutter-sm py-gutter-xs rounded border font-label text-label-sm transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer ${
                    isManaging
                      ? 'bg-primary-container text-on-primary-container border-primary'
                      : 'bg-surface-container-high text-on-surface-variant border-outline-variant hover:border-primary hover:text-primary'
                  }`}
                >
                  {isManaging ? 'Done' : 'Manage'}
                </button>
              )}
            </div>
          </div>

          {/* Habit List / Empty States */}
          {total === 0 ? (
            <EmptyState onOpenNewHabit={onOpenNewHabit} onLoadStarters={onLoadStarters} />
          ) : visibleHabits.length === 0 ? (
            <div
              data-testid="filter-empty-state"
              className="rounded-md bg-surface-container border border-dashed border-outline-variant p-gutter-lg text-center font-body text-body-md text-on-surface-variant"
            >
              {filter === 'remaining'
                ? 'Nothing remaining. Every habit is checked in for this day.'
                : 'No check-ins yet for this day. Tap a habit to check in.'}
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-sm">
              {visibleHabits.map((habit) => {
                const fullIdx = habits.findIndex((h) => h.id === habit.id);
                return (
                  <HabitCard
                    key={habit.id}
                    habit={habit}
                    logs={logs}
                    selectedDateKey={selectedDateKey}
                    todayKey={todayKey}
                    weekStartsOn={weekStartsOn}
                    isManaging={isManaging}
                    canReorder={canReorder}
                    isFirst={fullIdx === 0}
                    isLast={fullIdx === habits.length - 1}
                    onToggle={() => onToggleHabit(habit.id, selectedDateKey)}
                    onEdit={() => onEditHabit(habit)}
                    onReorder={(dir) => onReorderHabit(habit.id, dir)}
                  />
                );
              })}
            </div>
          )}
        </section>

        {/* Right Column: Completion Ring + Streak Summary Rail (Tablet + Desktop) */}
        <div className="hidden md:block md:col-span-5 lg:col-span-4">
          <ProgressSummaryRail
            habits={habits}
            logs={logs}
            selectedDateKey={selectedDateKey}
            todayKey={todayKey}
            weekStartsOn={weekStartsOn}
          />
        </div>
      </div>
    </div>
  );
}

interface HabitCardProps {
  habit: Habit;
  logs: HabitLogs;
  selectedDateKey: string;
  todayKey: string;
  weekStartsOn: 0 | 1;
  isManaging: boolean;
  canReorder: boolean;
  isFirst: boolean;
  isLast: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onReorder: (direction: 'up' | 'down') => void;
}

function HabitCard({
  habit,
  logs,
  selectedDateKey,
  todayKey,
  weekStartsOn,
  isManaging,
  canReorder,
  isFirst,
  isLast,
  onToggle,
  onEdit,
  onReorder,
}: HabitCardProps) {
  const done = isHabitCompleted(logs, selectedDateKey, habit.id);
  const stats = calculateHabitStats(habit, logs, weekStartsOn, todayKey, selectedDateKey);
  const trail = getHabitWeekTrail(habit.id, logs, selectedDateKey);
  const timeLabel = getTimeOfDayLabel(habit.timeOfDay);

  const cardSurfaceClass = done
    ? 'rounded-md bg-surface-container-high border border-primary-container hover:bg-surface-bright transition-colors duration-state-change ease-state-change'
    : 'rounded-md bg-surface-container border border-outline-variant hover:border-primary hover:bg-surface-container-high transition-colors duration-state-change ease-state-change';

  const leftContent = (
    <span className="flex items-center gap-gutter-sm lg:gap-gutter-md min-w-0">
      <span
        className={`w-8 h-8 lg:w-9 lg:h-9 shrink-0 rounded flex items-center justify-center border transition-colors duration-state-change ease-state-change ${
          done
            ? 'bg-primary-container text-on-primary-container border-primary animate-check-pop'
            : 'bg-surface-container-lowest text-outline border-outline-variant'
        }`}
        aria-hidden="true"
      >
        {done ? (
          <CheckIcon className="w-4 h-4 lg:w-[18px] lg:h-[18px]" />
        ) : (
          <span className="w-3.5 h-3.5 lg:w-4 lg:h-4 rounded-full border-[1.75px] border-current" />
        )}
      </span>

      <span className="flex flex-col lg:gap-gutter-xs min-w-0">
        <span className="font-title text-title-md text-on-surface [overflow-wrap:anywhere]">
          {habit.name}
        </span>

        {/* Mobile & Tablet compact subtitle */}
        <span className="lg:hidden font-label text-label-sm text-on-surface-variant whitespace-nowrap">
          {timeLabel} •{' '}
          <span className="font-mono text-secondary tabular-nums">{stats.currentStreak}d</span>
        </span>

        {/* Desktop subtitle */}
        <span className="hidden lg:flex items-center gap-gutter-sm whitespace-nowrap">
          <span className="font-label text-label-sm text-on-surface-variant">{timeLabel}</span>
          <span className="text-on-surface-variant" aria-hidden="true">
            •
          </span>
          <span className="font-mono text-mono-md text-secondary tabular-nums">
            {stats.currentStreak}d streak
          </span>
        </span>
      </span>
    </span>
  );

  if (!isManaging) {
    return (
      <button
        type="button"
        data-testid={`habit-card-${habit.id}`}
        aria-pressed={done}
        aria-label={`${done ? 'Undo check-in for' : 'Check in'} ${habit.name}`}
        onClick={onToggle}
        className={`w-full p-gutter-md flex items-center justify-between gap-gutter-sm lg:gap-gutter-md text-left focus-visible:outline-none focus-visible:ring-2 ${
          done ? 'focus-visible:ring-secondary' : 'focus-visible:ring-primary'
        } cursor-pointer ${cardSurfaceClass}`}
      >
        {leftContent}

        <span className="flex items-center gap-gutter-md shrink-0">
          <span
            data-testid={`habit-trail-${habit.id}`}
            className="flex items-center gap-1 lg:gap-gutter-xs"
            role="img"
            aria-label={`Last 7 days: ${trail.filter((d) => d.completed).length} of 7 checked in`}
          >
            {trail.map((d) => (
              <span
                key={d.dateKey}
                className={`w-2 h-2 lg:w-2.5 lg:h-2.5 rounded-full ${
                  d.completed
                    ? d.isEndDay
                      ? 'bg-secondary-container'
                      : 'bg-primary-container'
                    : `bg-surface-container-lowest border ${
                        d.isEndDay ? 'border-primary' : 'border-outline-variant'
                      }`
                }`}
              />
            ))}
          </span>{' '}
          <span
            className={`hidden lg:inline font-label text-label-md px-gutter-sm py-gutter-xs rounded border ${
              done
                ? 'bg-surface-container-lowest text-secondary border-neon-cobalt'
                : 'bg-surface-container-high text-primary border-outline-variant'
            }`}
          >
            {done ? 'Done' : 'Check in'}
          </span>
        </span>
      </button>
    );
  }

  const manageBtn =
    'w-8 h-8 rounded bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer';

  return (
    <div
      data-testid={`habit-card-${habit.id}`}
      className={`w-full p-gutter-md flex items-center justify-between gap-gutter-sm ${cardSurfaceClass}`}
    >
      <button
        type="button"
        data-testid={`habit-toggle-${habit.id}`}
        aria-pressed={done}
        aria-label={`${done ? 'Undo check-in for' : 'Check in'} ${habit.name}`}
        onClick={onToggle}
        className="flex-1 min-w-0 flex items-center text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary rounded cursor-pointer"
      >
        {leftContent}
      </button>

      <div className="flex items-center gap-gutter-xs shrink-0">
        {canReorder && (
          <>
            <button
              type="button"
              data-testid={`habit-up-${habit.id}`}
              aria-label={`Move ${habit.name} up`}
              disabled={isFirst}
              onClick={() => onReorder('up')}
              className={manageBtn}
            >
              <ArrowUpIcon className="w-4 h-4" />
            </button>
            <button
              type="button"
              data-testid={`habit-down-${habit.id}`}
              aria-label={`Move ${habit.name} down`}
              disabled={isLast}
              onClick={() => onReorder('down')}
              className={manageBtn}
            >
              <ArrowDownIcon className="w-4 h-4" />
            </button>
          </>
        )}
        <button
          type="button"
          data-testid={`habit-edit-${habit.id}`}
          aria-label={`Edit ${habit.name}`}
          onClick={onEdit}
          className={manageBtn}
        >
          <EditIcon className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

function EmptyState({
  onOpenNewHabit,
  onLoadStarters,
}: {
  onOpenNewHabit: () => void;
  onLoadStarters: () => void;
}) {
  return (
    <section
      data-testid="today-empty-state"
      className="rounded-md bg-surface-container border border-dashed border-outline-variant p-gutter-lg flex flex-col items-center text-center gap-gutter-md"
    >
      <div className="w-12 h-12 rounded-md bg-surface-container-high border border-primary-container text-primary flex items-center justify-center">
        <Sparkles className="w-6 h-6" aria-hidden="true" />
      </div>
      <div className="flex flex-col gap-gutter-xs max-w-sm">
        <h2 className="font-headline text-headline-md text-on-surface">Create your first habit</h2>
        <p className="font-body text-body-md text-on-surface-variant">
          Add a daily target habit to check in on, or load the 6-habit Cyber Cobalt starter set.
        </p>
      </div>
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-sm w-full sm:w-auto">
        <button
          type="button"
          data-testid="empty-new-habit-btn"
          onClick={onOpenNewHabit}
          className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-primary-container text-on-primary-container border border-primary hover:bg-primary hover:text-on-primary font-label text-label-lg transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer"
        >
          <AddIcon className="w-4 h-4" />
          New Habit
        </button>
        <button
          type="button"
          data-testid="load-starters-btn"
          onClick={onLoadStarters}
          className="inline-flex items-center justify-center px-gutter-lg py-gutter-sm rounded bg-surface-container-high text-on-surface-variant border border-outline-variant hover:border-primary hover:text-primary font-label text-label-lg transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer"
        >
          Load Starter Habits
        </button>
      </div>
    </section>
  );
}
