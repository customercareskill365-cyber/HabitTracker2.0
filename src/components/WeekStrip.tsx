import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Habit, HabitLogs } from '../types/habit';
import {
  addDays,
  getWeekDays,
  getWeekdayAbbrev1,
  getWeekdayAbbrev3,
  isFutureDate,
  parseDateKey,
} from '../utils/dates';
import { isHabitCompleted } from '../utils/habits';

export interface WeekStripProps {
  selectedDateKey: string;
  todayKey: string;
  weekStartsOn: 0 | 1;
  habits: Habit[];
  logs: HabitLogs;
  onSelectDate: (dateKey: string) => void;
  /** Optional Desktop summary (e.g. weekly check-in ratio) shown in place of the date range. */
  summary?: ReactNode;
}

const RANGE_FORMAT: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };

/**
 * Cyber Cobalt 7-day consistency strip. Each tile is a real button: tap any past day or today
 * to view and edit that day's check-ins. Dots: cyan = every habit done, sky = partial, hollow = none.
 */
export function WeekStrip({
  selectedDateKey,
  todayKey,
  weekStartsOn,
  habits,
  logs,
  onSelectDate,
  summary,
}: WeekStripProps) {
  const weekDays = getWeekDays(selectedDateKey, weekStartsOn);
  const abbrev3 = getWeekdayAbbrev3(weekStartsOn);
  const abbrev1 = getWeekdayAbbrev1(weekStartsOn);
  const isCurrentWeek = weekDays.includes(todayKey);

  const goPrevWeek = () => onSelectDate(addDays(selectedDateKey, -7));
  const goNextWeek = () => {
    const candidate = addDays(selectedDateKey, 7);
    onSelectDate(candidate > todayKey ? todayKey : candidate);
  };

  const rangeLabel = `${parseDateKey(weekDays[0]).toLocaleDateString(undefined, RANGE_FORMAT)} – ${parseDateKey(
    weekDays[6],
  ).toLocaleDateString(undefined, RANGE_FORMAT)}`;

  const navBtn =
    'w-8 h-8 shrink-0 rounded-control bg-surface-container-high border border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer';

  return (
    <div data-testid="week-strip" className="flex flex-col gap-gutter-sm">
      <div className="flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm min-w-0">
          <span className="font-label text-label-md text-on-surface-variant truncate">
            This Week&apos;s Consistency
          </span>
          {selectedDateKey !== todayKey && (
            <button
              type="button"
              data-testid="week-today-btn"
              onClick={() => onSelectDate(todayKey)}
              className="shrink-0 px-gutter-sm py-0.5 rounded-full bg-surface-container-high border border-primary-container text-primary font-label text-label-sm hover:bg-primary-container hover:text-on-primary-container transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer"
            >
              Today
            </button>
          )}
        </div>
        <div className="flex items-center gap-gutter-xs shrink-0">
          {summary && <span className="hidden lg:inline mr-gutter-xs">{summary}</span>}
          <span
            className={`hidden sm:inline font-mono text-mono-md text-outline mr-gutter-xs ${summary ? 'lg:hidden' : ''}`}
          >
            {rangeLabel}
          </span>
          <button
            type="button"
            data-testid="week-prev-btn"
            aria-label="Previous week"
            onClick={goPrevWeek}
            className={navBtn}
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            data-testid="week-next-btn"
            aria-label="Next week"
            onClick={goNextWeek}
            disabled={isCurrentWeek}
            className={navBtn}
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-gutter-xs md:gap-gutter-sm">
        {weekDays.map((dayKey, idx) => {
          const future = isFutureDate(dayKey, todayKey);
          const selected = dayKey === selectedDateKey;
          const isToday = dayKey === todayKey;
          const doneCount = habits.filter((h) => isHabitCompleted(logs, dayKey, h.id)).length;
          const total = habits.length;
          const allDone = total > 0 && doneCount === total;
          const partial = doneCount > 0 && !allDone;

          const dotClass = allDone
            ? 'bg-secondary-container'
            : partial
              ? 'bg-primary-container'
              : `bg-surface-container-lowest border ${isToday ? 'border-primary' : 'border-outline-variant'}`;

          const tileClass = selected
            ? 'bg-surface-container-highest border-secondary'
            : future
              ? 'bg-surface-container-low border-outline-variant opacity-40'
              : 'bg-surface-container-high border-neon-cobalt hover:border-primary hover:bg-surface-bright';

          const dateLabel = parseDateKey(dayKey).toLocaleDateString(undefined, {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
          });
          const status = total === 0 ? '' : `, ${doneCount} of ${total} done`;

          return (
            <button
              key={dayKey}
              type="button"
              data-testid={`week-day-${dayKey}`}
              aria-pressed={selected}
              aria-label={`${dateLabel}${isToday ? ' (today)' : ''}${status}`}
              disabled={future}
              onClick={() => onSelectDate(dayKey)}
              className={`rounded-control border py-gutter-xs md:py-gutter-sm flex flex-col items-center gap-1 transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary disabled:pointer-events-none cursor-pointer ${tileClass}`}
            >
              <span
                className={`font-label text-label-sm ${selected ? 'text-secondary' : 'text-on-surface-variant'}`}
              >
                <span className="md:hidden">{abbrev1[idx]}</span>
                <span className="hidden md:inline">{abbrev3[idx]}</span>
              </span>
              <span
                className={`font-mono text-mono-md ${selected ? 'text-on-surface' : isToday ? 'text-primary' : 'text-on-surface-variant'}`}
              >
                {parseDateKey(dayKey).getDate()}
              </span>
              <span className={`w-2 h-2 md:w-2.5 md:h-2.5 rounded-full ${dotClass}`} aria-hidden="true" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
