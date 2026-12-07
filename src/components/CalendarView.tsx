import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Habit, HabitLogs } from '../types/habit';
import {
  formatFullDate,
  formatMonthYear,
  getMonthGrid,
  getShortWeekdayNames,
  getTodayKey,
  isFutureDate,
} from '../utils/dates';
import { isHabitCompleted } from '../utils/habits';
import { HabitIllustration3D } from './HabitIllustration3D';
import { CheckIcon } from './StitchIcons';

export interface CalendarViewProps {
  habits: Habit[];
  logs: HabitLogs;
  todayKey?: string;
  weekStartsOn: 0 | 1;
  onToggleHabit: (habitId: string, dateKey: string) => void;
}

export function CalendarView({
  habits,
  logs,
  todayKey: todayKeyProp,
  weekStartsOn,
  onToggleHabit,
}: CalendarViewProps) {
  const todayKey = todayKeyProp ?? getTodayKey();
  const [todayYear, todayMonth] = todayKey.split('-').map(Number);

  const [viewYear, setViewYear] = useState(() => Number(todayKey.slice(0, 4)));
  const [viewMonth, setViewMonth] = useState(() => Number(todayKey.slice(5, 7)) - 1);
  const [selectedHabitId, setSelectedHabitId] = useState<string>('all');
  const [inspectedDateKey, setInspectedDateKey] = useState<string>(todayKey);

  const cells = getMonthGrid(viewYear, viewMonth, weekStartsOn);
  const weekdayNames = getShortWeekdayNames(weekStartsOn);
  const isCurrentMonth = viewYear === todayYear && viewMonth === todayMonth - 1;
  const activeHabit = habits.find((h) => h.id === selectedHabitId) ?? null;

  const goToPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goToNextMonth = () => {
    if (isCurrentMonth) return;
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const jumpToToday = () => {
    setViewYear(todayYear);
    setViewMonth(todayMonth - 1);
    setInspectedDateKey(todayKey);
  };

  const navBtn =
    'w-8 h-8 rounded bg-surface-container-high border border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary disabled:opacity-35 disabled:pointer-events-none flex items-center justify-center transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer';

  return (
    <div data-testid="calendar-view" className="flex flex-col gap-gutter-md">
      {/* Habit Filter Pills */}
      <div
        role="group"
        aria-label="Filter calendar by habit"
        className="flex items-center gap-gutter-xs md:gap-gutter-sm overflow-x-auto md:flex-wrap md:overflow-visible no-scrollbar py-0.5"
      >
        <button
          type="button"
          data-testid="calendar-filter-all"
          aria-pressed={selectedHabitId === 'all'}
          onClick={() => setSelectedHabitId('all')}
          className={`shrink-0 px-gutter-md py-gutter-xs rounded-full border font-label text-label-md transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer ${
            selectedHabitId === 'all'
              ? 'bg-primary-container text-on-primary-container border-primary'
              : 'bg-surface-container-high text-on-surface-variant border-outline-variant hover:border-primary hover:text-primary'
          }`}
        >
          All Habits
        </button>

        {habits.map((h) => {
          const active = selectedHabitId === h.id;
          return (
            <button
              key={h.id}
              type="button"
              data-testid={`calendar-filter-${h.id}`}
              aria-pressed={active}
              onClick={() => setSelectedHabitId(h.id)}
              className={`shrink-0 px-gutter-md py-gutter-xs rounded-full border font-label text-label-md transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer ${
                active
                  ? 'bg-primary-container text-on-primary-container border-primary'
                  : 'bg-surface-container-high text-on-surface-variant border-outline-variant hover:border-primary hover:text-primary'
              }`}
            >
              <span className="max-w-[140px] truncate">{h.name}</span>
            </button>
          );
        })}
      </div>

      {/* Desktop 7/5 split */}
      <div className="flex flex-col gap-gutter-md lg:grid lg:grid-cols-12 lg:gap-gutter-lg lg:items-start">
        {/* Monthly Grid Card */}
        <section
          aria-label="Monthly habit calendar"
          className="lg:col-span-7 rounded-md bg-surface-container border border-outline-variant p-gutter-md md:p-gutter-lg flex flex-col gap-gutter-md"
        >
          <div className="flex items-center justify-between gap-gutter-sm">
            <button
              type="button"
              data-testid="calendar-prev-month"
              aria-label="Previous month"
              onClick={goToPrevMonth}
              className={navBtn}
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>

            <div className="flex items-center gap-gutter-sm">
              <h2
                data-testid="calendar-month-label"
                className="font-headline text-headline-md text-on-surface"
              >
                {formatMonthYear(viewYear, viewMonth)}
              </h2>
              {(!isCurrentMonth || inspectedDateKey !== todayKey) && (
                <button
                  type="button"
                  data-testid="calendar-today-btn"
                  onClick={jumpToToday}
                  className="px-gutter-sm py-0.5 rounded-full bg-surface-container-high border border-primary-container text-primary font-label text-label-sm hover:bg-primary-container hover:text-on-primary-container transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer"
                >
                  Today
                </button>
              )}
            </div>

            <button
              type="button"
              data-testid="calendar-next-month"
              aria-label="Next month"
              disabled={isCurrentMonth}
              onClick={goToNextMonth}
              className={navBtn}
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-gutter-xs">
            {weekdayNames.map((wd) => (
              <div
                key={wd}
                className="text-center font-label text-label-sm uppercase text-outline py-1"
              >
                {wd}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-gutter-xs">
            {cells.map((cell) => {
              const future = isFutureDate(cell.dateKey, todayKey);
              const isToday = cell.dateKey === todayKey;
              const isInspected = cell.dateKey === inspectedDateKey;

              let cellStyle =
                'bg-surface-container-low border-outline-variant text-on-surface-variant';

              if (activeHabit) {
                const done = isHabitCompleted(logs, cell.dateKey, activeHabit.id);
                if (done) {
                  cellStyle = 'bg-primary-container border-primary text-on-primary-container';
                }
              } else if (habits.length > 0) {
                const doneCount = habits.filter((h) =>
                  isHabitCompleted(logs, cell.dateKey, h.id),
                ).length;
                if (doneCount === habits.length) {
                  cellStyle =
                    'bg-secondary-container border-secondary text-on-secondary-container';
                } else if (doneCount > 0) {
                  cellStyle = 'bg-surface-container-high border-neon-cobalt text-primary';
                }
              }

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  data-testid={`calendar-day-${cell.dateKey}`}
                  aria-label={`${formatFullDate(cell.dateKey)}${isToday ? ' (today)' : ''}`}
                  aria-pressed={
                    activeHabit ? isHabitCompleted(logs, cell.dateKey, activeHabit.id) : isInspected
                  }
                  disabled={future}
                  onClick={() => {
                    if (activeHabit) {
                      onToggleHabit(activeHabit.id, cell.dateKey);
                    } else {
                      setInspectedDateKey(cell.dateKey);
                    }
                  }}
                  className={`aspect-square rounded border flex items-center justify-center font-mono text-mono-md tabular-nums transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer ${cellStyle} ${
                    !cell.inCurrentMonth ? 'opacity-40' : ''
                  } ${future ? 'opacity-25 pointer-events-none' : 'hover:border-primary'} ${
                    isToday ? 'outline-2 outline-secondary -outline-offset-2' : ''
                  } ${
                    !activeHabit && isInspected && !isToday
                      ? 'outline-2 outline-primary -outline-offset-2'
                      : ''
                  }`}
                >
                  {cell.dayNumber}
                </button>
              );
            })}
          </div>

          <div
            data-testid="calendar-legend"
            className="flex flex-wrap items-center justify-center gap-x-gutter-md gap-y-gutter-xs pt-gutter-xs"
          >
            {activeHabit ? (
              <>
                <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-on-surface-variant">
                  <span
                    className="w-3 h-3 rounded-xs bg-primary-container border border-primary"
                    aria-hidden="true"
                  />
                  Done
                </span>
                <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-on-surface-variant">
                  <span
                    className="w-3 h-3 rounded-xs bg-surface-container-low border border-outline-variant"
                    aria-hidden="true"
                  />
                  Missed
                </span>
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-on-surface-variant">
                  <span
                    className="w-3 h-3 rounded-xs bg-secondary-container border border-secondary"
                    aria-hidden="true"
                  />
                  All done
                </span>
                <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-on-surface-variant">
                  <span
                    className="w-3 h-3 rounded-xs bg-surface-container-high border border-neon-cobalt"
                    aria-hidden="true"
                  />
                  Partial
                </span>
                <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-on-surface-variant">
                  <span
                    className="w-3 h-3 rounded-xs bg-surface-container-low border border-outline-variant"
                    aria-hidden="true"
                  />
                  None
                </span>
              </>
            )}
          </div>

          <p className="font-label text-label-sm text-outline text-center">
            {activeHabit
              ? `Tap any day to toggle "${activeHabit.name}".`
              : 'Tap any day to inspect and toggle past check-ins.'}
          </p>
        </section>

        {/* Day Inspector Panel */}
        <section
          data-testid="calendar-day-detail"
          aria-label="Selected day check-ins"
          className="lg:col-span-5 rounded-md bg-surface-container border border-outline-variant p-gutter-md md:p-gutter-lg flex flex-col gap-gutter-md"
        >
          <header className="flex items-center justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-sm">
            <h3 className="font-title text-title-md text-on-surface">
              {formatFullDate(inspectedDateKey)}
            </h3>
            {habits.length > 0 && !activeHabit && (
              <span className="font-mono text-mono-md text-primary tabular-nums shrink-0">
                {habits.filter((h) => isHabitCompleted(logs, inspectedDateKey, h.id)).length} /{' '}
                {habits.length}
              </span>
            )}
          </header>

          {habits.length === 0 ? (
            <p className="font-body text-body-md text-on-surface-variant py-gutter-md text-center">
              No active habits yet. Add a habit from Today to start logging history.
            </p>
          ) : activeHabit ? (
            <p className="font-body text-body-md text-on-surface-variant">
              Filtering by <span className="text-primary font-semibold">{activeHabit.name}</span>.
              Tap any past or current day on the calendar to check or uncheck it directly.
            </p>
          ) : (
            <div className="flex flex-col gap-gutter-sm">
              {habits.map((h) => {
                const done = isHabitCompleted(logs, inspectedDateKey, h.id);
                return (
                  <button
                    key={h.id}
                    type="button"
                    data-testid={`calendar-detail-toggle-${h.id}`}
                    aria-pressed={done}
                    onClick={() => onToggleHabit(h.id, inspectedDateKey)}
                    className={`w-full flex items-center justify-between gap-gutter-sm p-gutter-sm rounded border transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer ${
                      done
                        ? 'bg-surface-container-high border-primary-container'
                        : 'bg-surface-container-low border-outline-variant hover:border-primary'
                    }`}
                  >
                    <span className="flex items-center gap-gutter-sm min-w-0">
                      <span
                        className={`w-9 h-9 shrink-0 rounded bg-surface-container-lowest border p-0.5 flex items-center justify-center ${
                          done ? 'border-primary-container' : 'border-outline-variant'
                        }`}
                      >
                        <HabitIllustration3D icon={h.icon} completed={done} className="w-full h-full" />
                      </span>
                      <span className="font-title text-title-md text-on-surface truncate">
                        {h.name}
                      </span>
                    </span>
                    <span
                      className={`w-7 h-7 rounded border flex items-center justify-center shrink-0 transition-colors duration-state-change ${
                        done
                          ? 'bg-primary-container text-on-primary-container border-primary'
                          : 'bg-surface-container-lowest text-outline border-outline-variant'
                      }`}
                      aria-hidden="true"
                    >
                      {done && <CheckIcon className="w-4 h-4" />}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
