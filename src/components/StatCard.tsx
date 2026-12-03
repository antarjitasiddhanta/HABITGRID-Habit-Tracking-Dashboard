import React from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  sublabel: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: 'indigo' | 'emerald' | 'amber' | 'slate';
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  sublabel,
  icon: Icon,
  tone = 'indigo',
}) => {
  const iconToneClass =
    tone === 'emerald'
      ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400'
      : tone === 'amber'
        ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400'
        : tone === 'slate'
          ? 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
          : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400';

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
          {label}
        </span>
        <div className={`p-2 rounded-lg shrink-0 ${iconToneClass}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>

      <div>
        <div className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
          {value}
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {sublabel}
        </p>
      </div>
    </div>
  );
};
