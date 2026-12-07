import {
  type EventEnvelope,
  type ExerciseType,
  type MuscleGroup,
  type RoutingKey,
  type WorkoutCompletedV1,
  type WorkoutDeletedV1,
} from '@ironpath/shared';
import { type WorkoutSession } from '../../sessions/domain/session';

/** Outbox marker stored inside the session document (SPEC §6): one atomic write with the state change. */
export interface OutboxEntry {
  eventId: string;
  type: RoutingKey;
  published: boolean;
  attempts: number;
  /** The relay picks the entry up not earlier than this; also works as a lease while publishing. */
  nextAttemptAt: Date;
  publishedAt: Date | null;
  lastError: string | null;
}

export function newOutboxEntry(type: RoutingKey, eventId: string, now: Date): OutboxEntry {
  return {
    eventId,
    type,
    published: false,
    attempts: 0,
    nextAttemptAt: now,
    publishedAt: null,
    lastError: null,
  };
}

/** After this many failed attempts every further failure is logged at ERROR level. */
export const ALERT_AFTER_ATTEMPTS = 10;
const BASE_RETRY_DELAY_MS = 1_000;
const MAX_RETRY_DELAY_MS = 5 * 60_000;

/** Exponential backoff: 1 s, 2 s, 4 s … capped at 5 min. `attempts` is the number of failures so far. */
export function retryDelayMs(attempts: number): number {
  const exponent = Math.max(0, attempts - 1);
  return Math.min(MAX_RETRY_DELAY_MS, BASE_RETRY_DELAY_MS * 2 ** exponent);
}

/** Exercise data copied into the event, so stats never calls catalog itself. */
export interface ExerciseSnapshot {
  name: string;
  muscleGroup: MuscleGroup;
  type: ExerciseType;
}

export interface CompletedPayloadResult {
  payload: WorkoutCompletedV1;
  /** Exercises the catalog does not know (deleted custom ones): they are left out of the event. */
  unknownExerciseIds: string[];
}

/**
 * WorkoutCompleted payload: only completed sets go into the event (SPEC §5.3), exercises without
 * completed sets are skipped.
 */
export function buildWorkoutCompletedPayload(
  session: WorkoutSession,
  catalog: ReadonlyMap<string, ExerciseSnapshot>,
): CompletedPayloadResult {
  if (session.status !== 'COMPLETED' || !session.finishedAt || session.durationSec === null) {
    throw new Error(`Session ${session.id} is not completed`);
  }
  const unknownExerciseIds: string[] = [];
  const exercises: WorkoutCompletedV1['exercises'] = [];
  for (const exercise of [...session.exercises].sort((a, b) => a.order - b.order)) {
    const sets = exercise.sets
      .filter((s) => s.completed)
      .map((s) => ({ reps: s.reps, weightKg: s.weightKg }));
    if (sets.length === 0) continue;
    const info = catalog.get(exercise.exerciseId);
    if (!info) {
      unknownExerciseIds.push(exercise.exerciseId);
      continue;
    }
    exercises.push({
      exerciseId: exercise.exerciseId,
      exerciseName: info.name,
      muscleGroup: info.muscleGroup,
      type: info.type,
      sets,
    });
  }
  return {
    payload: {
      sessionId: session.id,
      userId: session.userId,
      name: session.name,
      startedAt: session.startedAt.toISOString(),
      finishedAt: session.finishedAt.toISOString(),
      durationSec: session.durationSec,
      exercises,
    },
    unknownExerciseIds,
  };
}

export function toEnvelope<T extends WorkoutCompletedV1 | WorkoutDeletedV1>(
  entry: Pick<OutboxEntry, 'eventId' | 'type'>,
  payload: T,
  occurredAt: Date,
): EventEnvelope<T> {
  return {
    eventId: entry.eventId,
    type: entry.type,
    version: 1,
    occurredAt: occurredAt.toISOString(),
    payload,
  };
}
