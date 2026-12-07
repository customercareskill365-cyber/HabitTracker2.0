import { useEffect, useRef, useState } from 'react';
import { Archive, Trash2, X } from 'lucide-react';
import type { Habit, HabitColorId, HabitIconId, HabitTimeOfDay } from '../types/habit';
import {
  HABIT_COLORS,
  HABIT_ICON_IDS,
  TIME_OF_DAY_OPTIONS,
} from '../utils/habits';
import { HabitIcon } from './HabitIcon';

export interface HabitModalProps {
  isOpen: boolean;
  editingHabit: Habit | null;
  onClose: () => void;
  onSave: (payload: {
    name: string;
    description?: string;
    icon: HabitIconId;
    color: HabitColorId;
    targetDaysPerWeek: number;
    timeOfDay?: HabitTimeOfDay;
  }) => void;
  onArchive?: (habitId: string) => void;
  onDelete?: (habitId: string) => void;
}

export function HabitModal({
  isOpen,
  editingHabit,
  onClose,
  onSave,
  onArchive,
  onDelete,
}: HabitModalProps) {
  const [name, setName] = useState(editingHabit?.name ?? '');
  const [description, setDescription] = useState(editingHabit?.description ?? '');
  const [timeOfDay, setTimeOfDay] = useState<HabitTimeOfDay>(
    editingHabit?.timeOfDay ?? 'all-day',
  );
  const [targetDaysPerWeek, setTargetDaysPerWeek] = useState<number>(
    editingHabit?.targetDaysPerWeek || 7,
  );
  const [color, setColor] = useState<HabitColorId>(editingHabit?.color ?? 'sky');
  const [icon, setIcon] = useState<HabitIconId>(editingHabit?.icon ?? 'target');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const nameInputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    nameInputRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onSave({
      name: trimmed,
      description: description.trim() || undefined,
      icon,
      color,
      targetDaysPerWeek,
      timeOfDay,
    });
    onClose();
  };

  const inputBase =
    'w-full rounded-control bg-surface-container-lowest border border-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-on-surface placeholder:text-outline focus:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary transition-colors duration-state-change ease-state-change';

  return (
    <div
      data-testid="habit-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="habit-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-surface-container-lowest/80 flex items-end md:items-center justify-center p-gutter-md md:p-gutter-lg"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-card bg-surface-container border border-primary-container max-h-[92vh] overflow-y-auto animate-fade-slide-up"
      >
        <div className="flex items-center justify-between px-gutter-lg pt-gutter-lg pb-gutter-md border-b border-outline-variant">
          <h2 id="habit-modal-title" className="font-headline text-headline-md text-on-surface">
            {editingHabit ? 'Edit Target Habit' : 'New Daily Habit'}
          </h2>
          <button
            type="button"
            data-testid="habit-modal-close"
            aria-label="Close dialog"
            onClick={onClose}
            className="w-8 h-8 rounded-control bg-surface-container-high border border-outline-variant text-on-surface-variant hover:text-primary hover:border-primary flex items-center justify-center transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-gutter-lg flex flex-col gap-gutter-md">
          {/* Habit Name */}
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="habit-name-input" className="font-label text-label-md text-on-surface">
              Habit Name
            </label>
            <input
              ref={nameInputRef}
              id="habit-name-input"
              data-testid="habit-name-input"
              type="text"
              required
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., 20m Vocabulary Review"
              className={inputBase}
            />
          </div>

          {/* Note / Description */}
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="habit-desc-input" className="font-label text-label-md text-on-surface">
              Note (Optional)
            </label>
            <input
              id="habit-desc-input"
              data-testid="habit-desc-input"
              type="text"
              maxLength={100}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Why this habit matters..."
              className={inputBase}
            />
          </div>

          {/* Time of Day */}
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="habit-time-select" className="font-label text-label-md text-on-surface">
              Time of Day
            </label>
            <select
              id="habit-time-select"
              data-testid="habit-time-select"
              value={timeOfDay}
              onChange={(e) => setTimeOfDay(e.target.value as HabitTimeOfDay)}
              className={inputBase}
            >
              {TIME_OF_DAY_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Weekly Target Frequency */}
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-on-surface">Weekly Target</span>
              <span className="font-mono text-mono-md text-primary tabular-nums">
                {targetDaysPerWeek === 7 ? '7 days/wk' : `${targetDaysPerWeek} days/wk`}
              </span>
            </div>
            <div className="grid grid-cols-7 gap-gutter-xs">
              {[1, 2, 3, 4, 5, 6, 7].map((num) => {
                const active = targetDaysPerWeek === num;
                return (
                  <button
                    key={num}
                    type="button"
                    data-testid={`habit-target-${num}`}
                    aria-pressed={active}
                    onClick={() => setTargetDaysPerWeek(num)}
                    className={`py-gutter-sm rounded-control border font-mono text-mono-md transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer ${
                      active
                        ? 'bg-primary-container text-on-primary-container border-primary'
                        : 'bg-surface-container-high text-on-surface-variant border-outline-variant hover:border-primary hover:text-primary'
                    }`}
                  >
                    {num}d
                  </button>
                );
              })}
            </div>
          </div>

          {/* Accent Color */}
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">Accent Color</span>
            <div className="flex flex-wrap gap-gutter-sm">
              {(Object.keys(HABIT_COLORS) as HabitColorId[]).map((cId) => {
                const theme = HABIT_COLORS[cId];
                const selected = color === cId;
                return (
                  <button
                    key={cId}
                    type="button"
                    data-testid={`habit-color-${cId}`}
                    aria-label={theme.label}
                    aria-pressed={selected}
                    onClick={() => setColor(cId)}
                    className={`w-8 h-8 rounded-full ${theme.dot} border flex items-center justify-center transition-transform duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer ${
                      selected
                        ? 'border-on-surface scale-110 outline-2 outline-secondary outline-offset-1'
                        : 'border-outline-variant opacity-80 hover:opacity-100'
                    }`}
                  >
                    {selected && <span className="w-2 h-2 rounded-full bg-surface-container-lowest" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Icon Picker */}
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface">Icon</span>
            <div className="grid grid-cols-8 gap-gutter-xs">
              {HABIT_ICON_IDS.map((iId) => {
                const selected = icon === iId;
                const activeColor = HABIT_COLORS[color];
                return (
                  <button
                    key={iId}
                    type="button"
                    data-testid={`habit-icon-${iId}`}
                    aria-label={iId}
                    aria-pressed={selected}
                    onClick={() => setIcon(iId)}
                    className={`aspect-square rounded-control border flex items-center justify-center transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer ${
                      selected
                        ? `${activeColor.bgSoft} ${activeColor.text} ${activeColor.border}`
                        : 'bg-surface-container-high text-on-surface-variant border-outline-variant hover:border-primary hover:text-primary'
                    }`}
                  >
                    <HabitIcon icon={iId} className="w-4 h-4" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Actions */}
          <div className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
            <button
              type="button"
              data-testid="habit-modal-cancel"
              onClick={onClose}
              className="px-gutter-md py-gutter-sm rounded-control bg-surface-container-high text-on-surface-variant border border-outline-variant hover:text-on-surface font-label text-label-lg transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              data-testid="habit-modal-submit"
              className="px-gutter-lg py-gutter-sm rounded-control bg-primary-container text-on-primary-container border border-primary hover:bg-primary hover:text-on-primary font-label text-label-lg transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer"
            >
              {editingHabit ? 'Save Changes' : 'Add Habit'}
            </button>
          </div>

          {/* Archive / Delete when editing */}
          {editingHabit && (
            <div className="flex items-center gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
              {onArchive && (
                <button
                  type="button"
                  data-testid="habit-archive-btn"
                  onClick={() => {
                    onArchive(editingHabit.id);
                    onClose();
                  }}
                  className="flex-1 py-gutter-sm px-gutter-md rounded-control bg-surface-container-high border border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary font-label text-label-md flex items-center justify-center gap-gutter-xs transition-colors duration-state-change cursor-pointer"
                >
                  <Archive className="w-4 h-4" aria-hidden="true" />
                  Archive
                </button>
              )}

              {onDelete && !confirmDelete && (
                <button
                  type="button"
                  data-testid="habit-delete-btn"
                  onClick={() => setConfirmDelete(true)}
                  className="flex-1 py-gutter-sm px-gutter-md rounded-control bg-error-container border border-error text-on-error-container font-label text-label-md flex items-center justify-center gap-gutter-xs transition-colors duration-state-change cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  Delete
                </button>
              )}

              {onDelete && confirmDelete && (
                <button
                  type="button"
                  data-testid="habit-delete-confirm-btn"
                  onClick={() => {
                    onDelete(editingHabit.id);
                    onClose();
                  }}
                  className="flex-1 py-gutter-sm px-gutter-md rounded-control bg-error border border-error text-on-error font-label text-label-md flex items-center justify-center gap-gutter-xs transition-colors duration-state-change cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  Confirm Delete
                </button>
              )}
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
