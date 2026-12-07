import { useState } from 'react';
import { ArrowDown, ArrowUp, Check, Flame, Pencil, Plus, Sparkles } from 'lucide-react';
import type { Habit, HabitFilter, HabitLogs } from '../types/habit';
import { formatStitchDateCompact, getWeekDays } from '../utils/dates';
import {
  calculateDailyMomentumStreak,
  calculateHabitStats,
  calculateWeeklyConsistency,
  getHabitWeekTrail,
  getTimeOfDayLabel,
  HABIT_COLORS,
  isHabitCompleted,
} from '../utils/habits';
import { HabitIcon } from './HabitIcon';
import { ProgressSummaryRail } from './ProgressSummaryRail';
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

  const isToday = selectedDateKey === todayKey;
  const total = habits.length;
  const completedHabits = habits.filter((h) => isHabitCompleted(logs, selectedDateKey, h.id));
  const done = completedHabits.length;
  const remaining = total - done;
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);

  const momentum = calculateDailyMomentumStreak(habits, logs, todayKey);
  const consistency = calculateWeeklyConsistency(
    habits,
    logs,
    getWeekDays(selectedDateKey, weekStartsOn),
    todayKey,
  );

  const counts: Record<HabitFilter, number> = { all: total, remaining, completed: done };
  const visibleHabits = habits.filter((h) => {
    if (filter === 'all') return true;
    const isDone = isHabitCompleted(logs, selectedDateKey, h.id);
    return filter === 'completed' ? isDone : !isDone;
  });
  const canReorder = filter === 'all';

  let remainingCopy: string;
  if (total === 0) {
    remainingCopy = 'Add your first habit to start a streak.';
  } else if (remaining === 0) {
    remainingCopy = isToday
      ? 'All habits complete today.'
      : `All habits complete on ${formatStitchDateCompact(selectedDateKey)}.`;
  } else {
    const n = `${remaining} ${remaining === 1 ? 'habit' : 'habits'} left`;
    remainingCopy = isToday ? n : `${n} on ${formatStitchDateCompact(selectedDateKey)}`;
  }

  return (
    <div className="flex flex-col gap-gutter-md md:gap-gutter-lg">
      {/* Hero Streak Momentum Banner + 7-Day Strip */}
      <section
        aria-label="Streak momentum"
        data-testid="hero-streak-banner"
        className="rounded-card bg-surface-container border border-outline-variant p-gutter-md md:p-gutter-lg flex flex-col gap-gutter-md lg:grid lg:grid-cols-12 lg:items-center lg:gap-gutter-lg"
      >
        <div className="lg:col-span-5 flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm min-w-0">
              <Flame
                className="w-6 h-6 md:w-7 md:h-7 shrink-0 text-secondary fill-current"
                aria-hidden="true"
              />
              <span
                data-testid="hero-streak-value"
                className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface tabular-nums"
              >
                {momentum}-DAY STREAK
              </span>
            </div>
            <div className="md:hidden flex items-center gap-gutter-sm shrink-0">
              <span
                data-testid="daily-progress-ratio"
                className="font-mono text-mono-md text-on-surface-variant tabular-nums"
              >
                {done} / {total}
              </span>
              <span
                data-testid="daily-progress-percent"
                className="font-mono text-mono-md text-primary tabular-nums"
              >
                {pct}%
              </span>
            </div>
          </div>
          <p className="font-body text-body-md text-on-surface-variant text-balance">
            {isToday && remaining > 0 ? 'Keep your daily chain alive. ' : ''}
            <span data-testid="hero-remaining-text" className="text-primary">
              {remainingCopy}
            </span>
            {isToday && remaining > 0 ? ' before midnight reset.' : ''}
          </p>

          {/* Mobile linear progress */}
          <div
            data-testid="progress-linear-bar"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            aria-label="Daily progress"
            className="md:hidden mt-gutter-xs w-full h-2 rounded-full bg-surface-container-lowest overflow-hidden border border-outline-variant"
          >
            <div
              className="h-full bg-primary-container transition-[width] duration-progress-fill ease-progress-fill"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <div className="lg:col-span-7">
          <WeekStrip
            selectedDateKey={selectedDateKey}
            todayKey={todayKey}
            weekStartsOn={weekStartsOn}
            habits={habits}
            logs={logs}
            onSelectDate={onSelectDate}
            summary={
              total > 0 ? (
                <span
                  data-testid="weekly-consistency"
                  className="font-mono text-mono-md text-secondary tabular-nums"
                >
                  {consistency.completed} / {consistency.target} CHECK-INS ({consistency.percentage}%)
                </span>
              ) : null
            }
          />
        </div>
      </section>

      {total === 0 ? (
        <EmptyState onOpenNewHabit={onOpenNewHabit} onLoadStarters={onLoadStarters} />
      ) : (
        <div className="flex flex-col gap-gutter-md md:grid md:grid-cols-12 md:gap-gutter-lg md:items-start">
          {/* Habits Checklist */}
          <section
            aria-label={isToday ? "Today's habits" : 'Habits for selected day'}
            className="md:col-span-7 lg:col-span-8 flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between gap-gutter-md">
              <div
                role="group"
                aria-label="Filter habits"
                className="flex items-center gap-gutter-xs md:gap-gutter-sm overflow-x-auto no-scrollbar -mx-gutter-xs px-gutter-xs py-0.5"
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
                      className={`shrink-0 inline-flex items-center px-gutter-md py-gutter-xs rounded-full border font-label text-label-md transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer ${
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
              <span className="hidden lg:inline font-label text-label-sm text-outline shrink-0">
                Click any habit to check in
              </span>
            </div>

            {visibleHabits.length === 0 ? (
              <div
                data-testid="filter-empty-state"
                className="rounded-card bg-surface-container border border-dashed border-outline-variant p-gutter-lg text-center font-body text-body-md text-on-surface-variant"
              >
                {filter === 'remaining'
                  ? 'Nothing remaining. Every habit is checked in for this day.'
                  : 'No check-ins yet for this day. Tap a habit to check in.'}
              </div>
            ) : (
              <ul className="flex flex-col gap-gutter-sm">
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
                      canReorder={canReorder}
                      isFirst={fullIdx === 0}
                      isLast={fullIdx === habits.length - 1}
                      onToggle={() => onToggleHabit(habit.id, selectedDateKey)}
                      onEdit={() => onEditHabit(habit)}
                      onReorder={(dir) => onReorderHabit(habit.id, dir)}
                    />
                  );
                })}
              </ul>
            )}
          </section>

          {/* Right Summary Rail (Tablet + Desktop) */}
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
      )}
    </div>
  );
}

interface HabitCardProps {
  habit: Habit;
  logs: HabitLogs;
  selectedDateKey: string;
  todayKey: string;
  weekStartsOn: 0 | 1;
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
  canReorder,
  isFirst,
  isLast,
  onToggle,
  onEdit,
  onReorder,
}: HabitCardProps) {
  const done = isHabitCompleted(logs, selectedDateKey, habit.id);
  const theme = HABIT_COLORS[habit.color] ?? HABIT_COLORS.sky;
  const stats = calculateHabitStats(habit, logs, weekStartsOn, todayKey, selectedDateKey);
  const trail = getHabitWeekTrail(habit.id, logs, selectedDateKey);

  const btnBase =
    'rounded-control text-on-surface-variant hover:text-primary hover:bg-surface-container-highest disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer';
  const iconBtn = `w-8 h-8 ${btnBase}`;
  const reorderBtn = `w-8 h-6 ${btnBase}`;

  return (
    <li
      data-testid={`habit-card-${habit.id}`}
      className={`group rounded-card border flex items-stretch transition-colors duration-state-change ease-state-change ${
        done
          ? 'bg-surface-container-high border-primary-container hover:bg-surface-bright'
          : 'bg-surface-container border-outline-variant hover:border-primary hover:bg-surface-container-high'
      }`}
    >
      <button
        type="button"
        data-testid={`habit-toggle-${habit.id}`}
        aria-pressed={done}
        aria-label={`${done ? 'Undo check-in for' : 'Check in'} ${habit.name}`}
        onClick={onToggle}
        className="flex-1 min-w-0 flex items-center justify-between gap-gutter-sm md:gap-gutter-md p-gutter-md pr-gutter-xs text-left rounded-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer"
      >
        <span className="flex items-center gap-gutter-sm md:gap-gutter-md min-w-0">
          <span
            className={`w-8 h-8 md:w-9 md:h-9 shrink-0 rounded-control border flex items-center justify-center transition-colors duration-state-change ease-state-change ${
              done
                ? 'bg-primary-container text-on-primary-container border-primary animate-check-pop'
                : 'bg-surface-container-lowest text-outline border-outline-variant'
            }`}
            aria-hidden="true"
          >
            {done ? (
              <Check className="w-[18px] h-[18px] stroke-[3]" />
            ) : (
              <span className="w-3.5 h-3.5 rounded-full border-2 border-current" />
            )}
          </span>

          <span className="flex flex-col gap-gutter-xs min-w-0">
            <span className="flex items-center gap-gutter-sm min-w-0">
              <span
                className={`w-5 h-5 shrink-0 rounded-sm flex items-center justify-center ${theme.bgSoft} ${theme.text}`}
                aria-hidden="true"
              >
                <HabitIcon icon={habit.icon} className="w-3 h-3" />
              </span>
              <span className="font-title text-title-md text-on-surface truncate">{habit.name}</span>
            </span>
            {habit.description && (
              <span className="font-body text-body-md text-on-surface-variant truncate">
                {habit.description}
              </span>
            )}
            <span className="flex items-center gap-gutter-sm flex-wrap">
              <span className="font-label text-label-sm text-on-surface-variant">
                {getTimeOfDayLabel(habit.timeOfDay)}
              </span>
              <span className="text-on-surface-variant" aria-hidden="true">
                •
              </span>
              <span className="font-mono text-mono-md text-secondary tabular-nums">
                {stats.currentStreak}d streak
              </span>
              <span className="text-on-surface-variant" aria-hidden="true">
                •
              </span>
              <span className="font-mono text-mono-md text-on-surface-variant tabular-nums">
                {stats.weeklyCompletions}/{habit.targetDaysPerWeek} wk
              </span>
            </span>
          </span>
        </span>

        <span className="flex items-center gap-gutter-md shrink-0">
          <span
            data-testid={`habit-trail-${habit.id}`}
            className="flex items-center gap-1"
            role="img"
            aria-label={`Last 7 days: ${trail.filter((d) => d.completed).length} of 7 checked in`}
          >
            {trail.map((d) => (
              <span
                key={d.dateKey}
                className={`w-2 h-2 md:w-2.5 md:h-2.5 rounded-full ${
                  d.completed
                    ? d.isEndDay
                      ? 'bg-secondary-container'
                      : 'bg-primary-container'
                    : `bg-surface-container-lowest border ${d.isEndDay ? 'border-primary' : 'border-outline-variant'}`
                }`}
              />
            ))}
          </span>{' '}
          <span
            className={`hidden lg:inline font-label text-label-md px-gutter-sm py-gutter-xs rounded-control border ${
              done
                ? 'bg-surface-container-lowest text-secondary border-neon-cobalt'
                : 'bg-surface-container-high text-primary border-outline-variant'
            }`}
          >
            {done ? 'Done' : 'Check in'}
          </span>
        </span>
      </button>

      <div className="flex items-center gap-0.5 pr-gutter-sm shrink-0">
        {canReorder && (
          <div className="flex flex-col md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 transition-opacity duration-state-change">
            <button
              type="button"
              data-testid={`habit-up-${habit.id}`}
              aria-label={`Move ${habit.name} up`}
              disabled={isFirst}
              onClick={() => onReorder('up')}
              className={reorderBtn}
            >
              <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              data-testid={`habit-down-${habit.id}`}
              aria-label={`Move ${habit.name} down`}
              disabled={isLast}
              onClick={() => onReorder('down')}
              className={reorderBtn}
            >
              <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
        <button
          type="button"
          data-testid={`habit-edit-${habit.id}`}
          aria-label={`Edit ${habit.name}`}
          onClick={onEdit}
          className={iconBtn}
        >
          <Pencil className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </li>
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
      className="rounded-card bg-surface-container border border-dashed border-outline-variant p-gutter-lg md:p-section flex flex-col items-center text-center gap-gutter-md"
    >
      <div className="w-12 h-12 rounded-card bg-surface-container-high border border-primary-container text-primary flex items-center justify-center">
        <Sparkles className="w-6 h-6" aria-hidden="true" />
      </div>
      <div className="flex flex-col gap-gutter-xs max-w-sm">
        <h2 className="font-headline text-headline-md text-on-surface">Create your first habit</h2>
        <p className="font-body text-body-md text-on-surface-variant">
          Build visible momentum. Add a habit you want to check in on every day, or start with a
          proven starter set.
        </p>
      </div>
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-sm w-full sm:w-auto">
        <button
          type="button"
          data-testid="empty-new-habit-btn"
          onClick={onOpenNewHabit}
          className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-control bg-primary-container text-on-primary-container border border-primary hover:bg-primary hover:text-on-primary font-label text-label-lg transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          New Habit
        </button>
        <button
          type="button"
          data-testid="load-starters-btn"
          onClick={onLoadStarters}
          className="inline-flex items-center justify-center px-gutter-lg py-gutter-sm rounded-control bg-surface-container-high text-on-surface-variant border border-outline-variant hover:border-primary hover:text-primary font-label text-label-lg transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer"
        >
          Load Starter Habits
        </button>
      </div>
    </section>
  );
}
