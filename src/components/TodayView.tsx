import React from 'react';
import { ArrowDown, ArrowUp, Check, Flame, Pencil, Plus, Sparkles } from 'lucide-react';
import type { Habit, HabitLogs } from '../types/habit';
import { formatHeaderDate, getTodayKey } from '../utils/dates';
import { calculateHabitStats, HABIT_COLORS, isHabitCompleted } from '../utils/habits';
import { HabitIcon } from './HabitIcon';
import { WeekStrip } from './WeekStrip';

interface TodayViewProps {
  habits: Habit[];
  logs: HabitLogs;
  selectedDateKey: string;
  weekStartsOn: 0 | 1;
  onSelectDate: (dateKey: string) => void;
  onToggleHabit: (habitId: string, dateKey: string) => void;
  onOpenNewHabit: () => void;
  onEditHabit: (habit: Habit) => void;
  onMoveHabit: (habitId: string, direction: 'up' | 'down') => void;
  onLoadStarters: () => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  habits,
  logs,
  selectedDateKey,
  weekStartsOn,
  onSelectDate,
  onToggleHabit,
  onOpenNewHabit,
  onEditHabit,
  onMoveHabit,
  onLoadStarters,
}) => {
  const todayKey = getTodayKey();
  const completedCount = habits.filter((h) => isHabitCompleted(logs, selectedDateKey, h.id)).length;
  const totalCount = habits.length;
  const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* Week Strip */}
      <WeekStrip
        selectedDateKey={selectedDateKey}
        onSelectDate={onSelectDate}
        habits={habits}
        logs={logs}
        weekStartsOn={weekStartsOn}
      />

      {/* Daily Progress Card */}
      {totalCount > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2.5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {formatHeaderDate(selectedDateKey, todayKey)} Progress
              </p>
              <p className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                {completedCount === totalCount
                  ? 'All targets hit!'
                  : completedCount === 0
                  ? 'Ready to start?'
                  : `${completedCount} of ${totalCount} completed`}
              </p>
            </div>
            <div className="text-right">
              <span className="text-2xl font-mono-num font-bold text-emerald-600 dark:text-emerald-400">
                {progressPct}%
              </span>
            </div>
          </div>
          <div className="h-2.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-300 ease-out"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}

      {/* Habits List or Empty State */}
      {totalCount === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-4">
            <Sparkles className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Create your first Target Habit
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5 max-w-xs mx-auto">
            Build daily momentum with GOGIGI. Add habits you want to check off every day.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onOpenNewHabit}
              className="w-full sm:w-auto px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-md shadow-emerald-500/20 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              New Target Habit
            </button>
            <button
              type="button"
              onClick={onLoadStarters}
              className="w-full sm:w-auto px-5 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-sm transition-colors cursor-pointer"
            >
              Load Starter Habits
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          {habits.map((habit, index) => {
            const done = isHabitCompleted(logs, selectedDateKey, habit.id);
            const theme = HABIT_COLORS[habit.color] ?? HABIT_COLORS.emerald;
            const stats = calculateHabitStats(habit, logs, weekStartsOn, todayKey);
            const target = habit.targetDaysPerWeek || 7;
            const weeklyHit = stats.weeklyCompletions >= target;

            return (
              <div
                key={habit.id}
                className={`group bg-white dark:bg-slate-900 rounded-2xl border transition-all duration-200 p-3.5 flex items-center gap-3.5 shadow-xs ${
                  done
                    ? 'border-emerald-500/35 dark:border-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-950/15'
                    : 'border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                {/* Check / Uncheck Button */}
                <button
                  type="button"
                  onClick={() => onToggleHabit(habit.id, selectedDateKey)}
                  aria-label={done ? `Uncheck ${habit.name}` : `Check ${habit.name}`}
                  className={`shrink-0 w-11 h-11 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                    done
                      ? `${theme.solid} animate-check-pop shadow-sm`
                      : 'bg-slate-100 dark:bg-slate-800 text-transparent hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <Check className={`w-5 h-5 stroke-[2.75] ${done ? 'opacity-100' : 'opacity-0'}`} />
                </button>

                {/* Habit Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center justify-center w-6 h-6 rounded-lg shrink-0 ${theme.bgSoft} ${theme.text}`}>
                      <HabitIcon icon={habit.icon} className="w-3.5 h-3.5" />
                    </span>
                    <h3
                      className={`font-semibold text-[15px] truncate transition-colors ${
                        done
                          ? 'text-slate-500 dark:text-slate-400 line-through decoration-slate-400/60'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {habit.name}
                    </h3>
                  </div>

                  {habit.description && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5 pl-8">
                      {habit.description}
                    </p>
                  )}

                  <div className="flex items-center gap-2.5 mt-1.5 pl-8">
                    {stats.currentStreak > 0 && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono-num font-semibold text-orange-600 dark:text-orange-400">
                        <Flame className="w-3 h-3 fill-current" />
                        {stats.currentStreak}d
                      </span>
                    )}
                    <span
                      className={`text-[11px] font-mono-num font-medium px-1.5 py-0.5 rounded-md ${
                        weeklyHit
                          ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {stats.weeklyCompletions}/{target} wk
                    </span>
                  </div>
                </div>

                {/* Actions: Reorder + Edit */}
                <div className="flex items-center gap-0.5 shrink-0">
                  {habits.length > 1 && (
                    <div className="flex flex-col sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => onMoveHabit(habit.id, 'up')}
                        aria-label={`Move ${habit.name} up`}
                        className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-20 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={index === habits.length - 1}
                        onClick={() => onMoveHabit(habit.id, 'down')}
                        aria-label={`Move ${habit.name} down`}
                        className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-20 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => onEditHabit(habit)}
                    aria-label={`Edit ${habit.name}`}
                    className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
