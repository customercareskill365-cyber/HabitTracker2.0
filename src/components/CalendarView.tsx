import React, { useState } from 'react';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Habit, HabitLogs } from '../types/habit';
import {
  formatFullDate,
  formatMonthYear,
  getMonthGrid,
  getShortWeekdayNames,
  getTodayKey,
  isFutureDate,
} from '../utils/dates';
import { HABIT_COLORS, isHabitCompleted } from '../utils/habits';
import { HabitIcon } from './HabitIcon';

interface CalendarViewProps {
  habits: Habit[];
  logs: HabitLogs;
  weekStartsOn: 0 | 1;
  onToggleHabit: (habitId: string, dateKey: string) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  habits,
  logs,
  weekStartsOn,
  onToggleHabit,
}) => {
  const todayKey = getTodayKey();
  const [todayYear, todayMonth] = todayKey.split('-').map(Number);
  const [viewYear, setViewYear] = useState(() => new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState(() => new Date().getMonth());
  const [selectedHabitId, setSelectedHabitId] = useState<string>('all');
  const [inspectedDateKey, setInspectedDateKey] = useState<string>(todayKey);

  const cells = getMonthGrid(viewYear, viewMonth, weekStartsOn);
  const weekdayNames = getShortWeekdayNames(weekStartsOn);

  const goToPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goToNextMonth = () => {
    if (viewYear === todayYear && viewMonth === todayMonth - 1) return;
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const isCurrentMonth = viewYear === todayYear && viewMonth === todayMonth - 1;
  const activeHabit = habits.find((h) => h.id === selectedHabitId) ?? null;

  return (
    <div className="space-y-4">
      {/* Habit Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        <button
          type="button"
          onClick={() => setSelectedHabitId('all')}
          className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            selectedHabitId === 'all'
              ? 'bg-slate-900 text-white dark:bg-emerald-500 dark:text-slate-950 shadow-xs'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          All Habits
        </button>
        {habits.map((h) => {
          const active = selectedHabitId === h.id;
          const theme = HABIT_COLORS[h.color] ?? HABIT_COLORS.emerald;
          return (
            <button
              key={h.id}
              type="button"
              onClick={() => setSelectedHabitId(h.id)}
              className={`shrink-0 px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                active
                  ? `${theme.solid} shadow-xs`
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <HabitIcon icon={h.icon} className="w-3.5 h-3.5" />
              <span className="max-w-[120px] truncate">{h.name}</span>
            </button>
          );
        })}
      </div>

      {/* Monthly Calendar Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={goToPrevMonth}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {formatMonthYear(viewYear, viewMonth)}
          </h2>
          <button
            type="button"
            onClick={goToNextMonth}
            disabled={isCurrentMonth}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
            aria-label="Next month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Weekday headers */}
        <div className="grid grid-cols-7 gap-1.5 mb-2">
          {weekdayNames.map((wd) => (
            <div key={wd} className="text-center text-[11px] font-semibold uppercase text-slate-400 dark:text-slate-500">
              {wd}
            </div>
          ))}
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7 gap-1.5">
          {cells.map((cell) => {
            const future = isFutureDate(cell.dateKey, todayKey);
            const isToday = cell.dateKey === todayKey;
            const isInspected = cell.dateKey === inspectedDateKey;

            let cellStyle = 'bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300';
            if (activeHabit) {
              const done = isHabitCompleted(logs, cell.dateKey, activeHabit.id);
              const theme = HABIT_COLORS[activeHabit.color] ?? HABIT_COLORS.emerald;
              if (done) {
                cellStyle = `${theme.solid} shadow-xs`;
              }
            } else if (habits.length > 0) {
              const doneCount = habits.filter((h) => isHabitCompleted(logs, cell.dateKey, h.id)).length;
              if (doneCount === habits.length) {
                cellStyle = 'bg-emerald-500 text-white shadow-xs';
              } else if (doneCount > 0) {
                cellStyle = 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-200';
              }
            }

            return (
              <button
                key={cell.dateKey}
                type="button"
                disabled={future}
                onClick={() => {
                  if (activeHabit) {
                    onToggleHabit(activeHabit.id, cell.dateKey);
                  } else {
                    setInspectedDateKey(cell.dateKey);
                  }
                }}
                className={`aspect-square rounded-xl flex flex-col items-center justify-center text-xs font-mono-num font-semibold transition-all cursor-pointer ${cellStyle} ${
                  !cell.inCurrentMonth ? 'opacity-35' : ''
                } ${future ? 'opacity-25 pointer-events-none' : 'hover:scale-105 active:scale-95'} ${
                  isToday ? 'ring-2 ring-slate-900 dark:ring-white ring-offset-1 ring-offset-white dark:ring-offset-slate-900' : ''
                } ${
                  !activeHabit && isInspected && !isToday ? 'ring-2 ring-emerald-500/60' : ''
                }`}
              >
                {cell.dayNumber}
              </button>
            );
          })}
        </div>

        <p className="text-[11px] text-slate-400 dark:text-slate-500 text-center mt-3">
          {activeHabit
            ? `Tap any day to check or uncheck "${activeHabit.name}".`
            : 'Tap any day to view or edit your check-ins below.'}
        </p>
      </div>

      {/* Day Detail Panel when in "All Habits" mode */}
      {!activeHabit && habits.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
            {formatFullDate(inspectedDateKey)}
          </h3>
          <div className="space-y-2">
            {habits.map((h) => {
              const done = isHabitCompleted(logs, inspectedDateKey, h.id);
              const theme = HABIT_COLORS[h.color] ?? HABIT_COLORS.emerald;
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => onToggleHabit(h.id, inspectedDateKey)}
                  className={`w-full flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${
                    done
                      ? 'border-emerald-500/35 bg-emerald-50/40 dark:bg-emerald-950/20'
                      : 'border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${theme.bgSoft} ${theme.text}`}>
                      <HabitIcon icon={h.icon} className="w-4 h-4" />
                    </span>
                    <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {h.name}
                    </span>
                  </div>
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                      done
                        ? `${theme.solid}`
                        : 'bg-slate-100 dark:bg-slate-800 text-transparent border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <Check className="w-4 h-4 stroke-[2.75]" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
