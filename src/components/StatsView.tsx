import { useState } from 'react';
import { ArchiveRestore, Award, CheckCircle2, Trash2, TrendingUp } from 'lucide-react';
import type { Habit, HabitLogs } from '../types/habit';
import { getTodayKey } from '../utils/dates';
import {
  calculateHabitStats,
  getHabitWeekTrail,
  getTimeOfDayLabel,
} from '../utils/habits';
import { CalendarView } from './CalendarView';
import { HabitIllustration3D } from './HabitIllustration3D';
import { FireIcon } from './StitchIcons';

export interface StatsViewProps {
  habits: Habit[];
  archivedHabits: Habit[];
  logs: HabitLogs;
  todayKey?: string;
  weekStartsOn: 0 | 1;
  onToggleHabit: (habitId: string, dateKey: string) => void;
  onUnarchiveHabit: (habitId: string) => void;
  onDeleteHabit: (habitId: string) => void;
}

export function StatsView({
  habits,
  archivedHabits,
  logs,
  todayKey: todayKeyProp,
  weekStartsOn,
  onToggleHabit,
  onUnarchiveHabit,
  onDeleteHabit,
}: StatsViewProps) {
  const todayKey = todayKeyProp ?? getTodayKey();
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const habitStatsList = habits.map((h) => ({
    habit: h,
    stats: calculateHabitStats(h, logs, weekStartsOn, todayKey),
    trail: getHabitWeekTrail(h.id, logs, todayKey),
  }));

  let totalCheckIns = 0;
  for (const [dateKey, dayMap] of Object.entries(logs)) {
    if (dateKey > todayKey || !dayMap) continue;
    for (const done of Object.values(dayMap)) {
      if (done === true) totalCheckIns++;
    }
  }

  const overallBestStreak = habitStatsList.reduce(
    (max, item) => Math.max(max, item.stats.bestStreak),
    0,
  );

  const avg30dRate =
    habitStatsList.length > 0
      ? Math.round(
          habitStatsList.reduce((sum, item) => sum + item.stats.completionRate30d, 0) /
            habitStatsList.length,
        )
      : 0;

  return (
    <div data-testid="stats-view" className="flex flex-col gap-gutter-md md:gap-gutter-lg">
      {/* 3 KPI Overview Cards */}
      <div className="grid grid-cols-3 gap-gutter-sm md:gap-gutter-md">
        <article
          data-testid="stat-total-checkins"
          className="rounded-md bg-surface-container border border-outline-variant p-gutter-sm sm:p-gutter-md flex flex-col gap-gutter-xs min-w-0"
        >
          <div className="flex items-center gap-gutter-xs text-primary min-w-0">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="font-label text-label-sm uppercase truncate">Check-ins</span>
          </div>{' '}
          <span className="font-mono text-title-lg sm:text-mono-lg text-on-surface tabular-nums whitespace-nowrap">
            {totalCheckIns}
          </span>
        </article>

        <article
          data-testid="stat-best-streak"
          className="rounded-md bg-surface-container border border-outline-variant p-gutter-sm sm:p-gutter-md flex flex-col gap-gutter-xs min-w-0"
        >
          <div className="flex items-center gap-gutter-xs text-secondary min-w-0">
            <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="font-label text-label-sm uppercase truncate">
              <span className="sm:hidden">Best</span>
              <span className="hidden sm:inline">Best Streak</span>
            </span>
          </div>{' '}
          <span className="font-mono text-title-lg sm:text-mono-lg text-on-surface tabular-nums whitespace-nowrap">
            {overallBestStreak} {overallBestStreak === 1 ? 'day' : 'days'}
          </span>
        </article>

        <article
          data-testid="stat-30d-avg"
          className="rounded-md bg-surface-container border border-outline-variant p-gutter-sm sm:p-gutter-md flex flex-col gap-gutter-xs min-w-0"
        >
          <div className="flex items-center gap-gutter-xs text-tertiary min-w-0">
            <TrendingUp className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="font-label text-label-sm uppercase truncate">
              <span className="sm:hidden">30d Avg</span>
              <span className="hidden sm:inline">30-Day Avg</span>
            </span>
          </div>{' '}
          <span className="font-mono text-title-lg sm:text-mono-lg text-on-surface tabular-nums whitespace-nowrap">
            {avg30dRate}%
          </span>
        </article>
      </div>

      {/* Unified Monthly Calendar History & Past-Day Check-In */}
      <CalendarView
        habits={habits}
        logs={logs}
        todayKey={todayKey}
        weekStartsOn={weekStartsOn}
        onToggleHabit={onToggleHabit}
      />

      {/* Per-Habit Consistency Breakdown */}
      <section
        aria-label="Habit consistency breakdown"
        className="rounded-md bg-surface-container border border-outline-variant p-gutter-md md:p-gutter-lg flex flex-col gap-gutter-md"
      >
        <h2 className="font-title text-title-lg text-on-surface">Habit Consistency</h2>

        {habitStatsList.length === 0 ? (
          <p className="font-body text-body-md text-on-surface-variant py-gutter-md text-center">
            Create habits in the Today tab to see your streaks and 30-day analytics.
          </p>
        ) : (
          <div className="flex flex-col gap-gutter-md">
            {habitStatsList.map(({ habit, stats, trail }) => (
              <article
                key={habit.id}
                data-testid={`stat-habit-${habit.id}`}
                className="pb-gutter-md border-b border-outline-variant last:border-b-0 last:pb-0 flex flex-col gap-gutter-sm"
              >
                <div className="flex items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-sm min-w-0">
                    <div className="w-10 h-10 shrink-0 rounded bg-surface-container-lowest border border-outline-variant p-0.5 flex items-center justify-center">
                      <HabitIllustration3D icon={habit.icon} className="w-full h-full" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-title text-title-md text-on-surface truncate">
                        {habit.name}
                      </h3>
                      <p className="font-mono text-mono-md text-on-surface-variant tabular-nums">
                        {getTimeOfDayLabel(habit.timeOfDay)} · {stats.totalCompletions} total · Best{' '}
                        {stats.bestStreak}d · {stats.weeklyCompletions}/{habit.targetDaysPerWeek} wk
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-gutter-sm shrink-0">
                    <span className="inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full bg-surface-container-high border border-neon-cobalt font-mono text-mono-md text-secondary tabular-nums">
                      <FireIcon filled className="w-3.5 h-3.5" />
                      {stats.currentStreak}d
                    </span>
                    <span className="font-mono text-mono-md text-primary tabular-nums w-10 text-right">
                      {stats.completionRate30d}%
                    </span>
                  </div>
                </div>

                {/* 7-day circular trail + 30d progress bar */}
                <div className="flex items-center gap-gutter-md">
                  <div
                    className="flex items-center gap-1 shrink-0"
                    aria-label="Last 7 days completion trail"
                  >
                    {trail.map((d) => (
                      <span
                        key={d.dateKey}
                        title={d.dateKey}
                        className={`w-2.5 h-2.5 rounded-full ${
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
                  </div>
                  <div className="flex-1 h-2 rounded-full bg-surface-container-lowest border border-outline-variant overflow-hidden">
                    <div
                      className="h-full bg-primary-container transition-[width] duration-progress-fill ease-progress-fill"
                      style={{ width: `${stats.completionRate30d}%` }}
                    />
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Archived Habits */}
      {archivedHabits.length > 0 && (
        <section
          data-testid="archived-habits-section"
          aria-label="Archived habits"
          className="rounded-md bg-surface-container border border-outline-variant p-gutter-md md:p-gutter-lg flex flex-col gap-gutter-sm"
        >
          <h2 className="font-title text-title-md text-on-surface">
            Archived Habits ({archivedHabits.length})
          </h2>

          <div className="flex flex-col gap-gutter-sm">
            {archivedHabits.map((h) => {
              const confirming = confirmDeleteId === h.id;
              return (
                <div
                  key={h.id}
                  className="flex items-center justify-between gap-gutter-sm p-gutter-sm rounded bg-surface-container-low border border-outline-variant"
                >
                  <div className="flex items-center gap-gutter-sm min-w-0">
                    <div className="w-8 h-8 shrink-0 rounded bg-surface-container-lowest border border-outline-variant p-0.5 flex items-center justify-center">
                      <HabitIllustration3D icon={h.icon} className="w-full h-full" />
                    </div>
                    <span className="font-body text-body-md text-on-surface-variant truncate">
                      {h.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-gutter-xs shrink-0">
                    <button
                      type="button"
                      data-testid={`archive-restore-${h.id}`}
                      onClick={() => onUnarchiveHabit(h.id)}
                      className="px-gutter-sm py-1.5 rounded bg-surface-container-high border border-primary-container text-primary hover:bg-primary-container hover:text-on-primary-container font-label text-label-md flex items-center gap-1 transition-colors duration-state-change cursor-pointer"
                    >
                      <ArchiveRestore className="w-3.5 h-3.5" aria-hidden="true" />
                      Restore
                    </button>

                    {!confirming ? (
                      <button
                        type="button"
                        data-testid={`archive-delete-${h.id}`}
                        aria-label={`Delete ${h.name}`}
                        onClick={() => setConfirmDeleteId(h.id)}
                        className="p-1.5 rounded bg-error-container border border-error text-on-error-container hover:bg-error hover:text-on-error transition-colors duration-state-change cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        data-testid={`archive-delete-confirm-${h.id}`}
                        onClick={() => {
                          onDeleteHabit(h.id);
                          setConfirmDeleteId(null);
                        }}
                        className="px-gutter-sm py-1.5 rounded bg-error border border-error text-on-error font-label text-label-md flex items-center gap-1 transition-colors duration-state-change cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Confirm
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
