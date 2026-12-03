export type NavSection =
  | 'dashboard'
  | 'habits'
  | 'calendar'
  | 'heatmap'
  | 'history'
  | 'statistics'
  | 'settings';

export type GoalType = 'daily' | 'weekly';

export type ThemePreference = 'light' | 'dark' | 'system';
export type WeekStartPreference = 'monday' | 'sunday';
export type DateFormatPreference =
  | 'MMM d, yyyy'
  | 'yyyy-MM-dd'
  | 'dd/MM/yyyy'
  | 'MM/dd/yyyy';

export interface Habit {
  id: string;
  name: string;
  description: string;
  categoryId: string;
  icon: string;
  goalType: GoalType;
  weeklyTarget: number; // 1 to 7 for weekly habits
  preferredDays: number[]; // 0 (Sun) - 6 (Sat)
  startDate: string; // YYYY-MM-DD
  createdAt: string;
  updatedAt: string;
  isArchived: boolean;
}

export interface Category {
  id: string;
  name: string;
  color: string;
  isDefault: boolean;
}

export interface CompletionRecord {
  id: string;
  habitId: string;
  date: string; // YYYY-MM-DD local calendar date
  completedAt: string; // ISO timestamp
}

export interface UserSettings {
  theme: ThemePreference;
  weekStart: WeekStartPreference;
  dateFormat: DateFormatPreference;
  motivationalMessages: boolean;
  compactLayout: boolean;
  userName: string;
}

export interface AppData {
  version: number;
  habits: Habit[];
  categories: Category[];
  completions: CompletionRecord[];
  settings: UserSettings;
  isSampleMode?: boolean;
}

export interface HabitStreakInfo {
  currentStreak: number;
  longestStreak: number;
  totalCompletions: number;
  completionRate: number;
  unit: 'days' | 'weeks';
}

export interface DayEvaluation {
  date: string;
  scheduledDailyHabits: Habit[];
  activeWeeklyHabits: Habit[];
  completedHabitIds: Set<string>;
  completedCount: number;
  totalScheduled: number;
  completionPercentage: number;
  isFuture: boolean;
  hasScheduled: boolean;
}

export type HeatmapIntensityLevel = -2 | -1 | 0 | 1 | 2 | 3 | 4;
// -2 = future date, -1 = no habits scheduled, 0 = 0% (missed), 1 = 1-25%, 2 = 26-50%, 3 = 51-75%, 4 = 76-100%

export interface HeatmapDay {
  date: string;
  dayOfWeek: number; // 0-6
  completedCount: number;
  totalScheduled: number;
  completionPercentage: number;
  level: HeatmapIntensityLevel;
  isToday: boolean;
  isFuture: boolean;
}

export interface WeeklyAnalyticsPoint {
  date: string;
  dayLabel: string;
  shortDate: string;
  completed: number;
  scheduled: number;
  percentage: number;
  isToday: boolean;
  isFuture: boolean;
}

export interface MonthlyAnalyticsPoint {
  monthIndex: number;
  monthLabel: string;
  completed: number;
  scheduled: number;
  percentage: number;
}

export interface HabitPerformanceRow {
  habit: Habit;
  category: Category | undefined;
  totalCompletions: number;
  currentStreak: number;
  longestStreak: number;
  unit: 'days' | 'weeks';
  completionRate: number;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'info' | 'warning' | 'error';
}
