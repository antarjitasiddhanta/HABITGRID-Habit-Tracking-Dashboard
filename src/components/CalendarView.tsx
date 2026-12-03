import React, { useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Lock } from 'lucide-react';
import { useHabits } from '../context/HabitContext';
import {
  WEEKDAY_SHORT,
  formatFullDate,
  formatMonthYear,
  getMonthDaysGrid,
} from '../utils/dateUtils';
import { evaluateDay, getWeeklyCompletionCount } from '../utils/habitEngine';
import { ProgressBar } from './ProgressBar';

export const CalendarView: React.FC = () => {
  const { data, todayStr, completionLookup, toggleCompletion } = useHabits();
  const initialDate = new Date();
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);

  const categoryMap = useMemo(
    () => new Map(data.categories.map((c) => [c.id, c])),
    [data.categories]
  );

  const weekdayHeaders = useMemo(() => {
    if (data.settings.weekStart === 'monday') {
      return [1, 2, 3, 4, 5, 6, 0].map((d) => WEEKDAY_SHORT[d]);
    }
    return WEEKDAY_SHORT;
  }, [data.settings.weekStart]);

  const gridCells = useMemo(
    () => getMonthDaysGrid(viewYear, viewMonth, data.settings.weekStart),
    [viewYear, viewMonth, data.settings.weekStart]
  );

  const cellEvaluations = useMemo(() => {
    const map = new Map<string, ReturnType<typeof evaluateDay>>();
    for (const cell of gridCells) {
      map.set(cell.date, evaluateDay(cell.date, data.habits, completionLookup, todayStr));
    }
    return map;
  }, [gridCells, data.habits, completionLookup, todayStr]);

  const selectedEval = useMemo(
    () => evaluateDay(selectedDate, data.habits, completionLookup, todayStr),
    [selectedDate, data.habits, completionLookup, todayStr]
  );

  const goToPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goToNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToToday = () => {
    const [y, m] = todayStr.split('-').map(Number);
    setViewYear(y);
    setViewMonth(m - 1);
    setSelectedDate(todayStr);
  };

  const allSelectedHabits = [
    ...selectedEval.scheduledDailyHabits,
    ...selectedEval.activeWeeklyHabits,
  ];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Monthly Calendar Grid */}
      <div className="xl:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              {formatMonthYear(viewYear, viewMonth)}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Select a date to review or update historical habit completions.
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={goToPrevMonth}
              aria-label="Previous month"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goToToday}
              className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              Today
            </button>
            <button
              type="button"
              onClick={goToNextMonth}
              aria-label="Next month"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 gap-1.5 mt-4 mb-2 text-center">
          {weekdayHeaders.map((dayName) => (
            <div
              key={dayName}
              className="text-xs font-medium text-slate-500 dark:text-slate-400 py-1"
            >
              {dayName}
            </div>
          ))}
        </div>

        {/* Day Cells */}
        <div className="grid grid-cols-7 gap-1.5">
          {gridCells.map((cell) => {
            const ev = cellEvaluations.get(cell.date);
            const isToday = cell.date === todayStr;
            const isSelected = cell.date === selectedDate;
            const hasActivity = ev && !ev.isFuture && ev.totalScheduled > 0;
            const allDone = hasActivity && ev.completedCount === ev.totalScheduled;

            return (
              <button
                key={cell.date}
                type="button"
                onClick={() => setSelectedDate(cell.date)}
                className={`relative min-h-[68px] sm:min-h-[82px] p-2 rounded-lg border text-left flex flex-col justify-between transition-colors ${
                  isSelected
                    ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40 dark:border-indigo-500'
                    : isToday
                      ? 'border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-900'
                      : 'border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                } ${
                  !cell.isCurrentMonth ? 'opacity-45' : ''
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span
                    className={`text-xs font-mono tabular-nums font-semibold ${
                      isToday
                        ? 'text-indigo-600 dark:text-indigo-400'
                        : 'text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {cell.dayNumber}
                  </span>

                  {hasActivity && (
                    <span
                      className={`text-[10px] font-mono tabular-nums font-medium ${
                        allDone
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {ev.completedCount}/{ev.totalScheduled}
                    </span>
                  )}
                </div>

                {hasActivity && (
                  <div className="w-full space-y-1">
                    <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          allDone
                            ? 'bg-emerald-600 dark:bg-emerald-500'
                            : ev.completedCount > 0
                              ? 'bg-emerald-400 dark:bg-emerald-600'
                              : 'bg-transparent'
                        }`}
                        style={{ width: `${ev.completionPercentage}%` }}
                      />
                    </div>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Date History Panel */}
      <div className="xl:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
        <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              {formatFullDate(selectedDate)}
            </h3>
            {selectedDate === todayStr && (
              <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                Today
              </span>
            )}
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {selectedEval.isFuture
              ? 'Scheduled preview · Locked until this date arrives'
              : selectedEval.hasScheduled
                ? `${selectedEval.completedCount} of ${selectedEval.totalScheduled} completed · ${selectedEval.completionPercentage}%`
                : 'No daily habits scheduled for this date'}
          </p>

          {!selectedEval.isFuture && selectedEval.hasScheduled && (
            <div className="mt-3">
              <ProgressBar
                percentage={selectedEval.completionPercentage}
                ariaLabel="Selected day completion"
              />
            </div>
          )}
        </div>

        {selectedEval.isFuture && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 px-3 py-2 text-xs text-slate-600 dark:text-slate-400">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>Future completions cannot be modified.</span>
          </div>
        )}

        {allSelectedHabits.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No habits active on this date.
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {allSelectedHabits.map((habit) => {
              const isDone = selectedEval.completedHabitIds.has(habit.id);
              const cat = categoryMap.get(habit.categoryId);
              const weekCount =
                habit.goalType === 'weekly'
                  ? getWeeklyCompletionCount(habit.id, selectedDate, completionLookup)
                  : 0;

              return (
                <li
                  key={habit.id}
                  className="py-3 flex items-center justify-between gap-3"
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
                              className="w-2 h-2 rounded-xs shrink-0"
                              style={{ backgroundColor: cat.color }}
                            />
                            <span>{cat.name}</span>
                            <span>·</span>
                          </>
                        )}
                        <span>
                          {habit.goalType === 'daily'
                            ? 'Daily'
                            : `Weekly ${weekCount}/${habit.weeklyTarget}`}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={selectedEval.isFuture}
                    onClick={() => toggleCompletion(habit.id, selectedDate)}
                    aria-label={
                      isDone
                        ? `Undo ${habit.name} on ${selectedDate}`
                        : `Complete ${habit.name} on ${selectedDate}`
                    }
                    className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                      selectedEval.isFuture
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
  );
};
