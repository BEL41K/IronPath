import { type ExerciseType, type MuscleGroup, type WorkoutCompletedV1 } from '@ironpath/shared';

export interface FactSet {
  reps: number;
  weightKg: number;
}

export interface FactExercise {
  exerciseId: string;
  exerciseName: string;
  muscleGroup: MuscleGroup;
  type: ExerciseType;
  sets: FactSet[];
}

/** One completed workout in the read model (collection workout_facts). */
export interface WorkoutFact {
  sessionId: string;
  userId: string;
  performedAt: Date;
  durationSec: number;
  exercises: FactExercise[];
  totalVolumeKg: number;
  totalSets: number;
}

/** Rounds to 2 decimals to keep sums of float weights stable (e.g. 0.1 + 0.2). */
export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function setsVolumeKg(sets: readonly FactSet[]): number {
  return round2(sets.reduce((sum, s) => sum + s.reps * s.weightKg, 0));
}

/** Projection of a WorkoutCompleted event: the event already carries only completed sets. */
export function factFromEvent(payload: WorkoutCompletedV1): WorkoutFact {
  const exercises = payload.exercises.map((e) => ({
    exerciseId: e.exerciseId,
    exerciseName: e.exerciseName,
    muscleGroup: e.muscleGroup,
    type: e.type,
    sets: e.sets.map((s) => ({ reps: s.reps, weightKg: s.weightKg })),
  }));
  const allSets = exercises.flatMap((e) => e.sets);
  return {
    sessionId: payload.sessionId,
    userId: payload.userId,
    performedAt: new Date(payload.startedAt),
    durationSec: payload.durationSec,
    exercises,
    totalVolumeKg: setsVolumeKg(allSets),
    totalSets: allSets.length,
  };
}
