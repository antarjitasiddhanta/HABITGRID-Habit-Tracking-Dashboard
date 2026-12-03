import React from 'react';
import { Check, Flame, Pencil, Trash2 } from 'lucide-react';
import { Category, Habit, HabitStreakInfo } from '../types/habit';
import { WEEKDAY_SHORT } from '../utils/dateUtils';
import { ProgressBar } from './ProgressBar';

interface HabitCardProps {
  habit: Habit;
  category?: Category;
  isCompleted: boolean;
  weeklyCount?: number;
  streakInfo: HabitStreakInfo;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
  compact?: boolean;
  disableToggle?: boolean;
}

function formatDaysLabel(preferredDays: number[]): string {
  if (preferredDays.length === 7 || preferredDays.length === 0) return 'Every day';
  const sorted = [...preferredDays].sort((a, b) => a - b);
  if (
    sorted.length === 5 &&
    sorted.join(',') === '1,2,3,4,5'
  ) {
    return 'Weekdays';
  }
  if (sorted.length === 2 && sorted.join(',') === '0,6') {
    return 'Weekends';
  }
  return sorted.map((d) => WEEKDAY_SHORT[d]).join(', ');
}

export const HabitCard: React.FC<HabitCardProps> = ({
  habit,
  category,
  isCompleted,
  weeklyCount = 0,
  streakInfo,
  onToggle,
  onEdit,
  onDelete,
  compact = false,
  disableToggle = false,
}) => {
  const weeklyPct =
    habit.goalType === 'weekly'
      ? Math.min(100, Math.round((weeklyCount / habit.weeklyTarget) * 100))
      : 0;

  return (
    <div
      className={`group flex items-start sm:items-center justify-between gap-4 transition-colors ${
        compact ? 'py-3 px-4' : 'py-4 px-5'
      } hover:bg-slate-50/80 dark:hover:bg-slate-800/40`}
    >
      <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
        <button
          type="button"
          onClick={onToggle}
          disabled={disableToggle}
          aria-pressed={isCompleted}
          aria-label={
            isCompleted
              ? `Undo completion for ${habit.name}`
              : `Mark ${habit.name} as completed`
          }
          className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 transition-all duration-150 ${
            disableToggle
              ? 'opacity-50 cursor-not-allowed border-slate-200 dark:border-slate-700'
              : isCompleted
                ? 'bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700'
                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-transparent hover:border-emerald-500 hover:text-emerald-500/40'
          }`}
        >
          <Check className="w-5 h-5 stroke-[2.5]" />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-lg leading-none shrink-0" aria-hidden="true">
              {habit.icon}
            </span>
            <span
              className={`font-medium text-sm sm:text-[15px] truncate transition-colors ${
                isCompleted
                  ? 'line-through text-slate-400 dark:text-slate-500'
                  : 'text-slate-900 dark:text-slate-100'
              }`}
            >
              {habit.name}
            </span>
          </div>

          {!compact && habit.description && (
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
              {habit.description}
            </p>
          )}

          {/* Clean unboxed metadata with typographic separators */}
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            {category && (
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                <span
                  className="w-2 h-2 rounded-xs shrink-0"
                  style={{ backgroundColor: category.color }}
                  aria-hidden="true"
                />
                {category.name}
              </span>
            )}
            <span aria-hidden="true">·</span>
            <span>
              {habit.goalType === 'daily'
                ? `Daily (${formatDaysLabel(habit.preferredDays)})`
                : `Weekly (${weeklyCount}/${habit.weeklyTarget} this week)`}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums font-mono">
              <Flame
                className={`w-3.5 h-3.5 ${
                  streakInfo.currentStreak > 0
                    ? 'text-amber-500'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              />
              {streakInfo.currentStreak}
              {streakInfo.unit === 'weeks' ? 'w' : 'd'} streak
            </span>
            {isCompleted && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-emerald-600 dark:text-emerald-400">
                  Done
                </span>
              </>
            )}
          </div>

          {habit.goalType === 'weekly' && (
            <div className="mt-2 max-w-xs flex items-center gap-2.5">
              <ProgressBar
                percentage={weeklyPct}
                heightClass="h-1.5"
                colorClass={
                  weeklyCount >= habit.weeklyTarget
                    ? 'bg-emerald-600 dark:bg-emerald-500'
                    : 'bg-indigo-600 dark:bg-indigo-500'
                }
                ariaLabel={`${habit.name} weekly target progress`}
              />
              <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                {weeklyCount}/{habit.weeklyTarget}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Edit ${habit.name}`}
          className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <Pencil className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onDelete}
          aria-label={`Delete ${habit.name}`}
          className="p-2 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
