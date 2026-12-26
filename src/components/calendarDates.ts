export type CalendarDate = { year: number; month: number; day: number };
export type DateFormat = 'display' | 'iso';
export const calendarMonths = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export function calendarISO(date: CalendarDate): string {
  return `${date.year}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`;
}
export function parseCalendarDate(value: string, format: DateFormat = 'iso'): CalendarDate | null {
  const match = (format === 'iso' ? /^(\d{4})-(\d{2})-(\d{2})$/ : /^(\d{2})\/(\d{2})\/(\d{4})$/).exec(value);
  if (!match) return null;
  const year = Number(match[format === 'iso' ? 1 : 3]), month = Number(match[2]), day = Number(match[format === 'iso' ? 3 : 1]);
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1) return null;
  const check = new Date(Date.UTC(year, month - 1, day));
  return check.getUTCFullYear() === year && check.getUTCMonth() + 1 === month && check.getUTCDate() === day ? { year, month, day } : null;
}
export function calendarValue(date: CalendarDate, format: DateFormat): string {
  return format === 'iso' ? calendarISO(date) : calendarISO(date).split('-').reverse().join('/');
}
export function pakistanCalendarISO(now = Date.now()): string {
  const d = new Date(now + 5 * 3600000);
  return calendarISO({ year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() });
}
export function calendarLabel(date: CalendarDate): string {
  return `${weekdays[new Date(Date.UTC(date.year, date.month - 1, date.day)).getUTCDay()]}, ${date.day} ${calendarMonths[date.month - 1]} ${date.year}`;
}
export function monthDays(year: number, month: number): (CalendarDate | null)[] {
  const offset = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const count = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return Array.from({ length: 42 }, (_, index) => index < offset || index >= offset + count ? null : { year, month, day: index - offset + 1 });
}
export function dateWithinBounds(date: CalendarDate, min: string, max: string): boolean {
  const value = calendarISO(date);
  return !!parseCalendarDate(value) && value >= min && value <= max;
}
export function monthWithinBounds(year: number, month: number, min: string, max: string): boolean {
  const first = calendarISO({ year, month, day: 1 }), last = calendarISO({ year, month, day: new Date(Date.UTC(year, month, 0)).getUTCDate() });
  return first <= max && last >= min;
}
