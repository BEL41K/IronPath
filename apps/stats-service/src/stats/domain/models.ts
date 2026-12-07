import { type MuscleGroup, type RecordType } from '@ironpath/shared';

export interface PersonalRecord {
  userId: string;
  exerciseId: string;
  type: RecordType;
  value: number;
  reps: number | null;
  sessionId: string;
  achievedAt: Date;
}

export interface WeeklySummary {
  /** Monday of the week, "YYYY-MM-DD" in APP_TZ. */
  weekStart: string;
  workouts: number;
  totalVolumeKg: number;
  totalSets: number;
  durationMin: number;
}

export interface StatsOverview {
  totalWorkouts: number;
  totalVolumeKg: number;
  currentStreakWeeks: number;
  longestStreakWeeks: number;
  thisWeek: WeeklySummary;
}

export interface ExerciseProgressPoint {
  date: string;
  maxWeightKg: number;
  estimated1RmKg: number;
  volumeKg: number;
}

export interface MuscleVolume {
  muscleGroup: MuscleGroup;
  volumeKg: number;
  sets: number;
}

export interface ActivityDay {
  date: string;
  workouts: number;
  volumeKg: number;
}
