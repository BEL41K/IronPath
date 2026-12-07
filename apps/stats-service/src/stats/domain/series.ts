import { type ActivityDay, type ExerciseProgressPoint, type WeeklySummary } from './models';
import { estimate1RM } from './one-rep-max';
import { dayInZone, lastDays, lastWeeks } from './weeks';
import { type FactSet, round2, setsVolumeKg } from './facts';

export function emptyWeek(weekStart: string): WeeklySummary {
  return { weekStart, workouts: 0, totalVolumeKg: 0, totalSets: 0, durationMin: 0 };
}

/** Exactly `count` weeks ending with the current one; weeks without workouts are zeros (chart series). */
export function fillWeeks(
  rows: readonly WeeklySummary[],
  currentMonday: string,
  count: number,
): WeeklySummary[] {
  const byWeek = new Map(rows.map((r) => [r.weekStart, r]));
  return lastWeeks(currentMonday, count).map((week) => byWeek.get(week) ?? emptyWeek(week));
}

/** Exactly `count` days ending with today; days without workouts are zeros (heat map). */
export function fillDays(rows: readonly ActivityDay[], today: string, count: number): ActivityDay[] {
  const byDay = new Map(rows.map((r) => [r.date, r]));
  return lastDays(today, count).map((date) => byDay.get(date) ?? { date, workouts: 0, volumeKg: 0 });
}

export interface ExercisePerformance {
  performedAt: Date;
  sets: readonly FactSet[];
}

/**
 * Progress of one exercise by calendar day (APP_TZ): heaviest set, best estimated 1RM (0 when no set
 * qualifies, e.g. all sets above 12 reps) and volume. Several workouts on one day are merged.
 */
export function progressPoints(
  performances: readonly ExercisePerformance[],
  timeZone: string,
): ExerciseProgressPoint[] {
  const byDay = new Map<string, FactSet[]>();
  for (const p of performances) {
    const day = dayInZone(p.performedAt, timeZone);
    byDay.set(day, [...(byDay.get(day) ?? []), ...p.sets]);
  }
  return [...byDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, sets]) => ({
      date,
      maxWeightKg: round2(Math.max(0, ...sets.map((s) => s.weightKg))),
      estimated1RmKg: Math.max(0, ...sets.map((s) => estimate1RM(s.weightKg, s.reps) ?? 0)),
      volumeKg: setsVolumeKg(sets),
    }));
}
