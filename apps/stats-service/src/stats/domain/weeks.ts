/** Calendar day "YYYY-MM-DD" of an instant in a time zone. */
export function dayInZone(instant: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(instant);
}

/** Shifts a "YYYY-MM-DD" day by whole days (UTC arithmetic, no DST effects on calendar days). */
export function addDays(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Monday ("YYYY-MM-DD") of the week containing the given day. */
export function mondayOf(day: string): string {
  const date = new Date(`${day}T00:00:00Z`);
  const shift = (date.getUTCDay() + 6) % 7; // Monday = 0
  return addDays(day, -shift);
}

/** The last `count` days ending with `today`, oldest first. */
export function lastDays(today: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => addDays(today, i - count + 1));
}

/** Mondays of the last `count` weeks ending with the week of `currentMonday`, oldest first. */
export function lastWeeks(currentMonday: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => addDays(currentMonday, 7 * (i - count + 1)));
}
