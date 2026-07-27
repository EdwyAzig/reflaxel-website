/** Date helpers — mock data anchored to local "today" (no UTC day-shift bugs). */
export const MONTH_LABELS = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];

export function demoToday(): Date {
  return new Date();
}

/** YYYY-MM-DD in local timezone */
export function isoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function daysFromToday(offsetDays: number, base = demoToday()): string {
  const d = new Date(base);
  d.setDate(d.getDate() + offsetDays);
  return isoDate(d);
}

export function monthsFromToday(offsetMonths: number, dayOfMonth = 12, base = demoToday()): string {
  const d = new Date(base.getFullYear(), base.getMonth() + offsetMonths, dayOfMonth);
  return isoDate(d);
}

export function datetimeFromToday(offsetDays: number, hour = 9, minute = 0, base = demoToday()): string {
  const d = new Date(base);
  d.setDate(d.getDate() + offsetDays);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

export function monthKey(dateStr: string): string {
  return dateStr.slice(0, 7);
}

export function demoYear(base = demoToday()): number {
  return base.getFullYear();
}
