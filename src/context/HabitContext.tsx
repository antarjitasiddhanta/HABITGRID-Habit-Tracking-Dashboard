import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AppData,
  Category,
  CompletionRecord,
  GoalType,
  Habit,
  ToastMessage,
  UserSettings,
} from '../types/habit';
import { getTodayStr } from '../utils/dateUtils';
import { buildCompletionLookup } from '../utils/habitEngine';
import {
  STORAGE_KEY,
  clearAppData,
  createInitialAppData,
  createSampleDataset,
  generateId,
  loadAppData,
  saveAppData,
  validateImportedData,
} from '../utils/storage';

export interface HabitInput {
  name: string;
  description: string;
  categoryId: string;
  icon: string;
  goalType: GoalType;
  weeklyTarget: number;
  preferredDays: number[];
  startDate: string;
}

interface HabitContextValue {
  data: AppData;
  todayStr: string;
  completionLookup: Set<string>;
  toasts: ToastMessage[];
  showToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  addHabit: (input: HabitInput) => Habit;
  updateHabit: (id: string, input: Partial<HabitInput>) => void;
  deleteHabit: (id: string) => void;
  toggleCompletion: (habitId: string, dateStr: string) => boolean;
  addCategory: (name: string, color: string) => Category;
  updateCategory: (id: string, updates: { name?: string; color?: string }) => void;
  deleteCategory: (id: string, reassignToCategoryId?: string) => boolean;
  updateSettings: (updates: Partial<UserSettings>) => void;
  exportData: () => void;
  importData: (rawJson: unknown) => { success: boolean; error?: string };
  resetAllData: () => void;
  loadSampleData: () => void;
  clearSampleData: () => void;
}

const HabitContext = createContext<HabitContextValue | null>(null);

