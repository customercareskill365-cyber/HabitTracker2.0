import type { Habit, HabitLogs, HabitTimeOfDay } from '../types/habit';
import {
  calculateHabitStats,
  isHabitCompleted,
  TIME_OF_DAY_OPTIONS,
} from '../utils/habits';
import {
  AddIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  CheckIcon,
  EditIcon,
  ScheduleIcon,
} from './StitchIcons';

export interface RoutinesViewProps {
  habits: Habit[];
  logs: HabitLogs;
  todayKey: string;
  weekStartsOn: 0 | 1;
  onToggleHabit: (habitId: string, dateKey: string) => void;
  onEditHabit: (habit: Habit) => void;
  onReorderHabit: (habitId: string, direction: 'up' | 'down') => void;
  onAddInWindow: (timeOfDay: HabitTimeOfDay) => void;
}

export function RoutinesView({
  habits,
  logs,
  todayKey,
  weekStartsOn,
  onToggleHabit,
  onEditHabit,
  onReorderHabit,
  onAddInWindow,
}: RoutinesViewProps) {
  const manageBtn =
    'w-8 h-8 rounded bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer';

  if (habits.length === 0) {
    return (
      <div
        data-testid="routines-view"
        className="rounded-md bg-surface-container border border-dashed border-outline-variant p-gutter-lg flex flex-col items-center text-center gap-gutter-md"
      >
        <div className="w-10 h-10 rounded-md bg-surface-container-high border border-primary-container text-primary flex items-center justify-center">
          <ScheduleIcon className="w-5 h-5" />
        </div>
        <div className="flex flex-col gap-gutter-xs max-w-sm">
          <h2 className="font-headline text-headline-md text-on-surface">No routines configured</h2>
          <p className="font-body text-body-md text-on-surface-variant">
            Add daily habits and assign them to Morning, Afternoon, Evening, Night, or All Day.
          </p>
        </div>
        <button
          type="button"
          data-testid="routines-add-first"
          onClick={() => onAddInWindow('morning')}
          className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded bg-primary-container text-on-primary-container border border-primary hover:bg-primary hover:text-on-primary font-label text-label-lg transition-colors duration-state-change cursor-pointer"
        >
          <AddIcon className="w-4 h-4" />
          New Habit
        </button>
      </div>
    );
  }

  return (
    <div data-testid="routines-view" className="flex flex-col gap-gutter-md">
      {TIME_OF_DAY_OPTIONS.map((windowOpt) => {
        const groupHabits = habits.filter((h) => (h.timeOfDay ?? 'all-day') === windowOpt.id);
        const doneInGroup = groupHabits.filter((h) =>
          isHabitCompleted(logs, todayKey, h.id),
        ).length;

        return (
          <section
            key={windowOpt.id}
            data-testid={`routine-group-${windowOpt.id}`}
            aria-label={`${windowOpt.label} routine`}
            className="rounded-md bg-surface-container border border-outline-variant p-gutter-md md:p-gutter-lg flex flex-col gap-gutter-sm"
          >
            <header className="flex items-center justify-between gap-gutter-sm pb-gutter-xs border-b border-outline-variant">
              <div className="flex items-center gap-gutter-sm">
                <h2 className="font-label text-label-lg uppercase text-on-surface tracking-wide">
                  {windowOpt.label}
                </h2>
                <span className="font-mono text-mono-md text-secondary tabular-nums">
                  {doneInGroup} / {groupHabits.length} DONE
                </span>
              </div>

              <button
                type="button"
                data-testid={`routine-add-${windowOpt.id}`}
                onClick={() => onAddInWindow(windowOpt.id)}
                className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded bg-surface-container-high border border-outline-variant hover:border-primary hover:text-primary font-label text-label-sm text-on-surface-variant transition-colors duration-state-change cursor-pointer"
              >
                <AddIcon className="w-3.5 h-3.5" />
                Add
              </button>
            </header>

            {groupHabits.length === 0 ? (
              <p className="font-body text-body-md text-outline py-gutter-xs">
                No habits scheduled for {windowOpt.label.toLowerCase()}.
              </p>
            ) : (
              <div className="flex flex-col gap-gutter-xs">
                {groupHabits.map((habit) => {
                  const done = isHabitCompleted(logs, todayKey, habit.id);
                  const stats = calculateHabitStats(habit, logs, weekStartsOn, todayKey);
                  const globalIdx = habits.findIndex((h) => h.id === habit.id);

                  return (
                    <div
                      key={habit.id}
                      data-testid={`routine-habit-${habit.id}`}
                      className={`rounded border p-gutter-sm flex items-center justify-between gap-gutter-sm transition-colors duration-state-change ${
                        done
                          ? 'bg-surface-container-high border-primary-container'
                          : 'bg-surface-container-low border-outline-variant hover:border-primary'
                      }`}
                    >
                      <button
                        type="button"
                        data-testid={`routine-toggle-${habit.id}`}
                        aria-pressed={done}
                        onClick={() => onToggleHabit(habit.id, todayKey)}
                        className="flex-1 min-w-0 flex items-center gap-gutter-sm text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary rounded cursor-pointer"
                      >
                        <span
                          className={`w-7 h-7 shrink-0 rounded border flex items-center justify-center transition-colors duration-state-change ${
                            done
                              ? 'bg-primary-container text-on-primary-container border-primary'
                              : 'bg-surface-container-lowest text-outline border-outline-variant'
                          }`}
                          aria-hidden="true"
                        >
                          {done ? (
                            <CheckIcon className="w-4 h-4" />
                          ) : (
                            <span className="w-3.5 h-3.5 rounded-full border-[1.75px] border-current" />
                          )}
                        </span>

                        <span className="flex flex-col min-w-0">
                          <span className="font-title text-title-md text-on-surface truncate">
                            {habit.name}
                          </span>
                          <span className="font-mono text-mono-md text-on-surface-variant tabular-nums">
                            {habit.targetDaysPerWeek}d/wk ·{' '}
                            <span className="text-secondary">{stats.currentStreak}d streak</span>
                          </span>
                        </span>
                      </button>

                      <div className="flex items-center gap-gutter-xs shrink-0">
                        <button
                          type="button"
                          data-testid={`routine-up-${habit.id}`}
                          aria-label={`Move ${habit.name} up`}
                          disabled={globalIdx <= 0}
                          onClick={() => onReorderHabit(habit.id, 'up')}
                          className={manageBtn}
                        >
                          <ArrowUpIcon className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          data-testid={`routine-down-${habit.id}`}
                          aria-label={`Move ${habit.name} down`}
                          disabled={globalIdx === habits.length - 1}
                          onClick={() => onReorderHabit(habit.id, 'down')}
                          className={manageBtn}
                        >
                          <ArrowDownIcon className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          data-testid={`routine-edit-${habit.id}`}
                          aria-label={`Edit ${habit.name}`}
                          onClick={() => onEditHabit(habit)}
                          className={manageBtn}
                        >
                          <EditIcon className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
