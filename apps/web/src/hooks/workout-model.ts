import type { ExerciseFieldsFragment, SessionFieldsFragment } from '@/generated/graphql';

/**
 * Pure helpers over the session aggregate used to build optimistic responses. They mirror the
 * server rules (training-service domain/session.ts): only completed sets count towards volume.
 */
export type Session = SessionFieldsFragment;
export type SessionExercise = Session['exercises'][number];
export type WorkoutSet = SessionExercise['sets'][number];
export interface SetValues {
  reps: number;
  weightKg: number;
}

export const DEFAULT_REST_SECONDS = 90;
const TEMP_PREFIX = 'tmp-';
let tempCounter = 0;

export function tempId(): string {
  tempCounter += 1;
  return `${TEMP_PREFIX}${tempCounter}`;
}

/** A set created optimistically that the server has not confirmed yet (no real id to address). */
export function isPendingSet(set: Pick<WorkoutSet, 'id'>): boolean {
  return set.id.startsWith(TEMP_PREFIX);
}

function withTotals(session: Session): Session {
  const done = session.exercises.flatMap((e) => e.sets).filter((s) => s.completed);
  return {
    ...session,
    totalSets: done.length,
    totalVolumeKg: done.reduce((sum, s) => sum + s.reps * s.weightKg, 0),
  };
}

export function patchSet(session: Session, setId: string, patch: Partial<WorkoutSet>): Session {
  return withTotals({
    ...session,
    exercises: session.exercises.map((e) => ({
      ...e,
      sets: e.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)),
    })),
  });
}

export function removeSet(session: Session, setId: string): Session {
  return withTotals({
    ...session,
    exercises: session.exercises.map((e) => ({ ...e, sets: e.sets.filter((s) => s.id !== setId) })),
  });
}

export function appendSet(session: Session, exerciseId: string, set: WorkoutSet): Session {
  return withTotals({
    ...session,
    exercises: session.exercises.map((e) =>
      e.exercise.id === exerciseId ? { ...e, sets: [...e.sets, set] } : e,
    ),
  });
}

export function appendExercise(session: Session, exercise: ExerciseFieldsFragment): Session {
  const order = session.exercises.reduce((max, e) => Math.max(max, e.order + 1), 0);
  return {
    ...session,
    exercises: [
      ...session.exercises,
      {
        __typename: 'SessionExercise',
        order,
        restSeconds: DEFAULT_REST_SECONDS,
        exercise: {
          __typename: 'Exercise',
          id: exercise.id,
          name: exercise.name,
          muscleGroup: exercise.muscleGroup,
          equipment: exercise.equipment,
          type: exercise.type,
        },
        sets: [],
      },
    ],
  };
}

export function dropExercise(session: Session, exerciseId: string): Session {
  return withTotals({
    ...session,
    exercises: session.exercises.filter((e) => e.exercise.id !== exerciseId),
  });
}

/** Values for a new set: repeat the previous set, else what was done last time, else a sane default. */
export function nextSetValues(
  exercise: SessionExercise,
  previous: readonly SetValues[] | undefined,
): SetValues {
  const last = exercise.sets.at(-1);
  if (last) return { reps: last.reps, weightKg: last.weightKg };
  const prev = previous?.[exercise.sets.length] ?? previous?.at(-1);
  if (prev) return { reps: prev.reps, weightKg: prev.weightKg };
  return { reps: 10, weightKg: 0 };
}

export function countSets(session: Session): { done: number; total: number } {
  const sets = session.exercises.flatMap((e) => e.sets);
  return { done: sets.filter((s) => s.completed).length, total: sets.length };
}
