import React, { useEffect, useMemo } from 'react';
import { Check, Lock, X } from 'lucide-react';
import { useHabits } from '../context/HabitContext';
import { formatFullDate } from '../utils/dateUtils';
import { evaluateDay, getWeeklyCompletionCount } from '../utils/habitEngine';
import { ProgressBar } from './ProgressBar';

interface DayDetailModalProps {
  dateStr: string | null;
  onClose: () => void;
}

export const DayDetailModal: React.FC<DayDetailModalProps> = ({ dateStr, onClose }) => {
  const { data, todayStr, completionLookup, toggleCompletion } = useHabits();

  useEffect(() => {
    if (!dateStr) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dateStr, onClose]);

  const evalDay = useMemo(() => {
    if (!dateStr) return null;
    return evaluateDay(dateStr, data.habits, completionLookup, todayStr);
  }, [dateStr, data.habits, completionLookup, todayStr]);

  if (!dateStr || !evalDay) return null;

  const categoryMap = new Map(data.categories.map((c) => [c.id, c]));
  const allHabitsForDay = [
    ...evalDay.scheduledDailyHabits,
    ...evalDay.activeWeeklyHabits,
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="day-detail-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h3
              id="day-detail-title"
              className="font-display text-base font-bold text-slate-900 dark:text-slate-100"
            >
              {formatFullDate(dateStr)}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {evalDay.isFuture
                ? 'Upcoming date · Editing locked'
                : evalDay.hasScheduled
                  ? `Completed ${evalDay.completedCount} of ${evalDay.totalScheduled} (${evalDay.completionPercentage}%)`
                  : 'No daily habits scheduled on this date'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close day history"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 max-h-[70vh] overflow-y-auto space-y-4">
          {!evalDay.isFuture && evalDay.hasScheduled && (
            <ProgressBar
              percentage={evalDay.completionPercentage}
              ariaLabel="Day completion percentage"
            />
          )}

          {evalDay.isFuture && (
            <div className="flex items-center gap-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 px-3.5 py-2.5 text-xs text-slate-600 dark:text-slate-400">
              <Lock className="w-4 h-4 shrink-0" />
              <span>Future dates cannot be marked complete in advance.</span>
            </div>
          )}

          {allHabitsForDay.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
              No active habits for this date.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
              {allHabitsForDay.map((habit) => {
                const isDone = evalDay.completedHabitIds.has(habit.id);
                const cat = categoryMap.get(habit.categoryId);
                const weekCount =
                  habit.goalType === 'weekly'
                    ? getWeeklyCompletionCount(habit.id, dateStr, completionLookup)
                    : 0;

                return (
                  <li
                    key={habit.id}
                    className="flex items-center justify-between gap-3 px-4 py-3 bg-white dark:bg-slate-900"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-base shrink-0">{habit.icon}</span>
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-medium truncate ${
                            isDone
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {habit.name}
                        </p>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                          {cat && (
                            <>
                              <span
                                className="w-2 h-2 rounded-xs"
                                style={{ backgroundColor: cat.color }}
                              />
                              <span>{cat.name}</span>
                              <span>·</span>
                            </>
                          )}
                          <span>
                            {habit.goalType === 'daily'
                              ? 'Daily'
                              : `Weekly (${weekCount}/${habit.weeklyTarget} this week)`}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={evalDay.isFuture}
                      onClick={() => toggleCompletion(habit.id, dateStr)}
                      aria-label={
                        isDone
                          ? `Undo ${habit.name} for ${dateStr}`
                          : `Complete ${habit.name} for ${dateStr}`
                      }
                      className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                        evalDay.isFuture
                          ? 'opacity-40 cursor-not-allowed border-slate-200 dark:border-slate-700'
                          : isDone
                            ? 'bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700'
                            : 'border-slate-300 dark:border-slate-700 text-transparent hover:border-emerald-500 hover:text-emerald-500/40'
                      }`}
                    >
                      <Check className="w-4 h-4 stroke-[2.5]" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
