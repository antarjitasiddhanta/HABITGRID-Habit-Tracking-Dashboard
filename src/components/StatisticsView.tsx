import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, ChevronLeft, ChevronRight, Flame, ListChecks, TrendingUp } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useHabits } from '../context/HabitContext';
import { addDays, getWeekStartDate } from '../utils/dateUtils';
import {
  buildHabitPerformance,
  buildMonthlyChartData,
  buildWeeklyChartData,
  calculateOverallConsistencyStreak,
} from '../utils/habitEngine';
import { ProgressBar } from './ProgressBar';
import { StatCard } from './StatCard';
import { WeeklyChart } from './WeeklyChart';

export const StatisticsView: React.FC = () => {
  const { data, todayStr, completionLookup } = useHabits();
  const currentYear = Number(todayStr.slice(0, 4));
  const [selectedYear, setSelectedYear] = useState(currentYear);

  const activeHabits = useMemo(
    () => data.habits.filter((h) => !h.isArchived),
    [data.habits]
  );

  const overallStreak = useMemo(
    () => calculateOverallConsistencyStreak(activeHabits, completionLookup, todayStr),
    [activeHabits, completionLookup, todayStr]
  );

  const performanceRows = useMemo(
    () =>
      buildHabitPerformance(
        activeHabits,
        data.categories,
        data.completions,
        completionLookup,
        todayStr
      ),
    [activeHabits, data.categories, data.completions, completionLookup, todayStr]
  );

  const monthlyData = useMemo(
    () => buildMonthlyChartData(selectedYear, activeHabits, completionLookup, todayStr),
    [selectedYear, activeHabits, completionLookup, todayStr]
  );

  const weeklyComparison = useMemo(() => {
    const thisWeekStart = getWeekStartDate(todayStr, data.settings.weekStart);
    const prevWeekStart = addDays(thisWeekStart, -7);
    const curr = buildWeeklyChartData(
      thisWeekStart,
      activeHabits,
      completionLookup,
      data.settings.weekStart,
      todayStr
    );
    const prev = buildWeeklyChartData(
      prevWeekStart,
      activeHabits,
      completionLookup,
      data.settings.weekStart,
      todayStr
    );
    return {
      currentRate: curr.averagePercentage,
      previousRate: prev.averagePercentage,
      currentCompleted: curr.totalCompleted,
      previousCompleted: prev.totalCompleted,
      deltaRate: curr.averagePercentage - prev.averagePercentage,
    };
  }, [todayStr, data.settings.weekStart, activeHabits, completionLookup]);

  const totalCompletions = data.completions.filter((c) =>
    activeHabits.some((h) => h.id === c.habitId)
  ).length;

  const avgCompletionRate = useMemo(() => {
    if (performanceRows.length === 0) return 0;
    const sum = performanceRows.reduce((acc, r) => acc + r.completionRate, 0);
    return Math.round(sum / performanceRows.length);
  }, [performanceRows]);

  const bestHabit = performanceRows[0] ?? null;

  const monthlyStats = useMemo(() => {
    const totalMonthCompletions = monthlyData.reduce((acc, m) => acc + m.completed, 0);
    const totalMonthScheduled = monthlyData.reduce((acc, m) => acc + m.scheduled, 0);
    const avgMonthlyRate =
      totalMonthScheduled > 0
        ? Math.round((totalMonthCompletions / totalMonthScheduled) * 100)
        : 0;
    const bestMonth = [...monthlyData]
      .filter((m) => m.scheduled > 0)
      .sort((a, b) => b.percentage - a.percentage || b.completed - a.completed)[0];
    return { totalMonthCompletions, avgMonthlyRate, bestMonth };
  }, [monthlyData]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
          Statistics & Analytics
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Calculated directly from your stored completion history.
        </p>
      </div>

      {/* Overview KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Active Habits"
          value={activeHabits.length}
          sublabel={`${totalCompletions} total completions`}
          icon={ListChecks}
          tone="indigo"
        />
        <StatCard
          label="Average Completion"
          value={`${avgCompletionRate}%`}
          sublabel="Across all active habits"
          icon={TrendingUp}
          tone="emerald"
        />
        <StatCard
          label="Overall Streak"
          value={`${overallStreak.currentStreak}d`}
          sublabel={`Longest overall: ${overallStreak.longestStreak}d`}
          icon={Flame}
          tone="amber"
        />
        <StatCard
          label="Top Performing Habit"
          value={bestHabit ? `${bestHabit.completionRate}%` : '—'}
          sublabel={bestHabit ? `${bestHabit.habit.icon} ${bestHabit.habit.name}` : 'No habits yet'}
          icon={Award}
          tone="slate"
        />
      </div>

      {/* Weekly & Monthly Analytics */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-5 space-y-4">
          <WeeklyChart />
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Week-over-Week Comparison
              </p>
              <p className="mt-1 text-sm text-slate-700 dark:text-slate-300 tabular-nums">
                This week: <strong className="font-mono">{weeklyComparison.currentRate}%</strong> ({weeklyComparison.currentCompleted} done) · Last week:{' '}
                <strong className="font-mono">{weeklyComparison.previousRate}%</strong>
              </p>
            </div>
            <span
              className={`font-mono text-sm font-semibold tabular-nums shrink-0 ${
                weeklyComparison.deltaRate >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {weeklyComparison.deltaRate >= 0 ? '+' : ''}
              {weeklyComparison.deltaRate}%
            </span>
          </div>
        </div>

        {/* Monthly Analytics Chart */}
        <div className="xl:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                Monthly Consistency Trends · {selectedYear}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                Year rate: {monthlyStats.avgMonthlyRate}% · {monthlyStats.totalMonthCompletions} completions
                {monthlyStats.bestMonth
                  ? ` · Best month: ${monthlyStats.bestMonth.monthLabel} (${monthlyStats.bestMonth.percentage}%)`
                  : ''}
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedYear((y) => y - 1)}
                aria-label="Previous year"
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-2 text-xs font-mono font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                {selectedYear}
              </span>
              <button
                type="button"
                onClick={() => setSelectedYear((y) => Math.min(currentYear, y + 1))}
                disabled={selectedYear >= currentYear}
                aria-label="Next year"
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData} margin={{ top: 8, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="habitgridMonthGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16A34A" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#16A34A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="rgba(148, 163, 184, 0.2)"
                />
                <XAxis
                  dataKey="monthLabel"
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
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const pt = payload[0].payload;
                    return (
                      <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 shadow-lg text-xs">
                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                          {pt.monthLabel} {selectedYear}
                        </p>
                        <div className="mt-1 space-y-0.5 text-slate-600 dark:text-slate-300 font-mono tabular-nums">
                          <p>
                            Completed: {pt.completed} / {pt.scheduled}
                          </p>
                          <p>Consistency: {pt.percentage}%</p>
                        </div>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="percentage"
                  stroke="#16A34A"
                  strokeWidth={2}
                  fill="url(#habitgridMonthGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Habit Performance Breakdown */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Habit Performance
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Individual streaks, completion counts, and success rates.
            </p>
          </div>
          <CheckCircle2 className="w-4 h-4 text-slate-400" />
        </div>

        {performanceRows.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
            Create habits and log completions to view habit performance analytics.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-800/40">
                  <th className="py-3 px-5">Habit</th>
                  <th className="py-3 px-5">Category</th>
                  <th className="py-3 px-5 text-right">Completions</th>
                  <th className="py-3 px-5 text-right">Current Streak</th>
                  <th className="py-3 px-5 text-right">Longest Streak</th>
                  <th className="py-3 px-5 w-48">Completion Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {performanceRows.map((row) => (
                  <tr
                    key={row.habit.id}
                    className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-5 font-medium text-slate-900 dark:text-slate-100">
                      <span className="inline-flex items-center gap-2">
                        <span>{row.habit.icon}</span>
                        <span>{row.habit.name}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-xs text-slate-600 dark:text-slate-300">
                      {row.category ? (
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-xs"
                            style={{ backgroundColor: row.category.color }}
                          />
                          {row.category.name}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200">
                      {row.totalCompletions}
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200">
                      {row.currentStreak}
                      {row.unit === 'weeks' ? 'w' : 'd'}
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200">
                      {row.longestStreak}
                      {row.unit === 'weeks' ? 'w' : 'd'}
                    </td>
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-2.5">
                        <ProgressBar
                          percentage={row.completionRate}
                          heightClass="h-1.5"
                          ariaLabel={`${row.habit.name} completion rate`}
                        />
                        <span className="text-xs font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200 w-10 text-right">
                          {row.completionRate}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
