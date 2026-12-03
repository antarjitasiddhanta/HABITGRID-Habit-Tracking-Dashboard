import React from 'react';

interface ProgressBarProps {
  percentage: number;
  colorClass?: string;
  heightClass?: string;
  ariaLabel?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  percentage,
  colorClass = 'bg-emerald-600 dark:bg-emerald-500',
  heightClass = 'h-2',
  ariaLabel = 'Progress',
}) => {
  const clamped = Math.max(0, Math.min(100, percentage));

  return (
    <div
      role="progressbar"
      aria-label={ariaLabel}
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden ${heightClass}`}
    >
      <div
        className={`h-full rounded-full transition-all duration-300 ease-out ${colorClass}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
};
