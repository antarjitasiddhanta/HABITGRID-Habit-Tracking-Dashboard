import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useHabits } from '../context/HabitContext';
import { HeatmapDay, HeatmapIntensityLevel } from '../types/habit';
import { formatFullDate, getMonthShortName, isLeapYear } from '../utils/dateUtils';
import { buildYearHeatmap } from '../utils/habitEngine';
import { DayDetailModal } from './DayDetailModal';

interface ContributionHeatmapProps {
  compactHeader?: boolean;
}

const CELL_COLORS: Record<HeatmapIntensityLevel, string> = {
  [-2]: 'bg-slate-50 dark:bg-slate-900/40 border border-dashed border-slate-200 dark:border-slate-800/80',
  [-1]: 'bg-slate-100 dark:bg-slate-800/40 heatmap-unscheduled border border-slate-200/70 dark:border-slate-800',
  [0]: 'bg-slate-200/90 dark:bg-slate-800 border border-slate-300/60 dark:border-slate-700/60',
  [1]: 'bg-emerald-200 dark:bg-emerald-950 border border-emerald-300/70 dark:border-emerald-900',
  [2]: 'bg-emerald-400 dark:bg-emerald-800 border border-emerald-500/60 dark:border-emerald-700',
  [3]: 'bg-emerald-500 dark:bg-emerald-600 border border-emerald-600/60 dark:border-emerald-500',
  [4]: 'bg-emerald-600 dark:bg-emerald-500 border border-emerald-700/60 dark:border-emerald-400',
};

