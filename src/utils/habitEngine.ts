import {
  Category,
  CompletionRecord,
  DayEvaluation,
  Habit,
  HabitPerformanceRow,
  HabitStreakInfo,
  HeatmapDay,
  HeatmapIntensityLevel,
  MonthlyAnalyticsPoint,
  WeeklyAnalyticsPoint,
  WeekStartPreference,
} from '../types/habit';
import {
  WEEKDAY_SHORT,
  addDays,
  formatShortDate,
  getDayOfWeek,
  getDaysInYear,
  getMonthShortName,
  getMondayToSundayWeekDays,
  getTodayStr,
  getWeekDays,
} from './dateUtils';

export function buildCompletionLookup(completions: CompletionRecord[]): Set<string> {
  const set = new Set<string>();
  for (const c of completions) {
    set.add(`${c.habitId}::${c.date}`);
  }
  return set;
}

export function isHabitCompletedOnDate(
  habitId: string,
  dateStr: string,
  lookup: Set<string>
): boolean {
  return lookup.has(`${habitId}::${dateStr}`);
}

export function isHabitActiveOnDate(habit: Habit, dateStr: string): boolean {
  return !habit.isArchived && dateStr >= habit.startDate;
}

export function isDailyHabitScheduledOnDate(habit: Habit, dateStr: string): boolean {
  if (!isHabitActiveOnDate(habit, dateStr) || habit.goalType !== 'daily') {
    return false;
  }
  if (habit.preferredDays.length === 0) return true;
  const dow = getDayOfWeek(dateStr);
  return habit.preferredDays.includes(dow);
}

/**
 * Counts completions for a habit in the Monday-to-Sunday week containing `dateStr`.
 */
export function getWeeklyCompletionCount(
  habitId: string,
  dateStr: string,
  lookup: Set<string>
): number {
  const weekDays = getMondayToSundayWeekDays(dateStr);
  let count = 0;
  for (const d of weekDays) {
    if (lookup.has(`${habitId}::${d}`)) {
      count++;
    }
  }
  return count;
}

/**
 * Evaluates scheduled and completed habits for a specific date.
 * - Daily habits count on their preferred/scheduled days.
 * - Weekly habits appear as active weekly routines; they count toward daily
 *   scheduled/completed metrics when completed on `dateStr` or when scheduled
 *   specifically on `dateStr` (and not yet satisfied for the week).
 */
export function evaluateDay(
  dateStr: string,
  habits: Habit[],
  lookup: Set<string>,
  todayStr: string = getTodayStr()
): DayEvaluation {
  const isFuture = dateStr > todayStr;
  const dow = getDayOfWeek(dateStr);
  const completedHabitIds = new Set<string>();

  const scheduledDailyHabits: Habit[] = [];
  const activeWeeklyHabits: Habit[] = [];

  for (const habit of habits) {
    if (!isHabitActiveOnDate(habit, dateStr)) continue;
    const completed = lookup.has(`${habit.id}::${dateStr}`);
    if (completed) {
      completedHabitIds.add(habit.id);
    }

    if (habit.goalType === 'daily') {
      if (habit.preferredDays.length === 0 || habit.preferredDays.includes(dow)) {
        scheduledDailyHabits.push(habit);
      }
    } else {
      activeWeeklyHabits.push(habit);
    }
  }

  let totalScheduled = scheduledDailyHabits.length;
  let completedCount = scheduledDailyHabits.filter((h) => completedHabitIds.has(h.id)).length;

  // Weekly habits that were completed on this date OR explicitly scheduled on this weekday (and week target not already reached)
  for (const wh of activeWeeklyHabits) {
    const completedToday = completedHabitIds.has(wh.id);
    if (completedToday) {
      totalScheduled += 1;
      completedCount += 1;
    } else if (wh.preferredDays.includes(dow)) {
      const weekCount = getWeeklyCompletionCount(wh.id, dateStr, lookup);
      if (weekCount < wh.weeklyTarget) {
        totalScheduled += 1;
      }
    }
  }

  const completionPercentage =
    totalScheduled > 0 ? Math.round((completedCount / totalScheduled) * 100) : 0;

  return {
    date: dateStr,
    scheduledDailyHabits,
    activeWeeklyHabits,
    completedHabitIds,
    completedCount,
    totalScheduled,
    completionPercentage,
    isFuture,
    hasScheduled: totalScheduled > 0,
  };
}

export function getHeatmapIntensity(
  evalDay: DayEvaluation
): HeatmapIntensityLevel {
  if (evalDay.isFuture) return -2;
  if (!evalDay.hasScheduled && evalDay.completedCount === 0) return -1;
  if (evalDay.completedCount === 0) return 0;
  const pct = evalDay.completionPercentage;
  if (pct <= 25) return 1;
  if (pct <= 50) return 2;
  if (pct <= 75) return 3;
  return 4;
}

