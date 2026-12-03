import {
  AppData,
  Category,
  CompletionRecord,
  Habit,
  UserSettings,
} from '../types/habit';
import { addDays, getDayOfWeek, getTodayStr, isValidIsoDate } from './dateUtils';

export const STORAGE_KEY = 'habitgrid_data_v1';

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat-health', name: 'Health', color: '#16A34A', isDefault: true },
  { id: 'cat-fitness', name: 'Fitness', color: '#EA580C', isDefault: true },
  { id: 'cat-study', name: 'Study', color: '#2563EB', isDefault: true },
  { id: 'cat-productivity', name: 'Productivity', color: '#4F46E5', isDefault: true },
  { id: 'cat-growth', name: 'Personal Growth', color: '#9333EA', isDefault: true },
  { id: 'cat-mindfulness', name: 'Mindfulness', color: '#0D9488', isDefault: true },
  { id: 'cat-lifestyle', name: 'Lifestyle', color: '#D97706', isDefault: true },
];

export const DEFAULT_SETTINGS: UserSettings = {
  theme: 'system',
  weekStart: 'monday',
  dateFormat: 'MMM d, yyyy',
  motivationalMessages: true,
  compactLayout: false,
  userName: '',
};

export function createInitialAppData(): AppData {
  return {
    version: 1,
    habits: [],
    categories: [...DEFAULT_CATEGORIES],
    completions: [],
    settings: { ...DEFAULT_SETTINGS },
    isSampleMode: false,
  };
}

export function generateId(prefix: string = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function dedupeCompletions(records: CompletionRecord[]): CompletionRecord[] {
  const seen = new Set<string>();
  const result: CompletionRecord[] = [];
  for (const rec of records) {
    const key = `${rec.habitId}::${rec.date}`;
    if (!seen.has(key)) {
      seen.add(key);
      result.push(rec);
    }
  }
  return result;
}

export function loadAppData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createInitialAppData();
    }
    const parsed = JSON.parse(raw);
    const validation = validateImportedData(parsed);
    if (validation.valid && validation.data) {
      return validation.data;
    }
    return createInitialAppData();
  } catch {
    return createInitialAppData();
  }
}

export function saveAppData(data: AppData): boolean {
  try {
    const cleanData: AppData = {
      ...data,
      completions: dedupeCompletions(data.completions),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cleanData));
    return true;
  } catch {
    return false;
  }
}

export function clearAppData(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage quota/access errors
  }
}

