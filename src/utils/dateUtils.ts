import { DateFormatPreference, WeekStartPreference } from '../types/habit';

const MONTH_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const MONTH_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const WEEKDAY_MIN = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function toLocalDateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayStr(): string {
  return toLocalDateStr(new Date());
}

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(dateStr: string, days: number): string {
  const date = parseLocalDate(dateStr);
  date.setDate(date.getDate() + days);
  return toLocalDateStr(date);
}

export function getDayOfWeek(dateStr: string): number {
  return parseLocalDate(dateStr).getDay();
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function getDaysInYear(year: number): string[] {
  const days: string[] = [];
  const totalDays = isLeapYear(year) ? 366 : 365;
  const start = new Date(year, 0, 1);
  for (let i = 0; i < totalDays; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    days.push(toLocalDateStr(d));
  }
  return days;
}

/**
 * Consistent Monday-to-Sunday week range (used for weekly habit target tracking).
 */
export function getMondayToSundayWeekDays(dateStr: string): string[] {
  const date = parseLocalDate(dateStr);
  const dow = date.getDay(); // 0=Sun, 1=Mon, ...
  const diffToMonday = dow === 0 ? -6 : 1 - dow;
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate() + diffToMonday);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    return toLocalDateStr(d);
  });
}

export function getWeekStartDate(dateStr: string, weekStart: WeekStartPreference): string {
  const date = parseLocalDate(dateStr);
  const dow = date.getDay();
  if (weekStart === 'monday') {
    const diff = dow === 0 ? -6 : 1 - dow;
    return toLocalDateStr(new Date(date.getFullYear(), date.getMonth(), date.getDate() + diff));
  }
  return toLocalDateStr(new Date(date.getFullYear(), date.getMonth(), date.getDate() - dow));
}

export function getWeekDays(dateStr: string, weekStart: WeekStartPreference): string[] {
  const start = getWeekStartDate(dateStr, weekStart);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function formatDisplayDate(
  dateStr: string,
  format: DateFormatPreference = 'MMM d, yyyy'
): string {
  const date = parseLocalDate(dateStr);
  const y = date.getFullYear();
  const m = date.getMonth();
  const d = date.getDate();
  const mm = String(m + 1).padStart(2, '0');
  const dd = String(d).padStart(2, '0');

  switch (format) {
    case 'yyyy-MM-dd':
      return `${y}-${mm}-${dd}`;
    case 'dd/MM/yyyy':
      return `${dd}/${mm}/${y}`;
    case 'MM/dd/yyyy':
      return `${mm}/${dd}/${y}`;
    case 'MMM d, yyyy':
    default:
      return `${MONTH_SHORT[m]} ${d}, ${y}`;
  }
}

export function formatFullDate(dateStr: string): string {
  const date = parseLocalDate(dateStr);
  return `${MONTH_FULL[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

export function formatShortDate(dateStr: string): string {
  const date = parseLocalDate(dateStr);
  return `${MONTH_SHORT[date.getMonth()]} ${date.getDate()}`;
}

export function formatMonthYear(year: number, monthIndex: number): string {
  return `${MONTH_FULL[monthIndex]} ${year}`;
}

export function getMonthShortName(monthIndex: number): string {
  return MONTH_SHORT[monthIndex];
}

export function getGreeting(now: Date = new Date()): string {
  const hour = now.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export interface CalendarGridCell {
  date: string;
  dayNumber: number;
  isCurrentMonth: boolean;
}

export function getMonthDaysGrid(
  year: number,
  monthIndex: number,
  weekStart: WeekStartPreference
): CalendarGridCell[] {
  const firstOfMonth = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const firstDow = firstOfMonth.getDay(); // 0=Sun..6=Sat

  const leadingDays =
    weekStart === 'monday' ? (firstDow === 0 ? 6 : firstDow - 1) : firstDow;

  const cells: CalendarGridCell[] = [];

  for (let i = leadingDays; i > 0; i--) {
    const d = new Date(year, monthIndex, 1 - i);
    cells.push({
      date: toLocalDateStr(d),
      dayNumber: d.getDate(),
      isCurrentMonth: false,
    });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, monthIndex, day);
    cells.push({
      date: toLocalDateStr(d),
      dayNumber: day,
      isCurrentMonth: true,
    });
  }

  const remainder = cells.length % 7;
  if (remainder !== 0) {
    const trailing = 7 - remainder;
    for (let i = 1; i <= trailing; i++) {
      const d = new Date(year, monthIndex + 1, i);
      cells.push({
        date: toLocalDateStr(d),
        dayNumber: d.getDate(),
        isCurrentMonth: false,
      });
    }
  }

  return cells;
}

export function isValidIsoDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const parsed = new Date(y, m - 1, d);
  return (
    parsed.getFullYear() === y &&
    parsed.getMonth() === m - 1 &&
    parsed.getDate() === d
  );
}
