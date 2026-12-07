import { z } from 'zod';
import { EXERCISE_TYPES, MUSCLE_GROUPS } from './enums';

/** Async contract between training-service (publisher) and stats-service (consumer), SPEC §6. */

export const EVENTS_EXCHANGE = 'ironpath.events';
export const DEAD_LETTER_EXCHANGE = 'ironpath.dlx';
export const STATS_QUEUE = 'stats.workout-events';
export const STATS_DLQ = 'stats.dlq';
export const WORKOUT_EVENTS_BINDING = 'training.workout.*';

/** The subset of an amqplib channel needed to declare the topology (keeps shared free of amqplib). */
export interface TopologyChannel {
  assertExchange(exchange: string, type: string, options?: { durable?: boolean }): Promise<unknown>;
  assertQueue(
    queue: string,
    options?: { durable?: boolean; arguments?: Record<string, unknown> },
  ): Promise<unknown>;
  bindQueue(queue: string, source: string, pattern: string): Promise<unknown>;
}

/**
 * Declares the whole workout-events topology (idempotent). Both the publisher and the consumer run it,
 * so events published before stats-service ever started are kept in the durable queue (НФТ-04).
 */
export async function declareWorkoutEventsTopology(channel: TopologyChannel): Promise<void> {
  await channel.assertExchange(EVENTS_EXCHANGE, 'topic', { durable: true });
  await channel.assertExchange(DEAD_LETTER_EXCHANGE, 'fanout', { durable: true });
  await channel.assertQueue(STATS_DLQ, { durable: true });
  await channel.bindQueue(STATS_DLQ, DEAD_LETTER_EXCHANGE, '');
  await channel.assertQueue(STATS_QUEUE, {
    durable: true,
    arguments: { 'x-dead-letter-exchange': DEAD_LETTER_EXCHANGE },
  });
  await channel.bindQueue(STATS_QUEUE, EVENTS_EXCHANGE, WORKOUT_EVENTS_BINDING);
}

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
