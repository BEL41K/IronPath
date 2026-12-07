import { describe, expect, it } from '@jest/globals';
import { addSet, complete, durationSec, totalSets, totalVolumeKg, type WorkoutSession } from './session';

const set = (id: string, reps: number, weightKg: number, completed: boolean) => ({
  id,
  reps,
  weightKg,
  completed,
  rpe: null,
});

function session(overrides: Partial<WorkoutSession> = {}): WorkoutSession {
  return {
    id: 's1',
    userId: 'u1',
    name: 'Push',
    planId: null,
    scheduledWorkoutId: null,
    status: 'IN_PROGRESS',
    startedAt: new Date('2026-12-07T15:00:00Z'),
    finishedAt: null,
    durationSec: null,
    notes: null,
    exercises: [
      {
        exerciseId: 'bench',
        order: 0,
        restSeconds: 120,
        sets: [set('a', 5, 80, true), set('b', 5, 82.5, true), set('c', 5, 85, false)],
      },
      { exerciseId: 'dips', order: 1, restSeconds: 90, sets: [set('d', 12, 0, true)] },
    ],
    version: 0,
    ...overrides,
  };
}

describe('session volume', () => {
  it('counts only completed sets: Σ reps × weightKg', () => {
    expect(totalVolumeKg(session().exercises)).toBe(5 * 80 + 5 * 82.5); // the 85 kg set is not completed
  });

  it('counts only completed sets in totalSets', () => {
    expect(totalSets(session().exercises)).toBe(3);
  });

  it('is zero for a workout without completed sets', () => {
    const empty = session({
      exercises: [{ exerciseId: 'bench', order: 0, restSeconds: 60, sets: [set('x', 5, 100, false)] }],
    });
    expect(totalVolumeKg(empty.exercises)).toBe(0);
    expect(totalSets(empty.exercises)).toBe(0);
  });

  it('keeps float weights stable to 2 decimals', () => {
    const s = session({
      exercises: [
        {
          exerciseId: 'curl',
          order: 0,
          restSeconds: 60,
          sets: [set('x', 1, 0.1, true), set('y', 1, 0.2, true)],
        },
      ],
    });
    expect(totalVolumeKg(s.exercises)).toBe(0.3);
  });
});

describe('session lifecycle', () => {
  it('completes an active workout with duration and notes', () => {
    const done = complete(session(), new Date('2026-12-07T16:05:30Z'), 'good');
    expect(done).toMatchObject({ status: 'COMPLETED', durationSec: 3930, notes: 'good' });
  });

  it('rejects editing a completed workout', () => {
    const done = complete(session(), new Date('2026-12-07T16:00:00Z'), null);
    expect(() => addSet(done, 'bench', set('z', 5, 90, true))).toThrow('already completed');
  });

  it('never returns a negative duration', () => {
    expect(durationSec(new Date('2026-12-07T16:00:00Z'), new Date('2026-12-07T15:00:00Z'))).toBe(0);
  });
});
