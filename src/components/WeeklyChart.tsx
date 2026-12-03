import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useHabits } from '../context/HabitContext';
import { addDays, formatShortDate, getWeekStartDate } from '../utils/dateUtils';
import { buildWeeklyChartData } from '../utils/habitEngine';

export const WeeklyChart: React.FC = () => {
  const { data, todayStr, completionLookup } = useHabits();
  const [weekOffset, setWeekOffset] = useState(0);

  const anchorDate = useMemo(() => {
    const currentWeekStart = getWeekStartDate(todayStr, data.settings.weekStart);
    return addDays(currentWeekStart, weekOffset * 7);
  }, [todayStr, data.settings.weekStart, weekOffset]);

  const weekly = useMemo(
    () =>
      buildWeeklyChartData(
        anchorDate,
        data.habits,
        completionLookup,
        data.settings.weekStart,
        todayStr
      ),
    [anchorDate, data.habits, completionLookup, data.settings.weekStart, todayStr]
  );

  const rangeLabel = `${formatShortDate(weekly.points[0].date)} – ${formatShortDate(
    weekly.points[6].date
  )}`;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            Weekly Overview
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {rangeLabel} · Avg {weekly.averagePercentage}% · {weekly.totalCompleted} completions
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setWeekOffset((prev) => prev - 1)}
            aria-label="Previous week"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setWeekOffset(0)}
            disabled={weekOffset === 0}
            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-45 transition-colors whitespace-nowrap"
          >
            This Week
          </button>
          <button
            type="button"
            onClick={() => setWeekOffset((prev) => Math.min(0, prev + 1))}
            disabled={weekOffset >= 0}
            aria-label="Next week"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={weekly.points} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="rgba(148, 163, 184, 0.2)"
            />
            <XAxis
              dataKey="dayLabel"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#64748B', fontSize: 12 }}
            />
            <YAxis
              domain={[0, 100]}
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#64748B', fontSize: 11 }}
              tickFormatter={(v) => `${v}%`}
            />
            <Tooltip
              cursor={{ fill: 'rgba(99, 102, 241, 0.08)' }}
              content={({ active, payload }) => {
                if (!active || !payload || !payload.length) return null;
                const pt = payload[0].payload;
                return (
                  <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 shadow-lg text-xs">
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {pt.dayLabel}, {pt.shortDate}
                    </p>
                    {pt.isFuture ? (
                      <p className="text-slate-500 dark:text-slate-400 mt-0.5">Upcoming day</p>
                    ) : (
                      <div className="mt-1 space-y-0.5 text-slate-600 dark:text-slate-300 tabular-nums font-mono">
                        <p>
                          Completed: {pt.completed} / {pt.scheduled}
                        </p>
                        <p>Rate: {pt.percentage}%</p>
                      </div>
                    )}
                  </div>
                );
              }}
            />
            <Bar dataKey="percentage" radius={[6, 6, 0, 0]} maxBarSize={38}>
              {weekly.points.map((entry) => (
                <Cell
                  key={entry.date}
                  fill={
                    entry.isFuture
                      ? 'rgba(148, 163, 184, 0.2)'
                      : entry.isToday
                        ? '#4F46E5'
                        : entry.percentage >= 76
                          ? '#16A34A'
                          : entry.percentage > 0
                            ? '#22C55E'
                            : 'rgba(148, 163, 184, 0.3)'
                  }
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
