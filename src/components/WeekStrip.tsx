import type { Habit, HabitLogs } from '../types/habit';
import {
  getWeekDays,
  getWeekdayAbbrev1,
  getWeekdayAbbrev3,
  isFutureDate,
  parseDateKey,
} from '../utils/dates';
import { isHabitCompleted } from '../utils/habits';

export interface WeekStripProps {
  variant: 'mobile' | 'tablet' | 'desktop';
  selectedDateKey: string;
  todayKey: string;
  weekStartsOn: 0 | 1;
  habits: Habit[];
  logs: HabitLogs;
  onSelectDate: (dateKey: string) => void;
}

/**
 * Stitch Cyber Cobalt 7-day consistency strip matching Mobile, Tablet, and Desktop proportions.
 */
export function WeekStrip({
  variant,
  selectedDateKey,
  todayKey,
  weekStartsOn,
  habits,
  logs,
  onSelectDate,
}: WeekStripProps) {
  const weekDays = getWeekDays(selectedDateKey, weekStartsOn);
  const abbrev3 = getWeekdayAbbrev3(weekStartsOn);
  const abbrev1 = getWeekdayAbbrev1(weekStartsOn);

  const gridClass =
    variant === 'mobile'
      ? 'grid grid-cols-7 gap-gutter-xs pt-gutter-xs'
      : 'grid grid-cols-7 gap-gutter-sm';

  const tilePaddingClass =
    variant === 'desktop'
      ? 'py-gutter-sm flex flex-col items-center gap-gutter-xs'
      : variant === 'tablet'
        ? 'py-gutter-xs flex flex-col items-center gap-gutter-xs'
        : 'py-gutter-xs flex flex-col items-center gap-1';

  const dotSizeClass = variant === 'mobile' ? 'w-2 h-2' : 'w-2.5 h-2.5';

  return (
    <div data-testid="week-strip" className={gridClass}>
      {weekDays.map((dayKey, idx) => {
        const future = isFutureDate(dayKey, todayKey);
        const selected = dayKey === selectedDateKey;
        const isToday = dayKey === todayKey;
        const total = habits.length;
        const doneCount = habits.filter((h) => isHabitCompleted(logs, dayKey, h.id)).length;
        const allDone = total > 0 && doneCount === total;
        const partial = doneCount > 0 && !allDone;

        let dotClass: string;
        if (allDone) {
          dotClass = 'bg-secondary-container';
        } else if (partial) {
          dotClass = selected ? 'bg-primary' : 'bg-primary-container';
        } else {
          dotClass = `bg-surface-container-lowest border ${
            selected || isToday ? 'border-primary' : 'border-outline-variant'
          }`;
        }

        const tileClass = selected
          ? 'bg-surface-container-highest border border-secondary'
          : future
            ? 'bg-surface-container-high border border-neon-cobalt'
            : 'bg-surface-container-high border border-neon-cobalt hover:border-primary hover:bg-surface-bright';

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
            className={`rounded transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary disabled:cursor-default cursor-pointer ${tilePaddingClass} ${tileClass}`}
          >
            <span
              className={`font-label text-label-sm ${
                selected ? 'text-secondary' : 'text-on-surface-variant'
              }`}
            >
              {variant === 'mobile' ? abbrev1[idx] : abbrev3[idx]}
            </span>
            <span className={`${dotSizeClass} rounded-full ${dotClass}`} aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}
