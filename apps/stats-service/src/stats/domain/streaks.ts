import { addDays } from './weeks';

export interface Streaks {
  currentStreakWeeks: number;
  longestStreakWeeks: number;
}

/**
 * Week streaks (SPEC §5.4): consecutive Monday-based weeks with at least one workout.
 * The current streak is not broken while the current week has no workout yet but the previous one had:
 * it is then counted up to the previous week.
 *
 * @param activeWeeks Mondays ("YYYY-MM-DD", APP_TZ) of weeks with workouts, any order, duplicates allowed.
 * @param currentMonday Monday of the current week.
 */
export function computeStreaks(activeWeeks: readonly string[], currentMonday: string): Streaks {
  const weeks = new Set(activeWeeks);

  let longest = 0;
  let run = 0;
  let previous: string | null = null;
  for (const week of [...weeks].sort()) {
    run = previous !== null && addDays(previous, 7) === week ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = week;
  }

  let cursor = weeks.has(currentMonday) ? currentMonday : addDays(currentMonday, -7);
  let current = 0;
  while (weeks.has(cursor)) {
    current++;
    cursor = addDays(cursor, -7);
  }

  return { currentStreakWeeks: current, longestStreakWeeks: longest };
}
