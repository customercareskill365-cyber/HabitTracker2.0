import { useEffect, useRef, useState } from 'react';
import { Archive, Trash2 } from 'lucide-react';
import type { Habit, HabitColorId, HabitIconId, HabitTimeOfDay } from '../types/habit';
import {
  getHabitIconLabel,
  HABIT_ICON_META,
  inferHabitIconFromName,
  TIME_OF_DAY_OPTIONS,
} from '../utils/habits';
import { HabitIllustration3D } from './HabitIllustration3D';
import { CloseIcon } from './StitchIcons';

export interface HabitModalProps {
  isOpen: boolean;
  editingHabit: Habit | null;
  defaultTimeOfDay?: HabitTimeOfDay;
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
  defaultTimeOfDay = 'morning',
  onClose,
  onSave,
  onArchive,
  onDelete,
}: HabitModalProps) {
  const [name, setName] = useState(editingHabit?.name ?? '');
  const [description, setDescription] = useState(editingHabit?.description ?? '');
  const [icon, setIcon] = useState<HabitIconId>(
    () => editingHabit?.icon ?? inferHabitIconFromName(editingHabit?.name ?? '') ?? 'meditation',
  );
  const [manualIcon, setManualIcon] = useState<boolean>(() => Boolean(editingHabit));
  const [timeOfDay, setTimeOfDay] = useState<HabitTimeOfDay>(
    editingHabit?.timeOfDay ?? defaultTimeOfDay,
  );
  const [targetDaysPerWeek, setTargetDaysPerWeek] = useState<number>(
    editingHabit?.targetDaysPerWeek || 7,
  );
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

  const handleNameChange = (nextName: string) => {
    setName(nextName);
    if (!manualIcon) {
      const matched = inferHabitIconFromName(nextName);
      if (matched !== null) {
        setIcon(matched);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onSave({
      name: trimmed,
      description: description.trim() || undefined,
      icon,
      color: editingHabit?.color ?? 'sky',
      targetDaysPerWeek,
      timeOfDay,
    });
    onClose();
  };

  const inputBase =
    'w-full rounded bg-surface-container-lowest border border-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-on-surface placeholder:text-outline focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none transition-colors duration-state-change ease-state-change';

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
        className="w-full max-w-md rounded-md bg-surface-container border border-primary-container p-gutter-lg flex flex-col gap-gutter-md max-h-[92vh] overflow-y-auto animate-fade-slide-up"
      >
        <div className="flex items-center justify-between">
          <h2 id="habit-modal-title" className="font-headline text-headline-md text-on-surface">
            {editingHabit ? 'Edit Habit' : 'New Daily Habit'}
          </h2>
          <button
            type="button"
            data-testid="habit-modal-close"
            aria-label="Close dialog"
            onClick={onClose}
            className="w-8 h-8 rounded bg-surface-container-high text-on-surface-variant hover:text-primary flex items-center justify-center transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer"
          >
            <CloseIcon className="w-[18px] h-[18px]" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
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
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g., Morning Meditation"
              className={inputBase}
            />
          </div>

          {/* Live 3D Card Preview */}
          <div
            data-testid="habit-modal-card-preview"
            className="rounded-md bg-surface-container-low border border-outline-variant p-gutter-sm flex items-center justify-between gap-gutter-sm"
          >
            <div className="flex items-center gap-gutter-sm min-w-0">
              <div className="w-14 h-14 shrink-0 rounded-md bg-surface-container-lowest border border-primary-container p-1 flex items-center justify-center">
                <HabitIllustration3D icon={icon} className="w-full h-full" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-label text-label-sm uppercase text-primary">
                  3D Card Preview
                </span>
                <span className="font-title text-title-md text-on-surface truncate">
                  {name.trim() || 'Morning Meditation'}
                </span>
                <span className="font-label text-label-sm text-outline">
                  {getHabitIconLabel(icon)}
                </span>
              </div>
            </div>
            <span className="shrink-0 font-label text-label-sm px-gutter-sm py-1 rounded border bg-surface-container-high text-primary border-outline-variant">
              Check in
            </span>
          </div>

          {/* 3D Depiction Picker Grid (25 Illustrations) */}
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-on-surface">3D Illustration</span>
              <span className="font-label text-label-sm text-primary">
                {getHabitIconLabel(icon)}
              </span>
            </div>
            <div
              role="group"
              aria-label="Choose 3D habit depiction"
              className="grid grid-cols-5 gap-1.5 max-h-44 overflow-y-auto p-1.5 rounded bg-surface-container-lowest border border-outline-variant"
            >
              {HABIT_ICON_META.map((meta) => {
                const selected = icon === meta.id;
                return (
                  <button
                    key={meta.id}
                    type="button"
                    data-testid={`habit-icon-${meta.id}`}
                    aria-pressed={selected}
                    aria-label={meta.label}
                    title={meta.label}
                    onClick={() => {
                      setIcon(meta.id);
                      setManualIcon(true);
                    }}
                    className={`rounded p-1 border flex flex-col items-center gap-0.5 transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer ${
                      selected
                        ? 'bg-surface-container-high border-primary'
                        : 'bg-surface-container border-outline-variant hover:border-primary'
                    }`}
                  >
                    <HabitIllustration3D icon={meta.id} completed={selected} className="w-9 h-9" />
                    <span className="font-label text-[10px] leading-tight text-on-surface-variant truncate w-full text-center">
                      {meta.label.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Note / Cue */}
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="habit-desc-input" className="font-label text-label-md text-on-surface">
              Note <span className="text-outline">(Optional)</span>
            </label>
            <input
              id="habit-desc-input"
              data-testid="habit-desc-input"
              type="text"
              maxLength={120}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Right after morning coffee"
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
                    className={`py-gutter-xs rounded border font-mono text-mono-md transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer ${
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

          {/* Actions */}
          <div className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
            <button
              type="button"
              data-testid="habit-modal-cancel"
              onClick={onClose}
              className="px-gutter-md py-gutter-sm rounded bg-surface-container-high text-on-surface-variant border border-outline-variant hover:text-on-surface font-label text-label-lg transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              data-testid="habit-modal-submit"
              className="px-gutter-lg py-gutter-sm rounded bg-primary-container text-on-primary-container border border-primary hover:bg-primary hover:text-on-primary font-label text-label-lg transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer"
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
                  className="flex-1 py-gutter-sm px-gutter-md rounded bg-surface-container-high border border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary font-label text-label-md flex items-center justify-center gap-gutter-xs transition-colors duration-state-change cursor-pointer"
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
                  className="flex-1 py-gutter-sm px-gutter-md rounded bg-error-container border border-error text-on-error-container font-label text-label-md flex items-center justify-center gap-gutter-xs transition-colors duration-state-change cursor-pointer"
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
                  className="flex-1 py-gutter-sm px-gutter-md rounded bg-error border border-error text-on-error font-label text-label-md flex items-center justify-center gap-gutter-xs transition-colors duration-state-change cursor-pointer"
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
