import { badInput, notFound } from '@ironpath/shared';
import { DEFAULT_REST_SECONDS, type PlanExercise } from '../../plans/domain/plan';

export type SessionStatus = 'IN_PROGRESS' | 'COMPLETED';

export interface WorkoutSet {
  id: string;
  reps: number;
  weightKg: number;
  completed: boolean;
  rpe: number | null;
}

export interface SessionExercise {
  exerciseId: string;
  order: number;
  restSeconds: number;
  sets: WorkoutSet[];
}

export interface WorkoutSession {
  id: string;
  userId: string;
  name: string;
  planId: string | null;
  scheduledWorkoutId: string | null;
  status: SessionStatus;
  startedAt: Date;
  finishedAt: Date | null;
  durationSec: number | null;
  notes: string | null;
  exercises: SessionExercise[];
  /** Optimistic concurrency token. */
  version: number;
}

export interface SetValues {
  reps: number;
  weightKg: number;
  completed: boolean;
  rpe: number | null;
}

export const DEFAULT_SESSION_NAME = 'Тренировка';

/** Only completed sets count towards volume and records (SPEC §5.3). */
export function totalVolumeKg(exercises: readonly SessionExercise[]): number {
  const volume = exercises
    .flatMap((e) => e.sets)
    .filter((s) => s.completed)
    .reduce((sum, s) => sum + s.reps * s.weightKg, 0);
  return Math.round(volume * 100) / 100;
}

export function totalSets(exercises: readonly SessionExercise[]): number {
  return exercises.flatMap((e) => e.sets).filter((s) => s.completed).length;
}

export function durationSec(startedAt: Date, finishedAt: Date): number {
  return Math.max(0, Math.round((finishedAt.getTime() - startedAt.getTime()) / 1000));
}

/** Starting from a plan copies its exercises with `targetSets` not-yet-completed sets. */
export function exercisesFromPlan(
  planExercises: readonly PlanExercise[],
  newId: () => string,
): SessionExercise[] {
  return [...planExercises]
    .sort((a, b) => a.order - b.order)
    .map((p, index) => ({
      exerciseId: p.exerciseId,
      order: index,
      restSeconds: p.restSeconds,
      sets: Array.from({ length: p.targetSets }, () => ({
        id: newId(),
        reps: p.targetReps,
        weightKg: p.targetWeightKg ?? 0,
        completed: false,
        rpe: null,
      })),
    }));
}

export function assertInProgress(session: WorkoutSession): void {
  if (session.status !== 'IN_PROGRESS') throw badInput('Workout is already completed');
}

export function addExercise(
  session: WorkoutSession,
  exerciseId: string,
  restSeconds = DEFAULT_REST_SECONDS,
): WorkoutSession {
  assertInProgress(session);
  if (session.exercises.some((e) => e.exerciseId === exerciseId)) {
    throw badInput('Exercise is already in the workout');
  }
  const order = session.exercises.reduce((max, e) => Math.max(max, e.order + 1), 0);
  return { ...session, exercises: [...session.exercises, { exerciseId, order, restSeconds, sets: [] }] };
}

export function removeExercise(session: WorkoutSession, exerciseId: string): WorkoutSession {
  assertInProgress(session);
  if (!session.exercises.some((e) => e.exerciseId === exerciseId)) throw notFound('Exercise in workout');
  return { ...session, exercises: session.exercises.filter((e) => e.exerciseId !== exerciseId) };
}

export function addSet(session: WorkoutSession, exerciseId: string, set: WorkoutSet): WorkoutSession {
  assertInProgress(session);
  if (!session.exercises.some((e) => e.exerciseId === exerciseId)) throw notFound('Exercise in workout');
  return {
    ...session,
    exercises: session.exercises.map((e) =>
      e.exerciseId === exerciseId ? { ...e, sets: [...e.sets, set] } : e,
    ),
  };
}

export function updateSet(session: WorkoutSession, setId: string, values: SetValues): WorkoutSession {
  assertInProgress(session);
  let found = false;
  const exercises = session.exercises.map((e) => ({
    ...e,
    sets: e.sets.map((s) => {
      if (s.id !== setId) return s;
      found = true;
      return { ...s, ...values };
    }),
  }));
  if (!found) throw notFound('Set');
  return { ...session, exercises };
}

export function deleteSet(session: WorkoutSession, setId: string): WorkoutSession {
  assertInProgress(session);
  if (!session.exercises.some((e) => e.sets.some((s) => s.id === setId))) throw notFound('Set');
  return {
    ...session,
    exercises: session.exercises.map((e) => ({ ...e, sets: e.sets.filter((s) => s.id !== setId) })),
  };
}

export function complete(session: WorkoutSession, finishedAt: Date, notes: string | null): WorkoutSession {
  assertInProgress(session);
  return {
    ...session,
    status: 'COMPLETED',
    finishedAt,
    durationSec: durationSec(session.startedAt, finishedAt),
    notes: notes ?? session.notes,
  };
}
