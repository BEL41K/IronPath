import { RoutingKey, workoutEventSchema } from '@ironpath/shared';
import { describe, expect, it } from '@jest/globals';
import { type WorkoutSession } from '../../sessions/domain/session';
import {
  buildWorkoutCompletedPayload,
  type ExerciseSnapshot,
  newOutboxEntry,
  retryDelayMs,
  toEnvelope,
} from './outbox';

const set = (reps: number, weightKg: number, completed: boolean) => ({
  id: `${reps}-${weightKg}-${completed}`,
  reps,
  weightKg,
  completed,
  rpe: null,
});

const completedSession: WorkoutSession = {
  id: '6756a0f0c2b1a2b3c4d5e6f7',
  userId: 'u1',
  name: 'Push',
  planId: null,
  scheduledWorkoutId: null,
  status: 'COMPLETED',
  startedAt: new Date('2026-12-07T15:00:00Z'),
  finishedAt: new Date('2026-12-07T16:00:00Z'),
  durationSec: 3600,
  notes: null,
  exercises: [
    { exerciseId: 'ohp', order: 1, restSeconds: 90, sets: [set(8, 50, true)] },
    { exerciseId: 'bench', order: 0, restSeconds: 120, sets: [set(5, 80, true), set(5, 85, false)] },
    { exerciseId: 'fly', order: 2, restSeconds: 60, sets: [set(12, 14, false)] },
    { exerciseId: 'deleted', order: 3, restSeconds: 60, sets: [set(10, 20, true)] },
  ],
  version: 3,
};

const catalog = new Map<string, ExerciseSnapshot>([
  ['bench', { name: 'Жим штанги лёжа', muscleGroup: 'CHEST', type: 'WEIGHT_REPS' }],
  ['ohp', { name: 'Жим штанги стоя', muscleGroup: 'SHOULDERS', type: 'WEIGHT_REPS' }],
  ['fly', { name: 'Разведение гантелей лёжа', muscleGroup: 'CHEST', type: 'WEIGHT_REPS' }],
]);

describe('buildWorkoutCompletedPayload', () => {
  const { payload, unknownExerciseIds } = buildWorkoutCompletedPayload(completedSession, catalog);

  it('puts only completed sets into the event, in workout order', () => {
    expect(payload.exercises).toEqual([
      {
        exerciseId: 'bench',
        exerciseName: 'Жим штанги лёжа',
        muscleGroup: 'CHEST',
        type: 'WEIGHT_REPS',
        sets: [{ reps: 5, weightKg: 80 }],
      },
      {
        exerciseId: 'ohp',
        exerciseName: 'Жим штанги стоя',
        muscleGroup: 'SHOULDERS',
        type: 'WEIGHT_REPS',
        sets: [{ reps: 8, weightKg: 50 }],
      },
    ]);
  });

  it('leaves out exercises unknown to the catalog and reports them', () => {
    expect(unknownExerciseIds).toEqual(['deleted']);
  });

  it('produces an envelope that satisfies the shared event contract', () => {
    const entry = newOutboxEntry(RoutingKey.WorkoutCompleted, 'evt-1', new Date());
    const envelope = toEnvelope(entry, payload, completedSession.finishedAt as Date);
    expect(workoutEventSchema.parse(envelope)).toMatchObject({
      eventId: 'evt-1',
      type: 'training.workout.completed',
      version: 1,
      occurredAt: '2026-12-07T16:00:00.000Z',
      payload: { sessionId: completedSession.id, durationSec: 3600 },
    });
  });

  it('refuses a workout that is not completed', () => {
    expect(() =>
      buildWorkoutCompletedPayload({ ...completedSession, status: 'IN_PROGRESS' }, catalog),
    ).toThrow('not completed');
  });
});

describe('outbox entry', () => {
  it('starts unpublished with zero attempts', () => {
    const now = new Date('2026-12-07T16:00:00Z');
    expect(newOutboxEntry(RoutingKey.WorkoutDeleted, 'evt-2', now)).toEqual({
      eventId: 'evt-2',
      type: 'training.workout.deleted',
      published: false,
      attempts: 0,
      nextAttemptAt: now,
      publishedAt: null,
      lastError: null,
    });
  });

  it('backs off exponentially up to 5 minutes', () => {
    expect([1, 2, 3, 4, 10].map(retryDelayMs)).toEqual([1_000, 2_000, 4_000, 8_000, 300_000]);
    expect(retryDelayMs(0)).toBe(1_000);
  });
});