export const HabitProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [todayStr, setTodayStr] = useState<string>(() => getTodayStr());

  // Refresh todayStr if date rolls over while tab stays open
  useEffect(() => {
    const interval = window.setInterval(() => {
      const current = getTodayStr();
      setTodayStr((prev) => (prev !== current ? current : prev));
    }, 30_000);
    return () => window.clearInterval(interval);
  }, []);

  // Apply theme preference to <html>
  useEffect(() => {
    const root = document.documentElement;
    const applyTheme = () => {
      const pref = data.settings.theme;
      const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldDark = pref === 'dark' || (pref === 'system' && systemDark);
      root.classList.toggle('dark', shouldDark);
    };

    applyTheme();
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = () => {
      if (data.settings.theme === 'system') applyTheme();
    };
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, [data.settings.theme]);

  // Persist to LocalStorage on every change
  useEffect(() => {
    saveAppData(data);
  }, [data]);

  // Cross-tab synchronization
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        setData(loadAppData());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = generateId('toast');
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 3600);
    },
    [dismissToast]
  );

  const completionLookup = useMemo(
    () => buildCompletionLookup(data.completions),
    [data.completions]
  );

  const addHabit = useCallback(
    (input: HabitInput): Habit => {
      const now = new Date().toISOString();
      const newHabit: Habit = {
        id: generateId('habit'),
        name: input.name.trim(),
        description: input.description.trim(),
        categoryId: input.categoryId,
        icon: input.icon || '✓',
        goalType: input.goalType,
        weeklyTarget: input.goalType === 'weekly' ? Math.min(7, Math.max(1, input.weeklyTarget)) : 7,
        preferredDays:
          input.goalType === 'daily' && input.preferredDays.length === 0
            ? [0, 1, 2, 3, 4, 5, 6]
            : input.preferredDays,
        startDate: input.startDate || todayStr,
        createdAt: now,
        updatedAt: now,
        isArchived: false,
      };

      setData((prev) => ({
        ...prev,
        habits: [newHabit, ...prev.habits],
      }));

      showToast({
        title: 'Habit created',
        description: `"${newHabit.name}" added to your routine.`,
        variant: 'success',
      });

      return newHabit;
    },
    [todayStr, showToast]
  );

  const updateHabit = useCallback(
    (id: string, input: Partial<HabitInput>) => {
      setData((prev) => ({
        ...prev,
        habits: prev.habits.map((h) => {
          if (h.id !== id) return h;
          const nextGoalType = input.goalType ?? h.goalType;
          const nextTarget =
            nextGoalType === 'weekly'
              ? Math.min(7, Math.max(1, input.weeklyTarget ?? h.weeklyTarget))
              : 7;
          const nextDays = input.preferredDays ?? h.preferredDays;
          return {
            ...h,
            name: input.name !== undefined ? input.name.trim() : h.name,
            description: input.description !== undefined ? input.description.trim() : h.description,
            categoryId: input.categoryId ?? h.categoryId,
            icon: input.icon ?? h.icon,
            goalType: nextGoalType,
            weeklyTarget: nextTarget,
            preferredDays:
              nextGoalType === 'daily' && nextDays.length === 0
                ? [0, 1, 2, 3, 4, 5, 6]
                : nextDays,
            startDate: input.startDate ?? h.startDate,
            updatedAt: new Date().toISOString(),
          };
        }),
      }));

      showToast({
        title: 'Habit updated',
        description: 'Changes saved while preserving completion history.',
        variant: 'info',
      });
    },
    [showToast]
  );

  const deleteHabit = useCallback(
    (id: string) => {
      let deletedName = '';
      setData((prev) => {
        const target = prev.habits.find((h) => h.id === id);
        deletedName = target?.name ?? 'Habit';
        return {
          ...prev,
          habits: prev.habits.filter((h) => h.id !== id),
          completions: prev.completions.filter((c) => c.habitId !== id),
        };
      });

      showToast({
        title: 'Habit deleted',
        description: `"${deletedName}" was removed.`,
        variant: 'info',
      });
    },
    [showToast]
  );

  const toggleCompletion = useCallback(
    (habitId: string, dateStr: string): boolean => {
      if (dateStr > todayStr) {
        showToast({
          title: 'Future date locked',
          description: 'You can only log completions for today or past dates.',
          variant: 'warning',
        });
        return false;
      }

      let wasAdded = false;
      setData((prev) => {
        const exists = prev.completions.some(
          (c) => c.habitId === habitId && c.date === dateStr
        );
        if (exists) {
          wasAdded = false;
          return {
            ...prev,
            completions: prev.completions.filter(
              (c) => !(c.habitId === habitId && c.date === dateStr)
            ),
          };
        }

        wasAdded = true;
        const record: CompletionRecord = {
          id: generateId('comp'),
          habitId,
          date: dateStr,
          completedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          completions: [...prev.completions, record],
        };
      });

      return wasAdded;
    },
    [todayStr, showToast]
  );

  const addCategory = useCallback(
    (name: string, color: string): Category => {
      const cat: Category = {
        id: generateId('cat'),
        name: name.trim(),
        color,
        isDefault: false,
      };
      setData((prev) => ({
        ...prev,
        categories: [...prev.categories, cat],
      }));
      showToast({
        title: 'Category added',
        description: `"${cat.name}" is now available.`,
        variant: 'success',
      });
      return cat;
    },
    [showToast]
  );

  const updateCategory = useCallback(
    (id: string, updates: { name?: string; color?: string }) => {
      setData((prev) => ({
        ...prev,
        categories: prev.categories.map((c) =>
          c.id === id
            ? {
                ...c,
                name: updates.name !== undefined ? updates.name.trim() || c.name : c.name,
                color: updates.color ?? c.color,
              }
            : c
        ),
      }));
      showToast({
        title: 'Category updated',
        variant: 'info',
      });
    },
    [showToast]
  );

  const deleteCategory = useCallback(
    (id: string, reassignToCategoryId?: string): boolean => {
      const inUse = data.habits.some((h) => h.categoryId === id);
      if (inUse && !reassignToCategoryId) {
        showToast({
          title: 'Category in use',
          description: 'Select a fallback category to reassign affected habits first.',
          variant: 'warning',
        });
        return false;
      }

      setData((prev) => ({
        ...prev,
        habits: reassignToCategoryId
          ? prev.habits.map((h) =>
              h.categoryId === id ? { ...h, categoryId: reassignToCategoryId } : h
            )
          : prev.habits,
        categories: prev.categories.filter((c) => c.id !== id),
      }));

      showToast({
        title: 'Category deleted',
        variant: 'info',
      });
      return true;
    },
    [data.habits, showToast]
  );

  const updateSettings = useCallback((updates: Partial<UserSettings>) => {
    setData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...updates,
      },
    }));
  }, []);

  const exportData = useCallback(() => {
    const payload = JSON.stringify(data, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `habitgrid-backup-${todayStr}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast({
      title: 'Data exported',
      description: `Saved habitgrid-backup-${todayStr}.json`,
      variant: 'success',
    });
  }, [data, todayStr, showToast]);

  const importData = useCallback(
    (rawJson: unknown): { success: boolean; error?: string } => {
      const result = validateImportedData(rawJson);
      if (!result.valid || !result.data) {
        return { success: false, error: result.error || 'Invalid backup format.' };
      }

      setData({ ...result.data, isSampleMode: false });
      showToast({
        title: 'Data imported',
        description: `Restored ${result.data.habits.length} habits and ${result.data.completions.length} records.`,
        variant: 'success',
      });
      return { success: true };
    },
    [showToast]
  );

  const resetAllData = useCallback(() => {
    clearAppData();
    setData(createInitialAppData());
    showToast({
      title: 'Application reset',
      description: 'All local habits and history have been cleared.',
      variant: 'info',
    });
  }, [showToast]);

  const loadSampleData = useCallback(() => {
    setData((prev) => createSampleDataset(prev.settings));
    showToast({
      title: 'Sample routine loaded',
      description: 'Explore HABITGRID with sample data. You can clear it anytime.',
      variant: 'info',
    });
  }, [showToast]);

  const clearSampleData = useCallback(() => {
    setData((prev) => ({
      ...createInitialAppData(),
      settings: prev.settings,
    }));
    showToast({
      title: 'Sample data cleared',
      description: 'Your workspace is ready for your own habits.',
      variant: 'info',
    });
  }, [showToast]);

  const value: HabitContextValue = {
    data,
    todayStr,
    completionLookup,
    toasts,
    showToast,
    dismissToast,
    addHabit,
    updateHabit,
    deleteHabit,
    toggleCompletion,
    addCategory,
    updateCategory,
    deleteCategory,
    updateSettings,
    exportData,
    importData,
    resetAllData,
    loadSampleData,
    clearSampleData,
  };

  return <HabitContext.Provider value={value}>{children}</HabitContext.Provider>;
};

export function useHabits(): HabitContextValue {
  const ctx = useContext(HabitContext);
  if (!ctx) {
    throw new Error('useHabits must be used within HabitProvider');
  }
  return ctx;
}
