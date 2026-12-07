export type ScheduleStatus = 'PLANNED' | 'DONE' | 'MISSED';

export interface ScheduledWorkout {
  id: string;
  userId: string;
  planId: string;
  /** Calendar day "YYYY-MM-DD" in APP_TZ. */
  date: string;
  /** Session started from this entry (in progress or completed). */
  sessionId: string | null;
  completedAt: Date | null;
}

/** MISSED is not stored: it is a PLANNED entry whose day has passed (SPEC §5.3). */
export function scheduleStatus(
  entry: Pick<ScheduledWorkout, 'date' | 'completedAt'>,
  today: string,
): ScheduleStatus {
  if (entry.completedAt) return 'DONE';
  return entry.date < today ? 'MISSED' : 'PLANNED';
}

export const MAX_SCHEDULE_RANGE_DAYS = 400;
