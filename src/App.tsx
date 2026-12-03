import React, { useState } from 'react';
import { CalendarView } from './components/CalendarView';
import { ConfirmationDialog } from './components/ConfirmationDialog';
import { ContributionHeatmap } from './components/ContributionHeatmap';
import { DashboardView } from './components/DashboardView';
import { HabitFormModal } from './components/HabitFormModal';
import { HabitsView } from './components/HabitsView';
import { Header } from './components/Header';
import { HistoryPanel } from './components/HistoryPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { Sidebar } from './components/Sidebar';
import { StatisticsView } from './components/StatisticsView';
import { ToastNotification } from './components/ToastNotification';
import { HabitProvider, useHabits } from './context/HabitContext';
import { Habit, NavSection } from './types/habit';

const HabitGridShell: React.FC = () => {
  const { deleteHabit } = useHabits();
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [habitModalOpen, setHabitModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [habitToDelete, setHabitToDelete] = useState<Habit | null>(null);

  const openAddHabit = () => {
    setEditingHabit(null);
    setHabitModalOpen(true);
  };

  const openEditHabit = (habit: Habit) => {
    setEditingHabit(habit);
    setHabitModalOpen(true);
  };

  const handleConfirmDelete = () => {
    if (!habitToDelete) return;
    deleteHabit(habitToDelete.id);
    setHabitToDelete(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div
        className={`flex flex-col min-h-screen transition-[padding-left] duration-200 ${
          sidebarCollapsed ? 'lg:pl-[72px]' : 'lg:pl-64'
        }`}
      >
        <Header
          activeSection={activeSection}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenAddHabit={openAddHabit}
          onNavigate={setActiveSection}
        />

        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {activeSection === 'dashboard' && (
            <DashboardView
              searchQuery={searchQuery}
              onOpenAddHabit={openAddHabit}
              onEditHabit={openEditHabit}
              onRequestDeleteHabit={setHabitToDelete}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === 'habits' && (
            <HabitsView
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onOpenAddHabit={openAddHabit}
              onEditHabit={openEditHabit}
              onRequestDeleteHabit={setHabitToDelete}
            />
          )}

          {activeSection === 'calendar' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                  Calendar
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  Browse monthly completion progress and inspect or update past days.
                </p>
              </div>
              <CalendarView />
            </div>
          )}

          {activeSection === 'heatmap' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                  Activity Heatmap
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  Visualize your full-year consistency intensity across every calendar day.
                </p>
              </div>
              <ContributionHeatmap />
            </div>
          )}

          {activeSection === 'history' && <HistoryPanel />}
          {activeSection === 'statistics' && <StatisticsView />}
          {activeSection === 'settings' && <SettingsPanel />}
        </main>
      </div>

      <HabitFormModal
        isOpen={habitModalOpen}
        editingHabit={editingHabit}
        onClose={() => {
          setHabitModalOpen(false);
          setEditingHabit(null);
        }}
      />

      <ConfirmationDialog
        isOpen={Boolean(habitToDelete)}
        title="Delete Habit?"
        message={
          habitToDelete
            ? `Are you sure you want to delete "${habitToDelete.name}"? This will remove the habit and its completion records from your dashboard and analytics.`
            : ''
        }
        confirmLabel="Delete Habit"
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setHabitToDelete(null)}
      />

      <ToastNotification />
    </div>
  );
};

export default function App() {
  return (
    <HabitProvider>
      <HabitGridShell />
    </HabitProvider>
  );
}
