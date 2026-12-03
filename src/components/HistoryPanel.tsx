import React, { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { useHabits } from '../context/HabitContext';
import {
  formatDisplayDate,
  getMondayToSundayWeekDays,
  getMonthShortName,
} from '../utils/dateUtils';
import { evaluateDay } from '../utils/habitEngine';

type HistoryMode = 'records' | 'daily' | 'weekly' | 'monthly';

export const HistoryPanel: React.FC = () => {
  const { data, todayStr, completionLookup, toggleCompletion } = useHabits();
  const [mode, setMode] = useState<HistoryMode>('records');
  const [habitFilter, setHabitFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('');

  const habitMap = useMemo(
    () => new Map(data.habits.map((h) => [h.id, h])),
    [data.habits]
  );
  const categoryMap = useMemo(
    () => new Map(data.categories.map((c) => [c.id, c])),
    [data.categories]
  );

  const filteredRecords = useMemo(() => {
    return [...data.completions]
      .filter((rec) => {
        if (habitFilter !== 'all' && rec.habitId !== habitFilter) return false;
        if (dateFilter && rec.date !== dateFilter) return false;
        return habitMap.has(rec.habitId);
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.completedAt.localeCompare(a.completedAt));
  }, [data.completions, habitFilter, dateFilter, habitMap]);

  const dailySummaries = useMemo(() => {
    const uniqueDates = Array.from(
      new Set(
        data.completions
          .filter((c) => (habitFilter === 'all' ? true : c.habitId === habitFilter))
          .map((c) => c.date)
      )
    )
      .filter((d) => (!dateFilter ? true : d === dateFilter))
      .sort((a, b) => b.localeCompare(a))
      .slice(0, 60);

    return uniqueDates.map((date) => {
      const targetHabits =
        habitFilter === 'all'
          ? data.habits
          : data.habits.filter((h) => h.id === habitFilter);
      return evaluateDay(date, targetHabits, completionLookup, todayStr);
    });
  }, [data.completions, data.habits, habitFilter, dateFilter, completionLookup, todayStr]);

  const weeklySummaries = useMemo(() => {
    const weekBuckets = new Map<string, { weekStart: string; weekEnd: string; count: number; activeDays: Set<string> }>();
    for (const rec of filteredRecords) {
      const days = getMondayToSundayWeekDays(rec.date);
      const key = days[0];
      const existing = weekBuckets.get(key) ?? {
        weekStart: days[0],
        weekEnd: days[6],
        count: 0,
        activeDays: new Set<string>(),
      };
      existing.count += 1;
      existing.activeDays.add(rec.date);
      weekBuckets.set(key, existing);
    }
    return Array.from(weekBuckets.values()).sort((a, b) =>
      b.weekStart.localeCompare(a.weekStart)
    );
  }, [filteredRecords]);

  const monthlySummaries = useMemo(() => {
    const monthBuckets = new Map<
      string,
      { yearMonth: string; label: string; count: number; activeDays: Set<string> }
    >();
    for (const rec of filteredRecords) {
      const ym = rec.date.slice(0, 7);
      const y = Number(ym.slice(0, 4));
      const m = Number(ym.slice(5, 7)) - 1;
      const existing = monthBuckets.get(ym) ?? {
        yearMonth: ym,
        label: `${getMonthShortName(m)} ${y}`,
        count: 0,
        activeDays: new Set<string>(),
      };
      existing.count += 1;
      existing.activeDays.add(rec.date);
      monthBuckets.set(ym, existing);
    }
    return Array.from(monthBuckets.values()).sort((a, b) =>
      b.yearMonth.localeCompare(a.yearMonth)
    );
  }, [filteredRecords]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
          Habit History
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Inspect historical completion records, daily breakdowns, and weekly or monthly summaries.
        </p>
      </div>

      {/* Controls */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
          {(
            [
              { id: 'records', label: 'Completion Log' },
              { id: 'daily', label: 'Daily Summary' },
              { id: 'weekly', label: 'Weekly Summary' },
              { id: 'monthly', label: 'Monthly Summary' },
            ] as { id: HistoryMode; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMode(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === tab.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={habitFilter}
            onChange={(e) => setHabitFilter(e.target.value)}
            aria-label="Filter history by habit"
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
          >
            <option value="all">All Habits</option>
            {data.habits.map((h) => (
              <option key={h.id} value={h.id}>
                {h.icon} {h.name}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={dateFilter}
            max={todayStr}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter history by date"
            className="px-3 py-1.5 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
          />

          {(habitFilter !== 'all' || dateFilter) && (
            <button
              type="button"
              onClick={() => {
                setHabitFilter('all');
                setDateFilter('');
              }}
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline px-2"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Content Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        {mode === 'records' && (
          filteredRecords.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              No completion records found for the selected filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-800/40">
                    <th className="py-3 px-5">Date</th>
                    <th className="py-3 px-5">Habit</th>
                    <th className="py-3 px-5">Category</th>
                    <th className="py-3 px-5">Status</th>
                    <th className="py-3 px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {filteredRecords.slice(0, 150).map((rec) => {
                    const habit = habitMap.get(rec.habitId);
                    if (!habit) return null;
                    const cat = categoryMap.get(habit.categoryId);
                    return (
                      <tr
                        key={rec.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-5 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {formatDisplayDate(rec.date, data.settings.dateFormat)}
                        </td>
                        <td className="py-3 px-5 font-medium text-slate-900 dark:text-slate-100">
                          <span className="inline-flex items-center gap-2">
                            <span>{habit.icon}</span>
                            <span>{habit.name}</span>
                          </span>
                        </td>
                        <td className="py-3 px-5 text-slate-600 dark:text-slate-300">
                          {cat ? (
                            <span className="inline-flex items-center gap-1.5 text-xs">
                              <span
                                className="w-2 h-2 rounded-xs"
                                style={{ backgroundColor: cat.color }}
                              />
                              {cat.name}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="py-3 px-5">
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Completed
                          </span>
                        </td>
                        <td className="py-3 px-5 text-right">
                          <button
                            type="button"
                            onClick={() => toggleCompletion(habit.id, rec.date)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 transition-colors"
                            title="Undo completion"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Undo
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        )}

        {mode === 'daily' && (
          dailySummaries.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              No daily summaries recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {dailySummaries.map((day) => (
                <div
                  key={day.date}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 text-sm"
                >
                  <div>
                    <p className="font-medium text-slate-900 dark:text-slate-100 font-mono text-xs tabular-nums">
                      {formatDisplayDate(day.date, data.settings.dateFormat)}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {day.completedCount} completed of {day.totalScheduled} scheduled
                    </p>
                  </div>
                  <span className="font-mono text-sm font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                    {day.completionPercentage}%
                  </span>
                </div>
              ))}
            </div>
          )
        )}

        {mode === 'weekly' && (
          weeklySummaries.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              No weekly summaries recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {weeklySummaries.map((wk) => (
                <div
                  key={wk.weekStart}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 text-sm"
                >
                  <div>
                    <p className="font-medium text-slate-900 dark:text-slate-100 font-mono text-xs tabular-nums">
                      {formatDisplayDate(wk.weekStart, data.settings.dateFormat)} –{' '}
                      {formatDisplayDate(wk.weekEnd, data.settings.dateFormat)}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Active on {wk.activeDays.size} day{wk.activeDays.size === 1 ? '' : 's'}
                    </p>
                  </div>
                  <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {wk.count} completions
                  </span>
                </div>
              ))}
            </div>
          )
        )}

        {mode === 'monthly' && (
          monthlySummaries.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              No monthly summaries recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {monthlySummaries.map((mo) => (
                <div
                  key={mo.yearMonth}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 text-sm"
                >
                  <div>
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      {mo.label}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Active on {mo.activeDays.size} day{mo.activeDays.size === 1 ? '' : 's'}
                    </p>
                  </div>
                  <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {mo.count} completions
                  </span>
                </div>
              ))}
            </div>
          )
        )}
      </div>
    </div>
  );
};
