import { describe, expect, it } from '@jest/globals';
import { factFromEvent, round2 } from './facts';
import { fillDays, fillWeeks, progressPoints } from './series';

describe('fillWeeks', () => {
  it('returns exactly N weeks ending with the current one, zeros where nothing happened', () => {
    const rows = [
      { weekStart: '2026-11-30', workouts: 2, totalVolumeKg: 5000, totalSets: 30, durationMin: 120 },
    ];
    const weeks = fillWeeks(rows, '2026-12-07', 3);
    expect(weeks.map((w) => w.weekStart)).toEqual(['2026-11-23', '2026-11-30', '2026-12-07']);
    expect(weeks[0]).toEqual({
      weekStart: '2026-11-23',
      workouts: 0,
      totalVolumeKg: 0,
      totalSets: 0,
      durationMin: 0,
    });
    expect(weeks[1]).toBe(rows[0]);
  });
});

describe('fillDays', () => {
  it('returns a continuous series of days for the heat map', () => {
    const days = fillDays([{ date: '2027-01-01', workouts: 1, volumeKg: 3000 }], '2027-01-02', 3);
    expect(days).toEqual([
      { date: '2026-12-31', workouts: 0, volumeKg: 0 },
      { date: '2027-01-01', workouts: 1, volumeKg: 3000 },
      { date: '2027-01-02', workouts: 0, volumeKg: 0 },
    ]);
  });
});

describe('progressPoints', () => {
  it('aggregates sets by local day: heaviest set, best 1RM, volume', () => {
    const points = progressPoints(
      [
        // 22:00 UTC on 1 March is 2 March in Moscow — same local day as the next workout
        { performedAt: new Date('2026-03-01T22:00:00Z'), sets: [{ reps: 5, weightKg: 100 }] },
        { performedAt: new Date('2026-03-02T15:00:00Z'), sets: [{ reps: 3, weightKg: 105 }] },
        { performedAt: new Date('2026-02-20T10:00:00Z'), sets: [{ reps: 15, weightKg: 60 }] },
      ],
      'Europe/Moscow',
    );
    expect(points).toEqual([
      { date: '2026-02-20', maxWeightKg: 60, estimated1RmKg: 0, volumeKg: 900 }, // 15 reps: no 1RM
      { date: '2026-03-02', maxWeightKg: 105, estimated1RmKg: 116.5, volumeKg: 815 },
    ]);
  });

  it('is empty without performances', () => {
    expect(progressPoints([], 'UTC')).toEqual([]);
  });
});

describe('factFromEvent', () => {
  it('builds a fact with totals over completed sets', () => {
    const fact = factFromEvent({
      sessionId: 's1',
      userId: 'u1',
      name: 'Push',
      startedAt: '2026-12-01T15:00:00.000Z',
      finishedAt: '2026-12-01T16:00:00.000Z',
      durationSec: 3600,
      exercises: [
        {
          exerciseId: 'e1',
          exerciseName: 'Жим штанги лёжа',
          muscleGroup: 'CHEST',
          type: 'WEIGHT_REPS',
          sets: [
            { reps: 5, weightKg: 82.5 },
            { reps: 5, weightKg: 82.5 },
          ],
        },
        {
          exerciseId: 'e2',
          exerciseName: 'Отжимания на брусьях',
          muscleGroup: 'CHEST',
          type: 'BODYWEIGHT_REPS',
          sets: [{ reps: 12, weightKg: 0 }],
        },
      ],
    });
    expect(fact).toMatchObject({
      sessionId: 's1',
      userId: 'u1',
      durationSec: 3600,
      totalVolumeKg: 825,
      totalSets: 3,
    });
    expect(fact.performedAt.toISOString()).toBe('2026-12-01T15:00:00.000Z');
  });

  it('rounds float sums to 2 decimals', () => {
    expect(round2(0.1 + 0.2)).toBe(0.3);
  });
});