export function calculateHabitStreaks(
  habit: Habit,
  completions: CompletionRecord[],
  lookup: Set<string>,
  todayStr: string = getTodayStr()
): HabitStreakInfo {
  const habitCompletions = completions.filter((c) => c.habitId === habit.id && c.date <= todayStr);
  const totalCompletions = habitCompletions.length;

  if (habit.startDate > todayStr) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      totalCompletions,
      completionRate: 0,
      unit: habit.goalType === 'weekly' ? 'weeks' : 'days',
    };
  }

  if (habit.goalType === 'daily') {
    let scheduledTotal = 0;
    let scheduledCompleted = 0;
    let longestStreak = 0;
    let runningStreak = 0;

    let cursor = habit.startDate;
    while (cursor <= todayStr) {
      if (isDailyHabitScheduledOnDate(habit, cursor)) {
        scheduledTotal++;
        if (lookup.has(`${habit.id}::${cursor}`)) {
          scheduledCompleted++;
          runningStreak++;
          if (runningStreak > longestStreak) longestStreak = runningStreak;
        } else {
          // If today isn't completed yet, don't reset runningStreak until tomorrow (still keep longestStreak accurate)
          if (cursor < todayStr) {
            runningStreak = 0;
          }
        }
      }
      cursor = addDays(cursor, 1);
    }

    // Current streak walking backwards from todayStr
    let currentStreak = 0;
    let back = todayStr;
    // If today is scheduled and not completed yet, start checking from yesterday
    if (isDailyHabitScheduledOnDate(habit, todayStr) && !lookup.has(`${habit.id}::${todayStr}`)) {
      back = addDays(todayStr, -1);
    }

    while (back >= habit.startDate) {
      if (isDailyHabitScheduledOnDate(habit, back)) {
        if (lookup.has(`${habit.id}::${back}`)) {
          currentStreak++;
        } else {
          break;
        }
      }
      back = addDays(back, -1);
    }

    const completionRate =
      scheduledTotal > 0 ? Math.round((scheduledCompleted / scheduledTotal) * 100) : 0;

    return {
      currentStreak,
      longestStreak,
      totalCompletions,
      completionRate,
      unit: 'days',
    };
  }

  // Weekly habit streak calculation (Monday-to-Sunday weeks)
  const startWeekMonday = getMondayToSundayWeekDays(habit.startDate)[0];
  const currentWeekMonday = getMondayToSundayWeekDays(todayStr)[0];

  const weekSuccesses: { monday: string; met: boolean; count: number }[] = [];
  let wCursor = startWeekMonday;
  while (wCursor <= currentWeekMonday) {
    const days = getMondayToSundayWeekDays(wCursor);
    let weekCount = 0;
    for (const d of days) {
      if (d >= habit.startDate && d <= todayStr && lookup.has(`${habit.id}::${d}`)) {
        weekCount++;
      }
    }
    weekSuccesses.push({
      monday: wCursor,
      met: weekCount >= habit.weeklyTarget,
      count: weekCount,
    });
    wCursor = addDays(wCursor, 7);
  }

  let longestStreak = 0;
  let running = 0;
  let totalTargetSum = 0;
  let totalMetCount = 0;

  for (let i = 0; i < weekSuccesses.length; i++) {
    const wk = weekSuccesses[i];
    const isCurrentWeek = wk.monday === currentWeekMonday;
    if (!isCurrentWeek || wk.met) {
      totalTargetSum += habit.weeklyTarget;
      totalMetCount += Math.min(wk.count, habit.weeklyTarget);
    }
    if (wk.met) {
      running++;
      if (running > longestStreak) longestStreak = running;
    } else if (!isCurrentWeek) {
      running = 0;
    }
  }

  let currentStreak = 0;
  for (let i = weekSuccesses.length - 1; i >= 0; i--) {
    const wk = weekSuccesses[i];
    const isCurrentWeek = wk.monday === currentWeekMonday;
    if (wk.met) {
      currentStreak++;
    } else if (isCurrentWeek) {
      // Current week is still in progress
      continue;
    } else {
      break;
    }
  }

  const completionRate =
    totalTargetSum > 0
      ? Math.min(100, Math.round((totalMetCount / totalTargetSum) * 100))
      : totalCompletions > 0
        ? Math.min(100, Math.round((totalCompletions / habit.weeklyTarget) * 100))
        : 0;

  return {
    currentStreak,
    longestStreak,
    totalCompletions,
    completionRate,
    unit: 'weeks',
  };
}

