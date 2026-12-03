import React, { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useHabits } from '../context/HabitContext';
import { GoalType, Habit } from '../types/habit';
import { WEEKDAY_SHORT } from '../utils/dateUtils';

interface HabitFormModalProps {
  isOpen: boolean;
  editingHabit: Habit | null;
  onClose: () => void;
}

const EMOJI_OPTIONS = [
  '💧', '🎯', '🏋️', '📚', '🧘', '🏃', '🥗', '💤',
  '✍️', '💻', '🧠', '🎸', '🧹', '☀️', '🌿', '⚡',
];

const CATEGORY_COLORS = [
  '#16A34A', '#2563EB', '#4F46E5', '#9333EA',
  '#EA580C', '#0D9488', '#D97706', '#DC2626',
];

export const HabitFormModal: React.FC<HabitFormModalProps> = ({
  isOpen,
  editingHabit,
  onClose,
}) => {
  const { data, todayStr, addHabit, updateHabit, addCategory } = useHabits();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [icon, setIcon] = useState('💧');
  const [goalType, setGoalType] = useState<GoalType>('daily');
  const [weeklyTarget, setWeeklyTarget] = useState<number>(3);
  const [preferredDays, setPreferredDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [startDate, setStartDate] = useState(todayStr);
  const [error, setError] = useState('');

  // Inline custom category creator
  const [showNewCat, setShowNewCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState(CATEGORY_COLORS[0]);

  useEffect(() => {
    if (!isOpen) return;
    if (editingHabit) {
      setName(editingHabit.name);
      setDescription(editingHabit.description);
      setCategoryId(editingHabit.categoryId);
      setIcon(editingHabit.icon);
      setGoalType(editingHabit.goalType);
      setWeeklyTarget(editingHabit.weeklyTarget);
      setPreferredDays(editingHabit.preferredDays);
      setStartDate(editingHabit.startDate);
    } else {
      setName('');
      setDescription('');
      setCategoryId(data.categories[0]?.id || '');
      setIcon('💧');
      setGoalType('daily');
      setWeeklyTarget(4);
      setPreferredDays([0, 1, 2, 3, 4, 5, 6]);
      setStartDate(todayStr);
    }
    setError('');
    setShowNewCat(false);
    setNewCatName('');
  }, [isOpen, editingHabit, data.categories, todayStr]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const toggleDay = (dow: number) => {
    setPreferredDays((prev) =>
      prev.includes(dow) ? prev.filter((d) => d !== dow) : [...prev, dow].sort((a, b) => a - b)
    );
  };

  const handleCreateQuickCategory = () => {
    if (!newCatName.trim()) return;
    const created = addCategory(newCatName.trim(), newCatColor);
    setCategoryId(created.id);
    setNewCatName('');
    setShowNewCat(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Please enter a habit name.');
      return;
    }

    if (goalType === 'weekly') {
      if (!Number.isInteger(weeklyTarget) || weeklyTarget < 1 || weeklyTarget > 7) {
        setError('Weekly target must be a whole number between 1 and 7.');
        return;
      }
    }

    if (goalType === 'daily' && preferredDays.length === 0) {
      setError('Please select at least one scheduled day for a daily habit.');
      return;
    }

    if (!startDate) {
      setError('Please select a valid start date.');
      return;
    }

    const payload = {
      name: trimmedName,
      description,
      categoryId: categoryId || data.categories[0]?.id || 'cat-health',
      icon: icon.trim() || '✓',
      goalType,
      weeklyTarget: goalType === 'weekly' ? weeklyTarget : preferredDays.length,
      preferredDays: goalType === 'daily' ? preferredDays : preferredDays,
      startDate,
    };

    if (editingHabit) {
      updateHabit(editingHabit.id, payload);
    } else {
      addHabit(payload);
    }

    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px] overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="habit-modal-title"
    >
      <div className="w-full max-w-xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2
            id="habit-modal-title"
            className="font-display text-lg font-bold text-slate-900 dark:text-slate-100"
          >
            {editingHabit ? 'Edit Habit' : 'Create New Habit'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 px-4 py-2.5 text-sm text-red-700 dark:text-red-300"
            >
              {error}
            </div>
          )}

          {/* Habit Name */}
          <div>
            <label
              htmlFor="habit-name"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Habit Name <span className="text-red-500">*</span>
            </label>
            <input
              id="habit-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Morning Run, Read 20 Pages, Meditate"
              maxLength={80}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
              autoFocus
            />
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="habit-description"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Description <span className="text-xs font-normal text-slate-400">(optional)</span>
            </label>
            <textarea
              id="habit-description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add cue, target duration, or quick context..."
              maxLength={200}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 resize-none"
            />
          </div>

          {/* Icon / Emoji Picker */}
          <div>
            <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Icon
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {EMOJI_OPTIONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setIcon(emoji)}
                  className={`w-9 h-9 rounded-lg border text-lg flex items-center justify-center transition-colors ${
                    icon === emoji
                      ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {emoji}
                </button>
              ))}
              <input
                type="text"
                value={icon}
                onChange={(e) => setIcon(e.target.value.slice(0, 4))}
                aria-label="Custom icon or emoji"
                className="w-12 h-9 text-center text-base rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                title="Or type any emoji"
              />
            </div>
          </div>

          {/* Category + Start Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="habit-category"
                  className="text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Category
                </label>
                <button
                  type="button"
                  onClick={() => setShowNewCat((prev) => !prev)}
                  className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-0.5"
                >
                  <Plus className="w-3 h-3" />
                  New Category
                </button>
              </div>
              <select
                id="habit-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              >
                {data.categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="habit-start-date"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Start Date
              </label>
              <input
                id="habit-start-date"
                type="date"
                value={startDate}
                max={todayStr}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>
          </div>

          {/* Inline New Category Panel */}
          {showNewCat && (
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 space-y-3">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Custom category name"
                  className="flex-1 px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={handleCreateQuickCategory}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors whitespace-nowrap"
                >
                  Save Category
                </button>
              </div>
              <div className="flex items-center gap-2">
                {CATEGORY_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setNewCatColor(c)}
                    aria-label={`Select color ${c}`}
                    className={`w-6 h-6 rounded-md transition-transform ${
                      newCatColor === c ? 'ring-2 ring-offset-2 ring-indigo-600 dark:ring-offset-slate-900 scale-110' : ''
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Goal Type */}
          <div>
            <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Goal Type
            </span>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setGoalType('daily')}
                className={`py-2 px-3 text-sm font-medium rounded-md transition-colors ${
                  goalType === 'daily'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Daily Schedule
              </button>
              <button
                type="button"
                onClick={() => setGoalType('weekly')}
                className={`py-2 px-3 text-sm font-medium rounded-md transition-colors ${
                  goalType === 'weekly'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Weekly Target
              </button>
            </div>
          </div>

          {/* Weekly Target */}
          {goalType === 'weekly' && (
            <div>
              <label
                htmlFor="weekly-target"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Times per Week (Monday–Sunday)
              </label>
              <div className="flex items-center gap-3">
                <input
                  id="weekly-target"
                  type="number"
                  min={1}
                  max={7}
                  value={weeklyTarget}
                  onChange={(e) => setWeeklyTarget(Number(e.target.value))}
                  className="w-24 px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5, 6, 7].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setWeeklyTarget(num)}
                      className={`w-8 h-8 rounded-md text-xs font-mono font-semibold transition-colors ${
                        weeklyTarget === num
                          ? 'bg-indigo-600 text-white'
                          : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                Complete on any {weeklyTarget} day{weeklyTarget > 1 ? 's' : ''} between Monday and Sunday.
              </p>
            </div>
          )}

          {/* Preferred Days */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                {goalType === 'daily' ? 'Scheduled Days' : 'Preferred Days (optional)'}
              </span>
              {goalType === 'daily' && (
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setPreferredDays([0, 1, 2, 3, 4, 5, 6])}
                    className="text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Every day
                  </button>
                  <span className="text-slate-300 dark:text-slate-600">/</span>
                  <button
                    type="button"
                    onClick={() => setPreferredDays([1, 2, 3, 4, 5])}
                    className="text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Weekdays
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {[1, 2, 3, 4, 5, 6, 0].map((dow) => {
                const selected = preferredDays.includes(dow);
                return (
                  <button
                    key={dow}
                    type="button"
                    onClick={() => toggleDay(dow)}
                    aria-pressed={selected}
                    className={`py-2 rounded-lg text-xs font-medium border transition-colors ${
                      selected
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {WEEKDAY_SHORT[dow]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
            >
              {editingHabit ? 'Save Changes' : 'Create Habit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
