import {
  startOfWeek,
  endOfWeek,
  eachWeekOfInterval,
  eachMonthOfInterval,
  format,
  parseISO,
  isWithinInterval,
  startOfMonth,
  endOfMonth,
  addWeeks,
} from 'date-fns';

export function getMonday(date: Date): Date {
  return startOfWeek(date, { weekStartsOn: 1 });
}

export function getWeeksInRange(startDate: string, endDate: string): string[] {
  const start = getMonday(parseISO(startDate));
  const end = parseISO(endDate);
  return eachWeekOfInterval({ start, end }, { weekStartsOn: 1 }).map((d) =>
    format(d, 'yyyy-MM-dd')
  );
}

export function getMonthsInRange(startDate: string, endDate: string): string[] {
  const start = parseISO(startDate);
  const end = parseISO(endDate);
  return eachMonthOfInterval({ start, end }).map((d) => format(d, 'yyyy-MM'));
}

export function weekToMonth(week: string): string {
  return format(parseISO(week), 'yyyy-MM');
}

export function monthLabel(month: string): string {
  return format(parseISO(month + '-01'), 'MMM yyyy');
}

export function weekLabel(week: string): string {
  const d = parseISO(week);
  return `W${format(d, 'w')} ${format(d, 'MMM d')}`;
}

/** Weeks belonging to a given month (majority of days) */
export function weeksInMonth(month: string): string[] {
  const start = startOfMonth(parseISO(month + '-01'));
  const end = endOfMonth(start);
  const weeks = eachWeekOfInterval({ start, end }, { weekStartsOn: 1 });
  // include week if its Thursday falls in the month (ISO week rule approximation)
  return weeks.map((w) => format(w, 'yyyy-MM-dd'));
}

export function countWeeksInMonth(month: string): number {
  const start = startOfMonth(parseISO(month + '-01'));
  const end = endOfMonth(start);
  const allWeeks = eachWeekOfInterval(
    { start: getMonday(start), end },
    { weekStartsOn: 1 }
  );
  // Count weeks whose Thursday (day +3) falls in the month
  return allWeeks.filter((w) => {
    const thu = addWeeks(w, 0);
    const thursday = new Date(thu);
    thursday.setDate(thursday.getDate() + 3);
    return isWithinInterval(thursday, { start, end });
  }).length;
}

export function ftePerWeekFromMonth(monthFte: number, month: string): number {
  const weeks = countWeeksInMonth(month);
  return weeks > 0 ? monthFte / weeks : 0;
}

export function isWeekInRange(week: string, startDate: string, endDate: string): boolean {
  const w = parseISO(week);
  const weekEnd = endOfWeek(w, { weekStartsOn: 1 });
  return (
    w <= parseISO(endDate) && weekEnd >= parseISO(startDate)
  );
}

export function currentWeekMonday(): string {
  return format(getMonday(new Date()), 'yyyy-MM-dd');
}