/**
 * Overall Consistency Streak (days):
 * - Evaluates day by day from earliest habit startDate to todayStr.
 * - Daily habits are evaluated on their scheduled days.
 * - Weekly habits are evaluated against their weekly targets at the end of completed Mon-Sun weeks.
 * - Unscheduled rest days do not break streaks.
 * - Future dates never affect streaks.
 */
export function calculateOverallConsistencyStreak(
  habits: Habit[],
  lookup: Set<string>,
  todayStr: string = getTodayStr()
): { currentStreak: number; longestStreak: number } {
  const activeHabits = habits.filter((h) => !h.isArchived && h.startDate <= todayStr);
  if (activeHabits.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  const earliestStart = activeHabits.reduce(
    (min, h) => (h.startDate < min ? h.startDate : min),
    todayStr
  );

  // Precompute failed weeks for weekly habits
  const failedWeekSundays = new Set<string>();
  const weeklyHabits = activeHabits.filter((h) => h.goalType === 'weekly');
  const currentWeekMonday = getMondayToSundayWeekDays(todayStr)[0];

  for (const wh of weeklyHabits) {
    let wMon = getMondayToSundayWeekDays(wh.startDate)[0];
    while (wMon < currentWeekMonday) {
      const days = getMondayToSundayWeekDays(wMon);
      // Only enforce weekly target if habit existed at the start of this week
      if (wh.startDate <= days[0]) {
        let count = 0;
        for (const d of days) {
          if (lookup.has(`${wh.id}::${d}`)) count++;
        }
        if (count < wh.weeklyTarget) {
          failedWeekSundays.add(days[6]);
        }
      }
      wMon = addDays(wMon, 7);
    }
  }

  // Forward scan for longest streak
  let longestStreak = 0;
  let running = 0;
  const dayStatuses: { date: string; status: 'success' | 'miss' | 'rest' | 'pending_today' }[] = [];

  let cursor = earliestStart;
  while (cursor <= todayStr) {
    const dow = getDayOfWeek(cursor);
    const scheduledDaily = activeHabits.filter(
      (h) =>
        h.goalType === 'daily' &&
        h.startDate <= cursor &&
        (h.preferredDays.length === 0 || h.preferredDays.includes(dow))
    );

    const weekFailedHere = failedWeekSundays.has(cursor);
    const completedWeeklyToday = activeHabits.some(
      (h) => h.goalType === 'weekly' && h.startDate <= cursor && lookup.has(`${h.id}::${cursor}`)
    );

    let status: 'success' | 'miss' | 'rest' | 'pending_today' = 'rest';

    if (weekFailedHere) {
      status = 'miss';
    } else if (scheduledDaily.length > 0) {
      const allDailyDone = scheduledDaily.every((h) => lookup.has(`${h.id}::${cursor}`));
      if (allDailyDone) {
        status = 'success';
      } else if (cursor === todayStr) {
        status = 'pending_today';
      } else {
        status = 'miss';
      }
    } else if (completedWeeklyToday) {
      status = 'success';
    } else {
      status = 'rest';
    }

    dayStatuses.push({ date: cursor, status });

    if (status === 'success') {
      running++;
      if (running > longestStreak) longestStreak = running;
    } else if (status === 'miss') {
      running = 0;
    }

    cursor = addDays(cursor, 1);
  }

  let currentStreak = 0;
  for (let i = dayStatuses.length - 1; i >= 0; i--) {
    const { status } = dayStatuses[i];
    if (status === 'success') {
      currentStreak++;
    } else if (status === 'rest' || status === 'pending_today') {
      continue;
    } else {
      break;
    }
  }

  return { currentStreak, longestStreak };
}

export function buildYearHeatmap(
  year: number,
  habits: Habit[],
  lookup: Set<string>,
  todayStr: string = getTodayStr()
): {
  days: HeatmapDay[];
  totalActiveDays: number;
  totalCompletions: number;
  longestStreakInYear: number;
} {
  const yearDates = getDaysInYear(year);
  const days: HeatmapDay[] = [];
  let totalActiveDays = 0;
  let totalCompletions = 0;
  let longestStreakInYear = 0;
  let running = 0;

  for (const date of yearDates) {
    const evalDay = evaluateDay(date, habits, lookup, todayStr);
    const level = getHeatmapIntensity(evalDay);

    if (!evalDay.isFuture) {
      if (evalDay.completedCount > 0) {
        totalActiveDays++;
        totalCompletions += evalDay.completedCount;
      }

      if (evalDay.hasScheduled) {
        if (evalDay.completionPercentage >= 100) {
          running++;
          if (running > longestStreakInYear) longestStreakInYear = running;
        } else if (date < todayStr) {
          running = 0;
        }
      }
    }

    days.push({
      date,
      dayOfWeek: getDayOfWeek(date),
      completedCount: evalDay.completedCount,
      totalScheduled: evalDay.totalScheduled,
      completionPercentage: evalDay.completionPercentage,
      level,
      isToday: date === todayStr,
      isFuture: evalDay.isFuture,
    });
  }

  return {
    days,
    totalActiveDays,
    totalCompletions,
    longestStreakInYear,
  };
}

export function buildWeeklyChartData(
  anchorDateStr: string,
  habits: Habit[],
  lookup: Set<string>,
  weekStartPref: WeekStartPreference,
  todayStr: string = getTodayStr()
): { points: WeeklyAnalyticsPoint[]; averagePercentage: number; totalCompleted: number } {
  const weekDays = getWeekDays(anchorDateStr, weekStartPref);
  const points: WeeklyAnalyticsPoint[] = [];

  let percentageSum = 0;
  let activeScheduledDays = 0;
  let totalCompleted = 0;

  for (const date of weekDays) {
    const evalDay = evaluateDay(date, habits, lookup, todayStr);
    const dow = getDayOfWeek(date);

    if (!evalDay.isFuture && evalDay.totalScheduled > 0) {
      percentageSum += evalDay.completionPercentage;
      activeScheduledDays++;
    }
    if (!evalDay.isFuture) {
      totalCompleted += evalDay.completedCount;
    }

    points.push({
      date,
      dayLabel: WEEKDAY_SHORT[dow],
      shortDate: formatShortDate(date),
      completed: evalDay.isFuture ? 0 : evalDay.completedCount,
      scheduled: evalDay.totalScheduled,
      percentage: evalDay.isFuture ? 0 : evalDay.completionPercentage,
      isToday: date === todayStr,
      isFuture: evalDay.isFuture,
    });
  }

  const averagePercentage =
    activeScheduledDays > 0 ? Math.round(percentageSum / activeScheduledDays) : 0;

  return { points, averagePercentage, totalCompleted };
}

export function buildMonthlyChartData(
  year: number,
  habits: Habit[],
  lookup: Set<string>,
  todayStr: string = getTodayStr()
): MonthlyAnalyticsPoint[] {
  const months: MonthlyAnalyticsPoint[] = Array.from({ length: 12 }, (_, m) => ({
    monthIndex: m,
    monthLabel: getMonthShortName(m),
    completed: 0,
    scheduled: 0,
    percentage: 0,
  }));

  const yearDates = getDaysInYear(year);
  for (const date of yearDates) {
    if (date > todayStr) continue;
    const monthIdx = Number(date.slice(5, 7)) - 1;
    const evalDay = evaluateDay(date, habits, lookup, todayStr);
    months[monthIdx].completed += evalDay.completedCount;
    months[monthIdx].scheduled += evalDay.totalScheduled;
  }

  for (const m of months) {
    m.percentage = m.scheduled > 0 ? Math.round((m.completed / m.scheduled) * 100) : 0;
  }

  return months;
}

export function buildHabitPerformance(
  habits: Habit[],
  categories: Category[],
  completions: CompletionRecord[],
  lookup: Set<string>,
  todayStr: string = getTodayStr()
): HabitPerformanceRow[] {
  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  return habits
    .filter((h) => !h.isArchived)
    .map((habit) => {
      const streakInfo = calculateHabitStreaks(habit, completions, lookup, todayStr);
      return {
        habit,
        category: categoryMap.get(habit.categoryId),
        totalCompletions: streakInfo.totalCompletions,
        currentStreak: streakInfo.currentStreak,
        longestStreak: streakInfo.longestStreak,
        unit: streakInfo.unit,
        completionRate: streakInfo.completionRate,
      };
    })
    .sort((a, b) => b.completionRate - a.completionRate || b.totalCompletions - a.totalCompletions);
}

export const MOTIVATIONAL_MESSAGES = [
  'Small daily improvements compound into lasting routines.',
  'Consistency beats intensity when building lifelong habits.',
  'Focus on today’s scheduled wins—momentum follows action.',
  'Every completed routine strengthens your baseline discipline.',
  'Progress is measured in steady streaks, not occasional sprints.',
];

export function getDailyMotivationalMessage(dateStr: string): string {
  const num = dateStr.split('-').reduce((acc, part) => acc + Number(part), 0);
  return MOTIVATIONAL_MESSAGES[num % MOTIVATIONAL_MESSAGES.length];
}