export function validateImportedData(raw: unknown): {
  valid: boolean;
  data?: AppData;
  error?: string;
} {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'File does not contain a valid JSON object.' };
  }

  const obj = raw as Record<string, unknown>;

  if (!Array.isArray(obj.habits)) {
    return { valid: false, error: 'Missing or invalid "habits" list.' };
  }
  if (!Array.isArray(obj.categories)) {
    return { valid: false, error: 'Missing or invalid "categories" list.' };
  }
  if (!Array.isArray(obj.completions)) {
    return { valid: false, error: 'Missing or invalid "completions" list.' };
  }

  const categories: Category[] = [];
  for (const c of obj.categories) {
    if (!c || typeof c !== 'object') continue;
    const cat = c as Record<string, unknown>;
    if (typeof cat.id === 'string' && typeof cat.name === 'string' && typeof cat.color === 'string') {
      categories.push({
        id: cat.id,
        name: cat.name.trim() || 'Category',
        color: cat.color,
        isDefault: Boolean(cat.isDefault),
      });
    }
  }

  const finalCategories = categories.length > 0 ? categories : [...DEFAULT_CATEGORIES];
  const categoryIds = new Set(finalCategories.map((c) => c.id));

  const habits: Habit[] = [];
  for (const h of obj.habits) {
    if (!h || typeof h !== 'object') continue;
    const hab = h as Record<string, unknown>;
    if (typeof hab.id !== 'string' || typeof hab.name !== 'string' || !hab.name.trim()) {
      continue;
    }
    const goalType = hab.goalType === 'weekly' ? 'weekly' : 'daily';
    const weeklyTargetRaw = Number(hab.weeklyTarget);
    const weeklyTarget =
      Number.isFinite(weeklyTargetRaw) && weeklyTargetRaw >= 1 && weeklyTargetRaw <= 7
        ? Math.round(weeklyTargetRaw)
        : goalType === 'weekly'
          ? 3
          : 7;
    const preferredDays = Array.isArray(hab.preferredDays)
      ? hab.preferredDays
          .map(Number)
          .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
      : [0, 1, 2, 3, 4, 5, 6];
    const startDate =
      typeof hab.startDate === 'string' && isValidIsoDate(hab.startDate)
        ? hab.startDate
        : getTodayStr();

    habits.push({
      id: hab.id,
      name: hab.name.trim(),
      description: typeof hab.description === 'string' ? hab.description : '',
      categoryId:
        typeof hab.categoryId === 'string' && categoryIds.has(hab.categoryId)
          ? hab.categoryId
          : finalCategories[0].id,
      icon: typeof hab.icon === 'string' && hab.icon ? hab.icon : '✓',
      goalType,
      weeklyTarget,
      preferredDays: preferredDays.length > 0 ? Array.from(new Set(preferredDays)) : [0, 1, 2, 3, 4, 5, 6],
      startDate,
      createdAt: typeof hab.createdAt === 'string' ? hab.createdAt : new Date().toISOString(),
      updatedAt: typeof hab.updatedAt === 'string' ? hab.updatedAt : new Date().toISOString(),
      isArchived: Boolean(hab.isArchived),
    });
  }

  const completions: CompletionRecord[] = [];
  for (const r of obj.completions) {
    if (!r || typeof r !== 'object') continue;
    const rec = r as Record<string, unknown>;
    if (
      typeof rec.id === 'string' &&
      typeof rec.habitId === 'string' &&
      typeof rec.date === 'string' &&
      isValidIsoDate(rec.date)
    ) {
      completions.push({
        id: rec.id,
        habitId: rec.habitId,
        date: rec.date,
        completedAt: typeof rec.completedAt === 'string' ? rec.completedAt : new Date().toISOString(),
      });
    }
  }

  const rawSettings = (obj.settings && typeof obj.settings === 'object' ? obj.settings : {}) as Record<
    string,
    unknown
  >;

  const settings: UserSettings = {
    theme:
      rawSettings.theme === 'light' || rawSettings.theme === 'dark' || rawSettings.theme === 'system'
        ? rawSettings.theme
        : DEFAULT_SETTINGS.theme,
    weekStart:
      rawSettings.weekStart === 'sunday' || rawSettings.weekStart === 'monday'
        ? rawSettings.weekStart
        : DEFAULT_SETTINGS.weekStart,
    dateFormat:
      rawSettings.dateFormat === 'MMM d, yyyy' ||
      rawSettings.dateFormat === 'yyyy-MM-dd' ||
      rawSettings.dateFormat === 'dd/MM/yyyy' ||
      rawSettings.dateFormat === 'MM/dd/yyyy'
        ? rawSettings.dateFormat
        : DEFAULT_SETTINGS.dateFormat,
    motivationalMessages:
      typeof rawSettings.motivationalMessages === 'boolean'
        ? rawSettings.motivationalMessages
        : DEFAULT_SETTINGS.motivationalMessages,
    compactLayout:
      typeof rawSettings.compactLayout === 'boolean'
        ? rawSettings.compactLayout
        : DEFAULT_SETTINGS.compactLayout,
    userName:
      typeof rawSettings.userName === 'string' &&
      rawSettings.userName.trim() &&
      !(habits.length === 0 && completions.length === 0 && rawSettings.userName.trim() === 'Alex Morgan')
        ? rawSettings.userName.trim()
        : DEFAULT_SETTINGS.userName,
  };

  return {
    valid: true,
    data: {
      version: 1,
      habits,
      categories: finalCategories,
      completions: dedupeCompletions(completions),
      settings,
      isSampleMode: Boolean(obj.isSampleMode),
    },
  };
}

/**
 * Deterministic sample dataset generator for explicit Sample Mode exploration.
 * Never auto-inserted without user consent.
 */
