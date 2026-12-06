import React from 'react';
import { ArchiveRestore, Award, CheckCircle2, Flame, Trash2, TrendingUp } from 'lucide-react';
import type { Habit, HabitLogs } from '../types/habit';
import { addDays, getTodayKey } from '../utils/dates';
import { calculateHabitStats, HABIT_COLORS, isHabitCompleted } from '../utils/habits';
import { HabitIcon } from './HabitIcon';

interface StatsViewProps {
  habits: Habit[];
  archivedHabits: Habit[];
  logs: HabitLogs;
  weekStartsOn: 0 | 1;
  onUnarchiveHabit: (habitId: string) => void;
  onDeleteHabit: (habitId: string) => void;
}

export const StatsView: React.FC<StatsViewProps> = ({
  habits,
  archivedHabits,
  logs,
  weekStartsOn,
  onUnarchiveHabit,
  onDeleteHabit,
}) => {
  const todayKey = getTodayKey();

  const habitStatsList = habits.map((h) => ({
    habit: h,
    stats: calculateHabitStats(h, logs, weekStartsOn, todayKey),
  }));

  const totalCheckIns = Object.values(logs).reduce(
    (sum, dayMap) => sum + Object.values(dayMap).filter(Boolean).length,
    0,
  );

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

  // Last 7 days keys for mini-dots
  const last7Days = Array.from({ length: 7 }, (_, i) => addDays(todayKey, i - 6));

  return (
    <div className="space-y-4">
      {/* Overview Metrics */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3.5 shadow-xs">
          <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 mb-1">
            <CheckCircle2 className="w-4 h-4" />
            <span className="text-[11px] font-semibold uppercase tracking-wider">Check-ins</span>
          </div>
          <p className="text-2xl font-mono-num font-bold text-slate-900 dark:text-white">
            {totalCheckIns}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3.5 shadow-xs">
          <div className="flex items-center gap-1.5 text-orange-500 mb-1">
            <Award className="w-4 h-4" />
            <span className="text-[11px] font-semibold uppercase tracking-wider">Best</span>
          </div>
          <p className="text-2xl font-mono-num font-bold text-slate-900 dark:text-white">
            {overallBestStreak}d
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3.5 shadow-xs">
          <div className="flex items-center gap-1.5 text-sky-500 mb-1">
            <TrendingUp className="w-4 h-4" />
            <span className="text-[11px] font-semibold uppercase tracking-wider">30d Avg</span>
          </div>
          <p className="text-2xl font-mono-num font-bold text-slate-900 dark:text-white">
            {avg30dRate}%
          </p>
        </div>
      </div>

      {/* Per-Habit Breakdown */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
          Habit Consistency
        </h2>

        {habitStatsList.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
            Create habits in the Today tab to see your streaks and stats here.
          </p>
        ) : (
          <div className="space-y-4">
            {habitStatsList.map(({ habit, stats }) => {
              const theme = HABIT_COLORS[habit.color] ?? HABIT_COLORS.emerald;
              return (
                <div
                  key={habit.id}
                  className="pb-4 border-b border-slate-100 dark:border-slate-800 last:border-b-0 last:pb-0"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${theme.bgSoft} ${theme.text}`}>
                        <HabitIcon icon={habit.icon} className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {habit.name}
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-num">
                          {stats.totalCompletions} total · Best {stats.bestStreak}d
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {stats.currentStreak > 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-orange-500/12 text-orange-600 dark:text-orange-400 text-xs font-mono-num font-bold">
                          <Flame className="w-3.5 h-3.5 fill-current" />
                          {stats.currentStreak}d
                        </span>
                      )}
                      <span className="text-xs font-mono-num font-bold text-slate-700 dark:text-slate-200 w-10 text-right">
                        {stats.completionRate30d}%
                      </span>
                    </div>
                  </div>

                  {/* Last 7 days mini indicators + 30d bar */}
                  <div className="flex items-center gap-3 pl-10">
                    <div className="flex items-center gap-1">
                      {last7Days.map((dKey) => {
                        const done = isHabitCompleted(logs, dKey, habit.id);
                        return (
                          <span
                            key={dKey}
                            title={dKey}
                            className={`w-2.5 h-2.5 rounded-xs ${
                              done ? theme.dot : 'bg-slate-200 dark:bg-slate-800'
                            }`}
                          />
                        );
                      })}
                    </div>
                    <div className="flex-1 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${theme.dot} transition-all duration-300`}
                        style={{ width: `${stats.completionRate30d}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Archived Habits */}
      {archivedHabits.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
            Archived Habits ({archivedHabits.length})
          </h2>
          <div className="space-y-2">
            {archivedHabits.map((h) => (
              <div
                key={h.id}
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60"
              >
                <span className="text-sm font-medium text-slate-600 dark:text-slate-300 truncate">
                  {h.name}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onUnarchiveHabit(h.id)}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <ArchiveRestore className="w-3.5 h-3.5" />
                    Restore
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteHabit(h.id)}
                    aria-label={`Permanently delete ${h.name}`}
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/12 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
