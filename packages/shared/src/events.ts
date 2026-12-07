import { z } from 'zod';
import { EXERCISE_TYPES, MUSCLE_GROUPS } from './enums';

/** Async contract between training-service (publisher) and stats-service (consumer), SPEC §6. */

export const EVENTS_EXCHANGE = 'ironpath.events';
export const DEAD_LETTER_EXCHANGE = 'ironpath.dlx';
export const STATS_QUEUE = 'stats.workout-events';
export const STATS_DLQ = 'stats.dlq';
export const WORKOUT_EVENTS_BINDING = 'training.workout.*';

export const RoutingKey = {
  WorkoutCompleted: 'training.workout.completed',
  WorkoutDeleted: 'training.workout.deleted',
} as const;
export type RoutingKey = (typeof RoutingKey)[keyof typeof RoutingKey];

export const workoutSetSchema = z.object({
  reps: z.number().int().nonnegative(),
  weightKg: z.number().nonnegative(),
});

export const workoutCompletedV1Schema = z.object({
  sessionId: z.string().min(1),
  userId: z.string().min(1),
  name: z.string(),
  startedAt: z.iso.datetime({ offset: true }),
  finishedAt: z.iso.datetime({ offset: true }),
  durationSec: z.number().int().nonnegative(),
  exercises: z.array(
    z.object({
      exerciseId: z.string().min(1),
      exerciseName: z.string(),
      muscleGroup: z.enum(MUSCLE_GROUPS),
      type: z.enum(EXERCISE_TYPES),
      /** Only sets marked completed. */
      sets: z.array(workoutSetSchema),
    }),
  ),
});
export type WorkoutCompletedV1 = z.infer<typeof workoutCompletedV1Schema>;

export const workoutDeletedV1Schema = z.object({
  sessionId: z.string().min(1),
  userId: z.string().min(1),
});
export type WorkoutDeletedV1 = z.infer<typeof workoutDeletedV1Schema>;

const envelopeBase = {
  eventId: z.string().min(1),
  version: z.literal(1),
  occurredAt: z.iso.datetime({ offset: true }),
};

export const workoutEventSchema = z.discriminatedUnion('type', [
  z.object({
    ...envelopeBase,
    type: z.literal(RoutingKey.WorkoutCompleted),
    payload: workoutCompletedV1Schema,
  }),
  z.object({ ...envelopeBase, type: z.literal(RoutingKey.WorkoutDeleted), payload: workoutDeletedV1Schema }),
]);
export type WorkoutEvent = z.infer<typeof workoutEventSchema>;

export interface EventEnvelope<T> {
  eventId: string;
  type: string;
  version: 1;
  occurredAt: string;
  payload: T;
}
