import React, { useState } from 'react';
import { Archive, Trash2, X } from 'lucide-react';
import type { Habit, HabitColorId, HabitIconId } from '../types/habit';
import { HABIT_COLORS, HABIT_ICON_IDS } from '../utils/habits';
import { HabitIcon } from './HabitIcon';

interface HabitModalProps {
  isOpen: boolean;
  editingHabit: Habit | null;
  onClose: () => void;
  onSave: (payload: {
    name: string;
    description: string;
    icon: HabitIconId;
    color: HabitColorId;
    targetDaysPerWeek: number;
  }) => void;
  onArchive?: (habitId: string) => void;
  onDelete?: (habitId: string) => void;
}

export const HabitModal: React.FC<HabitModalProps> = ({
  isOpen,
  editingHabit,
  onClose,
  onSave,
  onArchive,
  onDelete,
}) => {
  const [name, setName] = useState(editingHabit?.name ?? '');
  const [description, setDescription] = useState(editingHabit?.description ?? '');
  const [icon, setIcon] = useState<HabitIconId>(editingHabit?.icon ?? 'target');
  const [color, setColor] = useState<HabitColorId>(editingHabit?.color ?? 'emerald');
  const [targetDaysPerWeek, setTargetDaysPerWeek] = useState(editingHabit?.targetDaysPerWeek || 7);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onSave({
      name: trimmed,
      description: description.trim(),
      icon,
      color,
      targetDaysPerWeek,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="habit-modal-title"
    >
      <div
        className="w-full max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[92vh] overflow-y-auto animate-fade-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-slate-100 dark:border-slate-800">
          <h2 id="habit-modal-title" className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            {editingHabit ? 'Edit Target Habit' : 'New Target Habit'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Habit Name */}
          <div>
            <label htmlFor="habit-name-input" className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
              Habit Name *
            </label>
            <input
              id="habit-name-input"
              type="text"
              required
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Morning Run, Drink 2L Water, Read 20m"
              className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all"
              autoFocus
            />
          </div>

          {/* Optional Note */}
          <div>
            <label htmlFor="habit-desc-input" className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
              Motivation / Note (Optional)
            </label>
            <input
              id="habit-desc-input"
              type="text"
              maxLength={100}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Why this habit matters to you..."
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all"
            />
          </div>

          {/* Weekly Target */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Weekly Target
              </label>
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {targetDaysPerWeek === 7 ? 'Every day (7 days/wk)' : `${targetDaysPerWeek} days / week`}
              </span>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {[1, 2, 3, 4, 5, 6, 7].map((num) => {
                const active = targetDaysPerWeek === num;
                return (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setTargetDaysPerWeek(num)}
                    className={`py-2 rounded-xl text-sm font-mono-num font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/30'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {num}d
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color Picker */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              Accent Color
            </label>
            <div className="flex flex-wrap gap-2.5">
              {(Object.keys(HABIT_COLORS) as HabitColorId[]).map((cId) => {
                const theme = HABIT_COLORS[cId];
                const selected = color === cId;
                return (
                  <button
                    key={cId}
                    type="button"
                    onClick={() => setColor(cId)}
                    aria-label={theme.label}
                    className={`w-9 h-9 rounded-full ${theme.dot} transition-transform cursor-pointer flex items-center justify-center ${
                      selected ? 'ring-3 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 scale-110 ' + theme.ring : 'opacity-80 hover:opacity-100 hover:scale-105'
                    }`}
                  >
                    {selected && <span className="w-2.5 h-2.5 rounded-full bg-white shadow-xs" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Icon Picker */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              Icon
            </label>
            <div className="grid grid-cols-8 gap-2">
              {HABIT_ICON_IDS.map((iId) => {
                const selected = icon === iId;
                const activeColor = HABIT_COLORS[color];
                return (
                  <button
                    key={iId}
                    type="button"
                    onClick={() => setIcon(iId)}
                    aria-label={iId}
                    className={`aspect-square rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                      selected
                        ? `${activeColor.bgSoft} ${activeColor.text} ring-2 ${activeColor.ring}`
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    <HabitIcon icon={iId} className="w-4 h-4" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Submit */}
          <div className="pt-2 flex flex-col gap-2.5">
            <button
              type="submit"
              className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 active:scale-[0.99] text-white font-semibold shadow-md shadow-emerald-500/25 transition-all cursor-pointer"
            >
              {editingHabit ? 'Save Changes' : 'Create Target Habit'}
            </button>

            {editingHabit && (
              <div className="flex items-center gap-2 pt-1">
                {onArchive && (
                  <button
                    type="button"
                    onClick={() => {
                      onArchive(editingHabit.id);
                      onClose();
                    }}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-sm font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Archive className="w-4 h-4" />
                    Archive
                  </button>
                )}

                {onDelete && !confirmDelete && (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-600 dark:text-rose-400 text-sm font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                )}

                {onDelete && confirmDelete && (
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(editingHabit.id);
                      onClose();
                    }}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    Confirm Delete
                  </button>
                )}
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