export function createSampleDataset(currentSettings?: UserSettings): AppData {
  const today = getTodayStr();
  const start90 = addDays(today, -90);
  const nowIso = new Date().toISOString();

  const sampleHabits: Habit[] = [
    {
      id: 'sample-habit-1',
      name: 'Morning Hydration (500ml)',
      description: 'Drink a full glass of water before coffee.',
      categoryId: 'cat-health',
      icon: '💧',
      goalType: 'daily',
      weeklyTarget: 7,
      preferredDays: [0, 1, 2, 3, 4, 5, 6],
      startDate: start90,
      createdAt: nowIso,
      updatedAt: nowIso,
      isArchived: false,
    },
    {
      id: 'sample-habit-2',
      name: 'Deep Work Block (90 min)',
      description: 'Focused execution on highest-priority project with notifications off.',
      categoryId: 'cat-productivity',
      icon: '🎯',
      goalType: 'daily',
      weeklyTarget: 5,
      preferredDays: [1, 2, 3, 4, 5],
      startDate: start90,
      createdAt: nowIso,
      updatedAt: nowIso,
      isArchived: false,
    },
    {
      id: 'sample-habit-3',
      name: 'Strength & Mobility Training',
      description: '45-minute resistance workout or zone-2 run.',
      categoryId: 'cat-fitness',
      icon: '🏋️',
      goalType: 'weekly',
      weeklyTarget: 4,
      preferredDays: [],
      startDate: start90,
      createdAt: nowIso,
      updatedAt: nowIso,
      isArchived: false,
    },
    {
      id: 'sample-habit-4',
      name: 'Read 20 Pages',
      description: 'Non-fiction or technical literature before bed.',
      categoryId: 'cat-study',
      icon: '📚',
      goalType: 'daily',
      weeklyTarget: 7,
      preferredDays: [0, 1, 2, 3, 4, 5, 6],
      startDate: addDays(today, -60),
      createdAt: nowIso,
      updatedAt: nowIso,
      isArchived: false,
    },
    {
      id: 'sample-habit-5',
      name: 'Mindful Breathwork (10 min)',
      description: 'Box breathing or quiet meditation session.',
      categoryId: 'cat-mindfulness',
      icon: '🧘',
      goalType: 'weekly',
      weeklyTarget: 5,
      preferredDays: [],
      startDate: addDays(today, -45),
      createdAt: nowIso,
      updatedAt: nowIso,
      isArchived: false,
    },
  ];

  const completions: CompletionRecord[] = [];
  // Deterministic pattern over past 90 days up to yesterday (leave today partially done)
  for (let offset = 90; offset >= 1; offset--) {
    const date = addDays(today, -offset);
    const dow = getDayOfWeek(date);
    const seed = offset * 13 + dow * 7;

    // Habit 1: daily (~85% consistency, last 6 days streak)
    if (offset <= 6 || seed % 7 !== 0) {
      completions.push({
        id: `sample-comp-1-${date}`,
        habitId: 'sample-habit-1',
        date,
        completedAt: `${date}T08:15:00.000Z`,
      });
    }

    // Habit 2: Mon-Fri (~82% consistency, recent days solid)
    if ([1, 2, 3, 4, 5].includes(dow) && (offset <= 8 || seed % 6 !== 0)) {
      completions.push({
        id: `sample-comp-2-${date}`,
        habitId: 'sample-habit-2',
        date,
        completedAt: `${date}T10:30:00.000Z`,
      });
    }

    // Habit 3: Weekly 4x (Mon, Wed, Fri, Sat)
    if ([1, 3, 5, 6].includes(dow) && (offset <= 14 || seed % 5 !== 0)) {
      completions.push({
        id: `sample-comp-3-${date}`,
        habitId: 'sample-habit-3',
        date,
        completedAt: `${date}T17:45:00.000Z`,
      });
    }

    // Habit 4: started 60 days ago
    if (offset <= 60 && (offset <= 6 || seed % 5 !== 0)) {
      completions.push({
        id: `sample-comp-4-${date}`,
        habitId: 'sample-habit-4',
        date,
        completedAt: `${date}T21:30:00.000Z`,
      });
    }

    // Habit 5: started 45 days ago, ~5x/week
    if (offset <= 45 && dow !== 0 && dow !== 4 && seed % 9 !== 0) {
      completions.push({
        id: `sample-comp-5-${date}`,
        habitId: 'sample-habit-5',
        date,
        completedAt: `${date}T07:30:00.000Z`,
      });
    }
  }

  // Mark one habit done today so the user sees immediate active state + remaining habits to check off
  completions.push({
    id: `sample-comp-1-${today}`,
    habitId: 'sample-habit-1',
    date: today,
    completedAt: new Date().toISOString(),
  });

  return {
    version: 1,
    habits: sampleHabits,
    categories: [...DEFAULT_CATEGORIES],
    completions,
    settings: currentSettings ? { ...currentSettings } : { ...DEFAULT_SETTINGS },
    isSampleMode: true,
  };
}
