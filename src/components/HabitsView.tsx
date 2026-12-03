import React, { useMemo, useState } from 'react';
import { Plus, Search, Tag, X } from 'lucide-react';
import { useHabits } from '../context/HabitContext';
import { Habit } from '../types/habit';
import {
  calculateHabitStreaks,
  getWeeklyCompletionCount,
  isHabitCompletedOnDate,
} from '../utils/habitEngine';
import { CategoryManager } from './CategoryManager';
import { HabitCard } from './HabitCard';

interface HabitsViewProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onOpenAddHabit: () => void;
  onEditHabit: (habit: Habit) => void;
  onRequestDeleteHabit: (habit: Habit) => void;
}

type HabitFilterTab = 'all' | 'daily' | 'weekly' | 'completed' | 'pending';

export const HabitsView: React.FC<HabitsViewProps> = ({
  searchQuery,
  onSearchChange,
  onOpenAddHabit,
  onEditHabit,
  onRequestDeleteHabit,
}) => {
  const { data, todayStr, completionLookup, toggleCompletion } = useHabits();
  const [filterTab, setFilterTab] = useState<HabitFilterTab>('all');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [showCategories, setShowCategories] = useState(false);

  const categoryMap = useMemo(
    () => new Map(data.categories.map((c) => [c.id, c])),
    [data.categories]
  );

  const activeHabits = useMemo(
    () => data.habits.filter((h) => !h.isArchived),
    [data.habits]
  );

  const filteredHabits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeHabits.filter((habit) => {
      if (q) {
        const matchesText =
          habit.name.toLowerCase().includes(q) ||
          habit.description.toLowerCase().includes(q);
        if (!matchesText) return false;
      }

      if (selectedCategoryId !== 'all' && habit.categoryId !== selectedCategoryId) {
        return false;
      }

      const doneToday = isHabitCompletedOnDate(habit.id, todayStr, completionLookup);

      switch (filterTab) {
        case 'daily':
          return habit.goalType === 'daily';
        case 'weekly':
          return habit.goalType === 'weekly';
        case 'completed':
          return doneToday;
        case 'pending':
          return !doneToday;
        case 'all':
        default:
          return true;
      }
    });
  }, [activeHabits, searchQuery, selectedCategoryId, filterTab, todayStr, completionLookup]);

  const filterTabs: { id: HabitFilterTab; label: string }[] = [
    { id: 'all', label: 'All Habits' },
    { id: 'daily', label: 'Daily' },
    { id: 'weekly', label: 'Weekly' },
    { id: 'completed', label: 'Completed Today' },
    { id: 'pending', label: 'Pending Today' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
            My Habits
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Create, filter, edit, and organize your daily and weekly routines.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowCategories((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap ${
              showCategories
                ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Tag className="w-4 h-4" />
            Manage Categories
          </button>
          <button
            type="button"
            onClick={onOpenAddHabit}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Habit
          </button>
        </div>
      </div>

      {showCategories && <CategoryManager />}

      {/* Filters Toolbar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Segmented Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            {filterTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  filterTab === tab.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            {/* Search Input */}
            <div className="relative flex-1 sm:w-56">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search by name..."
                aria-label="Filter habits by name"
                className="w-full pl-9 pr-8 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear filter search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Category Filter */}
            <select
              value={selectedCategoryId}
              onChange={(e) => setSelectedCategoryId(e.target.value)}
              aria-label="Filter by category"
              className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            >
              <option value="all">All Categories</option>
              {data.categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Habit List */}
        {filteredHabits.length === 0 ? (
          <div className="py-14 text-center border-t border-slate-100 dark:border-slate-800">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {activeHabits.length === 0
                ? 'No habits yet. Start building your routine!'
                : 'No habits match your current filters.'}
            </p>
            {activeHabits.length === 0 ? (
              <button
                type="button"
                onClick={onOpenAddHabit}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white"
              >
                <Plus className="w-4 h-4" />
                Create Habit
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setFilterTab('all');
                  setSelectedCategoryId('all');
                  onSearchChange('');
                }}
                className="mt-3 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Reset filters
              </button>
            )}
          </div>
        ) : (
          <div className="border-t border-slate-100 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
            {filteredHabits.map((habit) => {
              const isDone = isHabitCompletedOnDate(habit.id, todayStr, completionLookup);
              const weeklyCount =
                habit.goalType === 'weekly'
                  ? getWeeklyCompletionCount(habit.id, todayStr, completionLookup)
                  : 0;
              const streakInfo = calculateHabitStreaks(
                habit,
                data.completions,
                completionLookup,
                todayStr
              );

              return (
                <HabitCard
                  key={habit.id}
                  habit={habit}
                  category={categoryMap.get(habit.categoryId)}
                  isCompleted={isDone}
                  weeklyCount={weeklyCount}
                  streakInfo={streakInfo}
                  compact={data.settings.compactLayout}
                  onToggle={() => toggleCompletion(habit.id, todayStr)}
                  onEdit={() => onEditHabit(habit)}
                  onDelete={() => onRequestDeleteHabit(habit)}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
