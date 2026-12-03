import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Check, Menu, Plus, Search, User, X } from 'lucide-react';
import { useHabits } from '../context/HabitContext';
import { NavSection } from '../types/habit';
import { formatDisplayDate, getGreeting } from '../utils/dateUtils';
import { evaluateDay, getDailyMotivationalMessage } from '../utils/habitEngine';

interface HeaderProps {
  activeSection: NavSection;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onOpenMobileMenu: () => void;
  onOpenAddHabit: () => void;
  onNavigate: (section: NavSection) => void;
}

const SECTION_TITLES: Record<NavSection, string> = {
  dashboard: 'Dashboard',
  habits: 'My Habits',
  calendar: 'Calendar',
  heatmap: 'Activity Heatmap',
  history: 'Habit History',
  statistics: 'Statistics',
  settings: 'Settings',
};

export const Header: React.FC<HeaderProps> = ({
  activeSection,
  searchQuery,
  onSearchChange,
  onOpenMobileMenu,
  onOpenAddHabit,
  onNavigate,
}) => {
  const { data, todayStr, completionLookup, toggleCompletion } = useHabits();
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);

  const greeting = getGreeting();
  const formattedToday = formatDisplayDate(todayStr, data.settings.dateFormat);
  const motivationalText = getDailyMotivationalMessage(todayStr);

  const todayEval = useMemo(
    () => evaluateDay(todayStr, data.habits, completionLookup, todayStr),
    [todayStr, data.habits, completionLookup]
  );

  const pendingDailyHabits = useMemo(
    () =>
      todayEval.scheduledDailyHabits.filter(
        (h) => !todayEval.completedHabitIds.has(h.id)
      ),
    [todayEval]
  );

  useEffect(() => {
    if (!notifOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [notifOpen]);

  const handleSearchInput = (value: string) => {
    onSearchChange(value);
    if (value.trim() && activeSection !== 'habits' && activeSection !== 'dashboard') {
      onNavigate('habits');
    }
  };

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm">
      <div className="px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{SECTION_TITLES[activeSection]}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-mono">{formattedToday}</span>
            </div>
            <h1 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 truncate">
              {data.settings.userName.trim()
                ? `${greeting}, ${data.settings.userName.trim()}`
                : greeting}
            </h1>
            {data.settings.motivationalMessages && (
              <p className="hidden sm:block text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {motivationalText}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          {/* Quick Search */}
          <div className="relative hidden md:block w-52 lg:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchInput(e.target.value)}
              placeholder="Search habits..."
              aria-label="Search habits"
              className="w-full pl-9 pr-8 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Pending Today Reminder Popover */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label="View today's remaining habits"
              aria-expanded={notifOpen}
              className="relative p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Bell className="w-4 h-4" />
              {pendingDailyHabits.length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-md bg-indigo-600 text-white text-[11px] font-mono font-semibold flex items-center justify-center tabular-nums">
                  {pendingDailyHabits.length}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl p-4 z-40">
                <div className="flex items-center justify-between pb-2.5 border-b border-slate-200 dark:border-slate-800">
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Today’s Remaining Habits
                  </span>
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {pendingDailyHabits.length} left
                  </span>
                </div>

                {pendingDailyHabits.length === 0 ? (
                  <p className="py-4 text-xs text-slate-600 dark:text-slate-400">
                    {todayEval.scheduledDailyHabits.length === 0
                      ? 'No daily habits scheduled for today.'
                      : 'All scheduled daily habits are complete for today.'}
                  </p>
                ) : (
                  <ul className="mt-2 space-y-1.5 max-h-60 overflow-y-auto">
                    {pendingDailyHabits.map((habit) => (
                      <li
                        key={habit.id}
                        className="flex items-center justify-between gap-2 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70"
                      >
                        <span className="flex items-center gap-2 text-sm text-slate-800 dark:text-slate-200 truncate">
                          <span>{habit.icon}</span>
                          <span className="truncate">{habit.name}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleCompletion(habit.id, todayStr)}
                          className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-colors shrink-0"
                          title="Mark completed"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    onNavigate('dashboard');
                  }}
                  className="mt-3 w-full py-2 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 rounded-lg transition-colors"
                >
                  Open Today’s Dashboard
                </button>
              </div>
            )}
          </div>

          {/* Primary CTA */}
          <button
            type="button"
            onClick={onOpenAddHabit}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Habit</span>
          </button>

          {/* Profile / Settings Shortcut */}
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            title="Profile & Settings"
            aria-label="Profile and Settings"
            className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden shrink-0 bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700/70 transition-colors focus-visible:outline-2 focus-visible:outline-indigo-600"
          >
            {data.settings.userName.trim() ? (
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                {data.settings.userName
                  .trim()
                  .split(/\s+/)
                  .map((part) => part[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </span>
            ) : (
              <User className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