export const ContributionHeatmap: React.FC<ContributionHeatmapProps> = ({
  compactHeader = false,
}) => {
  const { data, todayStr, completionLookup } = useHabits();
  const currentYear = Number(todayStr.slice(0, 4));
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [hovered, setHovered] = useState<{
    day: HeatmapDay;
    x: number;
    y: number;
  } | null>(null);

  const heatmap = useMemo(
    () => buildYearHeatmap(selectedYear, data.habits, completionLookup, todayStr),
    [selectedYear, data.habits, completionLookup, todayStr]
  );

  // Organize days into GitHub-style weekly columns (Sun=row 0 ... Sat=row 6)
  const { weeks, monthLabels } = useMemo(() => {
    const days = heatmap.days;
    if (days.length === 0) return { weeks: [], monthLabels: [] };

    const firstDow = days[0].dayOfWeek; // 0..6
    const padded: (HeatmapDay | null)[] = Array(firstDow).fill(null).concat(days);
    while (padded.length % 7 !== 0) {
      padded.push(null);
    }

    const weekCols: (HeatmapDay | null)[][] = [];
    for (let i = 0; i < padded.length; i += 7) {
      weekCols.push(padded.slice(i, i + 7));
    }

    // Determine column index for the 1st of each month
    const labels: { colIndex: number; label: string }[] = [];
    let lastMonth = -1;
    weekCols.forEach((col, colIdx) => {
      for (const cell of col) {
        if (!cell) continue;
        const m = Number(cell.date.slice(5, 7)) - 1;
        const dayOfMonth = Number(cell.date.slice(8, 10));
        if (m !== lastMonth && dayOfMonth <= 7) {
          labels.push({ colIndex: colIdx, label: getMonthShortName(m) });
          lastMonth = m;
          break;
        }
      }
    });

    return { weeks: weekCols, monthLabels: labels };
  }, [heatmap.days]);

  const earliestYear = useMemo(() => {
    if (data.habits.length === 0) return currentYear - 1;
    const minDate = data.habits.reduce(
      (min, h) => (h.startDate < min ? h.startDate : min),
      todayStr
    );
    return Math.min(currentYear - 1, Number(minDate.slice(0, 4)));
  }, [data.habits, currentYear, todayStr]);

  const handleMouseEnter = (e: React.MouseEvent<HTMLButtonElement>, day: HeatmapDay) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setHovered({
      day,
      x: rect.left + rect.width / 2,
      y: rect.top,
    });
  };

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h3
            className={`font-display font-bold text-slate-900 dark:text-slate-100 ${
              compactHeader ? 'text-base' : 'text-lg'
            }`}
          >
            Activity Heatmap · {selectedYear}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {heatmap.days.length} days ({isLeapYear(selectedYear) ? 'Leap year' : 'Calendar year'}) · Click any day to inspect or edit records
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
            <span>
              Active days:{' '}
              <strong className="font-mono text-slate-900 dark:text-slate-100">
                {heatmap.totalActiveDays}
              </strong>
            </span>
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
              |
            </span>
            <span>
              Completions:{' '}
              <strong className="font-mono text-slate-900 dark:text-slate-100">
                {heatmap.totalCompletions}
              </strong>
            </span>
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
              |
            </span>
            <span>
              Longest streak:{' '}
              <strong className="font-mono text-slate-900 dark:text-slate-100">
                {heatmap.longestStreakInYear}d
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSelectedYear((y) => Math.max(earliestYear - 1, y - 1))}
              aria-label="Previous year"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2.5 py-1 text-xs font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
              {selectedYear}
            </span>
            <button
              type="button"
              onClick={() => setSelectedYear((y) => Math.min(currentYear + 1, y + 1))}
              disabled={selectedYear >= currentYear + 1}
              aria-label="Next year"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {data.habits.length === 0 ? (
        <div className="py-10 text-center">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Your contribution graph will grow as you complete habits.
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Add your first habit to start tracking daily and weekly consistency across {selectedYear}.
          </p>
        </div>
      ) : (
        <div className="mt-5">
          <div className="overflow-x-auto pb-2">
            <div className="inline-block min-w-max">
              {/* Month Labels Row */}
              <div className="flex items-center mb-1.5 pl-8">
                <div
                  className="relative h-4"
                  style={{ width: `${weeks.length * 16}px` }}
                >
                  {monthLabels.map((m) => (
                    <span
                      key={`${m.label}-${m.colIndex}`}
                      style={{ left: `${m.colIndex * 16}px` }}
                      className="absolute top-0 text-[11px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap"
                    >
                      {m.label}
                    </span>
                  ))}
                </div>
              </div>

              {/* Weekday Axis + Grid */}
              <div className="flex gap-2">
                <div className="flex flex-col justify-between py-0.5 text-[11px] text-slate-400 dark:text-slate-500 w-6 shrink-0 select-none">
                  <span className="h-3 leading-3 opacity-0">Sun</span>
                  <span className="h-3 leading-3">Mon</span>
                  <span className="h-3 leading-3 opacity-0">Tue</span>
                  <span className="h-3 leading-3">Wed</span>
                  <span className="h-3 leading-3 opacity-0">Thu</span>
                  <span className="h-3 leading-3">Fri</span>
                  <span className="h-3 leading-3 opacity-0">Sat</span>
                </div>

                <div className="flex gap-1" role="grid" aria-label={`Contribution heatmap for ${selectedYear}`}>
                  {weeks.map((week, wIdx) => (
                    <div key={wIdx} className="flex flex-col gap-1">
                      {week.map((day, dIdx) => {
                        if (!day) {
                          return <div key={`empty-${wIdx}-${dIdx}`} className="w-3 h-3" />;
                        }
                        return (
                          <button
                            key={day.date}
                            type="button"
                            onClick={() => setSelectedDay(day.date)}
                            onMouseEnter={(e) => handleMouseEnter(e, day)}
                            onMouseLeave={() => setHovered(null)}
                            onFocus={(e) => handleMouseEnter(e as unknown as React.MouseEvent<HTMLButtonElement>, day)}
                            onBlur={() => setHovered(null)}
                            aria-label={`${formatFullDate(day.date)}: ${day.completedCount} of ${day.totalScheduled} completed (${day.completionPercentage}%)`}
                            className={`w-3 h-3 rounded-[3px] transition-transform duration-100 hover:scale-125 focus-visible:outline-2 focus-visible:outline-indigo-600 ${
                              CELL_COLORS[day.level]
                            } ${
                              day.isToday
                                ? 'ring-2 ring-indigo-600 dark:ring-indigo-400 ring-offset-1 dark:ring-offset-slate-900'
                                : ''
                            }`}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Legend */}
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className={`w-3 h-3 rounded-[3px] ${CELL_COLORS[-1]}`} />
                Unscheduled
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className={`w-3 h-3 rounded-[3px] ${CELL_COLORS[-2]}`} />
                Future
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-[3px] ring-2 ring-indigo-600 dark:ring-indigo-400 bg-slate-200 dark:bg-slate-800" />
                Today
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <span>0%</span>
              <span className={`w-3 h-3 rounded-[3px] ${CELL_COLORS[0]}`} title="0% scheduled completed" />
              <span className={`w-3 h-3 rounded-[3px] ${CELL_COLORS[1]}`} title="1–25%" />
              <span className={`w-3 h-3 rounded-[3px] ${CELL_COLORS[2]}`} title="26–50%" />
              <span className={`w-3 h-3 rounded-[3px] ${CELL_COLORS[3]}`} title="51–75%" />
              <span className={`w-3 h-3 rounded-[3px] ${CELL_COLORS[4]}`} title="76–100%" />
              <span>100%</span>
            </div>
          </div>
        </div>
      )}

      {/* Floating Fixed Tooltip (prevents scroll-container clipping) */}
      {hovered && (
        <div
          role="tooltip"
          style={{
            left: `${hovered.x}px`,
            top: `${hovered.y - 10}px`,
          }}
          className="fixed -translate-x-1/2 -translate-y-full z-50 pointer-events-none rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-900 dark:bg-slate-800 text-white px-3 py-2 text-xs shadow-xl whitespace-nowrap"
        >
          <p className="font-semibold">{formatFullDate(hovered.day.date)}</p>
          {hovered.day.level === -2 ? (
            <p className="text-slate-300 mt-0.5">Future date</p>
          ) : hovered.day.level === -1 ? (
            <p className="text-slate-300 mt-0.5">No scheduled habits</p>
          ) : (
            <div className="mt-0.5 text-slate-200 tabular-nums font-mono space-y-0.5">
              <p>
                Completed: {hovered.day.completedCount} / {hovered.day.totalScheduled}
              </p>
              <p>Consistency: {hovered.day.completionPercentage}%</p>
            </div>
          )}
        </div>
      )}

      <DayDetailModal dateStr={selectedDay} onClose={() => setSelectedDay(null)} />
    </div>
  );
};
