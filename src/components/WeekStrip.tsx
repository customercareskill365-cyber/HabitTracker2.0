import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Habit, HabitLogs } from '../types/habit';
import { addDays, getTodayKey, getWeekDays, isFutureDate, parseDateKey } from '../utils/dates';
import { isHabitCompleted } from '../utils/habits';

interface WeekStripProps {
  selectedDateKey: string;
  onSelectDate: (dateKey: string) => void;
  habits: Habit[];
  logs: HabitLogs;
  weekStartsOn: 0 | 1;
}

export const WeekStrip: React.FC<WeekStripProps> = ({
  selectedDateKey,
  onSelectDate,
  habits,
  logs,
  weekStartsOn,
}) => {
  const todayKey = getTodayKey();
  const weekDays = getWeekDays(selectedDateKey, weekStartsOn);

  const handlePrevWeek = () => {
    onSelectDate(addDays(selectedDateKey, -7));
  };

  const handleNextWeek = () => {
    const candidate = addDays(selectedDateKey, 7);
    onSelectDate(candidate > todayKey ? todayKey : candidate);
  };

  const isCurrentWeek = weekDays.includes(todayKey);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3 shadow-xs">
      <div className="flex items-center justify-between mb-2 px-1">
        <button
          type="button"
          onClick={handlePrevWeek}
          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          aria-label="Previous week"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {parseDateKey(weekDays[0]).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
            {' – '}
            {parseDateKey(weekDays[6]).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
          </span>
          {selectedDateKey !== todayKey && (
            <button
              type="button"
              onClick={() => onSelectDate(todayKey)}
              className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 transition-colors cursor-pointer"
            >
              Today
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={handleNextWeek}
          disabled={isCurrentWeek}
          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
          aria-label="Next week"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {weekDays.map((dayKey) => {
          const dt = parseDateKey(dayKey);
          const weekdayLabel = dt.toLocaleDateString(undefined, { weekday: 'narrow' });
          const dayNum = dt.getDate();
          const isSelected = dayKey === selectedDateKey;
          const isToday = dayKey === todayKey;
          const future = isFutureDate(dayKey, todayKey);

          const completedCount = habits.filter((h) => isHabitCompleted(logs, dayKey, h.id)).length;
          const totalCount = habits.length;
          const allDone = totalCount > 0 && completedCount === totalCount;
          const someDone = completedCount > 0 && completedCount < totalCount;

          return (
            <button
              key={dayKey}
              type="button"
              disabled={future}
              onClick={() => onSelectDate(dayKey)}
              className={`flex flex-col items-center py-2 rounded-xl transition-all cursor-pointer ${
                future
                  ? 'opacity-35 pointer-events-none'
                  : isSelected
                  ? 'bg-slate-900 text-white dark:bg-emerald-500 dark:text-slate-950 shadow-sm'
                  : isToday
                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/15'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <span className="text-[10px] font-semibold uppercase opacity-75">{weekdayLabel}</span>
              <span className="text-sm font-mono-num font-bold mt-0.5">{dayNum}</span>
              <span
                className={`mt-1 w-1.5 h-1.5 rounded-full ${
                  allDone
                    ? isSelected
                      ? 'bg-emerald-400 dark:bg-slate-950'
                      : 'bg-emerald-500'
                    : someDone
                    ? isSelected
                      ? 'bg-amber-300 dark:bg-slate-950/60'
                      : 'bg-amber-400'
                    : 'bg-transparent'
                }`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
};
