import React, { useMemo } from 'react';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  Flame,
  ListChecks,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { useHabits } from '../context/HabitContext';
import { Habit, NavSection } from '../types/habit';
import {
  calculateHabitStreaks,
  calculateOverallConsistencyStreak,
  evaluateDay,
  getWeeklyCompletionCount,
} from '../utils/habitEngine';
import { CircularProgress } from './CircularProgress';
import { ContributionHeatmap } from './ContributionHeatmap';
import { HabitCard } from './HabitCard';
import { ProgressBar } from './ProgressBar';
import { StatCard } from './StatCard';
import { WeeklyChart } from './WeeklyChart';

interface DashboardViewProps {
  searchQuery: string;
  onOpenAddHabit: () => void;
  onEditHabit: (habit: Habit) => void;
  onRequestDeleteHabit: (habit: Habit) => void;
  onNavigate: (section: NavSection) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  searchQuery,
  onOpenAddHabit,
  onEditHabit,
  onRequestDeleteHabit,
  onNavigate,
}) => {
  const {
    data,
    todayStr,
    completionLookup,
    toggleCompletion,
    updateSettings,
    loadSampleData,
    clearSampleData,
  } = useHabits();

  const activeHabits = useMemo(
    () => data.habits.filter((h) => !h.isArchived),
    [data.habits]
  );

  const categoryMap = useMemo(
    () => new Map(data.categories.map((c) => [c.id, c])),
    [data.categories]
  );

  const todayEval = useMemo(
    () => evaluateDay(todayStr, activeHabits, completionLookup, todayStr),
    [todayStr, activeHabits, completionLookup]
  );

  const overallStreak = useMemo(
    () => calculateOverallConsistencyStreak(activeHabits, completionLookup, todayStr),
    [activeHabits, completionLookup, todayStr]
  );

  const todayDisplayHabits = useMemo(() => {
    const combined = [
      ...todayEval.scheduledDailyHabits,
      ...todayEval.activeWeeklyHabits,
    ];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return combined;
    return combined.filter(
      (h) =>
        h.name.toLowerCase().includes(q) ||
        h.description.toLowerCase().includes(q)
    );
  }, [todayEval, searchQuery]);

  const remainingScheduledCount = Math.max(
    0,
    todayEval.totalScheduled - todayEval.completedCount
  );

  const allDailyScheduledFinished =
    todayEval.scheduledDailyHabits.length > 0 &&
    todayEval.scheduledDailyHabits.every((h) =>
      todayEval.completedHabitIds.has(h.id)
    );

  // Fresh Start view for new users (or after resetting all data)
  if (activeHabits.length === 0) {
    return (
      <div className="space-y-6 max-w-5xl mx-auto py-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-10">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Welcome to HABITGRID
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
              Your workspace is clean and ready. Create your first daily or weekly habit to start
              tracking streaks, completion trends, and your annual contribution grid—saved privately
              in your browser.
            </p>
          </div>

          <div className="mt-6 max-w-sm">
            <label
              htmlFor="welcome-name-input"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
            >
              Personalize your greeting (optional)
            </label>
            <input
              id="welcome-name-input"
              type="text"
              value={data.settings.userName}
              maxLength={40}
              placeholder="Your name..."
              onChange={(e) => updateSettings({ userName: e.target.value })}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenAddHabit}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Create Your First Habit
            </button>
            <button
              type="button"
              onClick={loadSampleData}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              Preview Sample Data
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-3">
              <ListChecks className="w-4 h-4" />
            </div>
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
              Daily & Weekly Routines
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Schedule habits for specific weekdays or set flexible weekly targets from 1 to 7 times per week.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3">
              <Activity className="w-4 h-4" />
            </div>
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
              Annual Activity Heatmap
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Every completed check-in builds your 365-day contribution graph without fabricated history.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div className="w-9 h-9 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-3">
              <BarChart3 className="w-4 h-4" />
            </div>
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
              Real-Time Streaks & Stats
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Track individual habit streaks, overall consistency, weekly comparisons, and monthly trends.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Sample Mode Banner */}
      {data.isSampleMode && (
        <div className="rounded-xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/70 dark:bg-indigo-950/30 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-sm text-indigo-950 dark:text-indigo-200">
            <span className="font-semibold">Sample data mode is active.</span>{' '}
            <span className="text-indigo-700 dark:text-indigo-300">
              Explore the dashboard, heatmap, and analytics, or clear it anytime to start fresh.
            </span>
          </div>
          <button
            type="button"
            onClick={clearSampleData}
            className="px-3.5 py-1.5 text-xs font-medium rounded-lg border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-950 transition-colors whitespace-nowrap shrink-0"
          >
            Clear Sample Data
          </button>
        </div>
      )}

      {/* 4 Primary Stat Cards */}
      <section aria-label="Key Statistics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Habits"
          value={activeHabits.length}
          sublabel="Active tracked routines"
          icon={ListChecks}
          tone="indigo"
        />
        <StatCard
          label="Completed Today"
          value={`${todayEval.completedCount} / ${todayEval.totalScheduled}`}
          sublabel={
            todayEval.totalScheduled > 0
              ? `${remainingScheduledCount} scheduled remaining`
              : 'No habits scheduled today'
          }
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Current Streak"
          value={`${overallStreak.currentStreak}d`}
          sublabel={`Overall consistency · Best ${overallStreak.longestStreak}d`}
          icon={Flame}
          tone="amber"
        />
        <StatCard
          label="Completion Rate"
          value={`${todayEval.completionPercentage}%`}
          sublabel="Today’s scheduled completion"
          icon={TrendingUp}
          tone="slate"
        />
      </section>

      {/* Main Content Split: Today's Habits + Daily Progress & Weekly Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Today's Habits List */}
        <section className="xl:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                Today’s Habits
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Daily routines scheduled for today and active weekly targets.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('habits')}
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0"
            >
              Manage all
            </button>
          </div>

          {allDailyScheduledFinished && (
            <div className="mx-5 mt-4 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 flex items-center gap-2.5 text-sm text-emerald-800 dark:text-emerald-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Great job! You’ve completed all your scheduled habits today.</span>
            </div>
          )}

          {todayDisplayHabits.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <Target className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                {searchQuery.trim()
                  ? 'No today’s habits match your search.'
                  : activeHabits.length === 0
                    ? 'No habits yet. Start building your routine!'
                    : 'No habits scheduled for today.'}
              </p>
              {activeHabits.length === 0 && (
                <button
                  type="button"
                  onClick={onOpenAddHabit}
                  className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Your First Habit
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {todayDisplayHabits.map((habit) => {
                const isDone = todayEval.completedHabitIds.has(habit.id);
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
        </section>

        {/* Right Column: Daily Progress + Weekly Overview */}
        <div className="xl:col-span-5 space-y-6">
          {/* Daily Progress Card */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Daily Progress
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Real-time completion for today’s scheduled goals.
            </p>

            <div className="mt-5 flex flex-col sm:flex-row items-center gap-6">
              <CircularProgress
                percentage={todayEval.completionPercentage}
                size={124}
                strokeWidth={10}
                label="Today"
              />

              <div className="flex-1 w-full space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600 dark:text-slate-400">Completed</span>
                  <span className="font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                    {todayEval.completedCount}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600 dark:text-slate-400">Remaining</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {remainingScheduledCount}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600 dark:text-slate-400">Total Scheduled</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {todayEval.totalScheduled}
                  </span>
                </div>
                <ProgressBar
                  percentage={todayEval.completionPercentage}
                  ariaLabel="Daily completion progress"
                />
              </div>
            </div>
          </section>

          {/* Weekly Overview Chart */}
          <WeeklyChart />
        </div>
      </div>

      {/* Annual Contribution Heatmap */}
      <ContributionHeatmap compactHeader />
    </div>
  );
};
