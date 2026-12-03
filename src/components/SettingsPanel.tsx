import React, { useRef, useState } from 'react';
import {
  Download,
  Monitor,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
  Upload,
} from 'lucide-react';
import { useHabits } from '../context/HabitContext';
import {
  DateFormatPreference,
  ThemePreference,
  WeekStartPreference,
} from '../types/habit';
import { validateImportedData } from '../utils/storage';
import { CategoryManager } from './CategoryManager';
import { ConfirmationDialog } from './ConfirmationDialog';

export const SettingsPanel: React.FC = () => {
  const {
    data,
    updateSettings,
    exportData,
    importData,
    resetAllData,
    loadSampleData,
    clearSampleData,
    showToast,
  } = useHabits();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [pendingImport, setPendingImport] = useState<{
    raw: unknown;
    habitCount: number;
    completionCount: number;
  } | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const validation = validateImportedData(parsed);
        if (!validation.valid || !validation.data) {
          showToast({
            title: 'Invalid backup file',
            description: validation.error || 'Could not validate JSON structure.',
            variant: 'error',
          });
          return;
        }
        setPendingImport({
          raw: parsed,
          habitCount: validation.data.habits.length,
          completionCount: validation.data.completions.length,
        });
      } catch {
        showToast({
          title: 'Import failed',
          description: 'The selected file is not valid JSON.',
          variant: 'error',
        });
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  const confirmImport = () => {
    if (!pendingImport) return;
    const res = importData(pendingImport.raw);
    if (!res.success) {
      showToast({
        title: 'Import failed',
        description: res.error,
        variant: 'error',
      });
    }
    setPendingImport(null);
  };

  const themeOptions: {
    id: ThemePreference;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'light', label: 'Light', icon: Sun },
    { id: 'dark', label: 'Dark', icon: Moon },
    { id: 'system', label: 'System', icon: Monitor },
  ];

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
          Settings
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Customize appearance, calendar preferences, categories, and local backup data.
        </p>
      </div>

      {/* Appearance & Preferences */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6">
        <div className="pb-3 border-b border-slate-200 dark:border-slate-800">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            Appearance & Preferences
          </h3>
        </div>

        {/* Display Name */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
          <div>
            <label
              htmlFor="settings-username"
              className="text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Display Name
            </label>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Shown in your dashboard greeting.
            </p>
          </div>
          <div className="sm:col-span-2">
            <input
              id="settings-username"
              type="text"
              value={data.settings.userName}
              placeholder="Enter your name (optional)"
              maxLength={40}
              onChange={(e) => updateSettings({ userName: e.target.value })}
              className="w-full max-w-sm px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
          </div>
        </div>

        {/* Theme */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
          <div>
            <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
              Theme
            </span>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Choose light, dark, or match OS preference.
            </p>
          </div>
          <div className="sm:col-span-2 flex flex-wrap gap-2">
            {themeOptions.map((opt) => {
              const Icon = opt.icon;
              const active = data.settings.theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateSettings({ theme: opt.id })}
                  className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border transition-colors ${
                    active
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Week Start */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
          <div>
            <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
              Week Starts On
            </span>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Applies to calendar grid and weekly chart layout.
            </p>
          </div>
          <div className="sm:col-span-2 flex gap-2">
            {(['monday', 'sunday'] as WeekStartPreference[]).map((ws) => (
              <button
                key={ws}
                type="button"
                onClick={() => updateSettings({ weekStart: ws })}
                className={`px-4 py-2 text-sm font-medium rounded-lg border capitalize transition-colors ${
                  data.settings.weekStart === ws
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {ws}
              </button>
            ))}
          </div>
        </div>

        {/* Date Format */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
          <div>
            <label
              htmlFor="settings-dateformat"
              className="text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Date Format
            </label>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Display format for headers and history logs.
            </p>
          </div>
          <div className="sm:col-span-2">
            <select
              id="settings-dateformat"
              value={data.settings.dateFormat}
              onChange={(e) =>
                updateSettings({ dateFormat: e.target.value as DateFormatPreference })
              }
              className="w-full max-w-xs px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            >
              <option value="MMM d, yyyy">Dec 2, 2026</option>
              <option value="yyyy-MM-dd">2026-12-02</option>
              <option value="dd/MM/yyyy">02/12/2026</option>
              <option value="MM/dd/yyyy">12/02/2026</option>
            </select>
          </div>
        </div>

        {/* Toggles */}
        <div className="pt-2 space-y-4">
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Motivational Message
              </span>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Show a short daily focus prompt beneath the header greeting.
              </p>
            </div>
            <input
              type="checkbox"
              checked={data.settings.motivationalMessages}
              onChange={(e) => updateSettings({ motivationalMessages: e.target.checked })}
              className="w-4 h-4 accent-indigo-600 rounded"
            />
          </label>

          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Compact Habit Rows
              </span>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Use tighter vertical padding for higher list density.
              </p>
            </div>
            <input
              type="checkbox"
              checked={data.settings.compactLayout}
              onChange={(e) => updateSettings({ compactLayout: e.target.checked })}
              className="w-4 h-4 accent-indigo-600 rounded"
            />
          </label>
        </div>
      </section>

      {/* Category Manager */}
      <CategoryManager />

      {/* Data Management */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="pb-3 border-b border-slate-200 dark:border-slate-800">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            Data Management
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            All data is stored locally in your browser. Export backups anytime as JSON.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={exportData}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Download className="w-4 h-4" />
            Export Data (JSON)
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileSelect}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Upload className="w-4 h-4" />
            Import Data (JSON)
          </button>

          {data.isSampleMode ? (
            <button
              type="button"
              onClick={clearSampleData}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              Clear Sample Data
            </button>
          ) : (
            <button
              type="button"
              onClick={loadSampleData}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              Load Sample Data
            </button>
          )}

          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Reset Application
          </button>
        </div>
      </section>

      <ConfirmationDialog
        isOpen={confirmResetOpen}
        title="Reset All Application Data?"
        message="This will permanently erase all habits, custom categories, completion history, and preferences from LocalStorage. This action cannot be undone."
        confirmLabel="Reset Everything"
        destructive
        onConfirm={() => {
          resetAllData();
          setConfirmResetOpen(false);
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />

      <ConfirmationDialog
        isOpen={Boolean(pendingImport)}
        title="Replace Existing Data?"
        message={
          pendingImport
            ? `Importing this backup will replace your current workspace with ${pendingImport.habitCount} habits and ${pendingImport.completionCount} completion records.`
            : ''
        }
        confirmLabel="Import & Replace"
        onConfirm={confirmImport}
        onCancel={() => setPendingImport(null)}
      />
    </div>
  );
};
