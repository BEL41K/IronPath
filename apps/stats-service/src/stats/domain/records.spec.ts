import { describe, expect, it } from '@jest/globals';
import { detectNewRecords, exerciseBests, recomputeRecords, recordKey, workoutBests } from './records';

const BENCH = 'bench';
const PULLUP = 'pullup';

describe('exerciseBests', () => {
  it('finds max weight, best estimated 1RM and session volume for weight exercises', () => {
    const bests = exerciseBests({
      exerciseId: BENCH,
      type: 'WEIGHT_REPS',
      sets: [
        { reps: 8, weightKg: 80 },
        { reps: 5, weightKg: 90 },
        { reps: 1, weightKg: 100 },
      ],
    });
    expect(bests).toEqual([
      { exerciseId: BENCH, type: 'MAX_WEIGHT', value: 100, reps: 1 },
      { exerciseId: BENCH, type: 'EST_1RM', value: 105, reps: 5 }, // 90 × (1 + 5/30) = 105
      { exerciseId: BENCH, type: 'SESSION_VOLUME', value: 640 + 450 + 100, reps: null },
    ]);
  });

  it('prefers more reps among equally heavy sets', () => {
    const [maxWeight] = exerciseBests({
      exerciseId: BENCH,
      type: 'WEIGHT_REPS',
      sets: [
        { reps: 3, weightKg: 90 },
        { reps: 5, weightKg: 90 },
      ],
    });
    expect(maxWeight).toEqual({ exerciseId: BENCH, type: 'MAX_WEIGHT', value: 90, reps: 5 });
  });

  it('has no 1RM when every set is above 12 reps, but keeps weight and volume', () => {
    const types = exerciseBests({
      exerciseId: BENCH,
      type: 'WEIGHT_REPS',
      sets: [{ reps: 15, weightKg: 40 }],
    }).map((r) => r.type);
    expect(types).toEqual(['MAX_WEIGHT', 'SESSION_VOLUME']);
  });

  it('produces no records for zero weight on a weight exercise', () => {
    expect(
      exerciseBests({ exerciseId: BENCH, type: 'WEIGHT_REPS', sets: [{ reps: 10, weightKg: 0 }] }),
    ).toEqual([]);
  });

  it('ignores sets with zero reps', () => {
    expect(
      exerciseBests({ exerciseId: BENCH, type: 'WEIGHT_REPS', sets: [{ reps: 0, weightKg: 120 }] }),
    ).toEqual([]);
  });

  it('tracks max reps for bodyweight exercises', () => {
    expect(
      exerciseBests({
        exerciseId: PULLUP,
        type: 'BODYWEIGHT_REPS',
        sets: [
          { reps: 12, weightKg: 0 },
          { reps: 9, weightKg: 0 },
        ],
      }),
    ).toEqual([{ exerciseId: PULLUP, type: 'MAX_REPS', value: 12, reps: 12 }]);
  });

  it('adds max weight for weighted bodyweight sets', () => {
    expect(
      exerciseBests({
        exerciseId: PULLUP,
        type: 'BODYWEIGHT_REPS',
        sets: [
          { reps: 10, weightKg: 0 },
          { reps: 5, weightKg: 20 },
        ],
      }),
    ).toEqual([
      { exerciseId: PULLUP, type: 'MAX_WEIGHT', value: 20, reps: 5 },
      { exerciseId: PULLUP, type: 'MAX_REPS', value: 10, reps: 10 },
    ]);
  });

  it('returns nothing for an exercise without sets', () => {
    expect(exerciseBests({ exerciseId: PULLUP, type: 'BODYWEIGHT_REPS', sets: [] })).toEqual([]);
  });
});

describe('workoutBests', () => {
  it('merges an exercise listed twice in one workout', () => {
    const bests = workoutBests([
      { exerciseId: BENCH, type: 'WEIGHT_REPS', sets: [{ reps: 5, weightKg: 80 }] },
      { exerciseId: BENCH, type: 'WEIGHT_REPS', sets: [{ reps: 5, weightKg: 85 }] },
    ]);
    expect(bests.find((b) => b.type === 'MAX_WEIGHT')?.value).toBe(85);
    expect(bests.find((b) => b.type === 'SESSION_VOLUME')?.value).toBe(825);
  });
});

describe('detectNewRecords', () => {
  const candidates = [
    { exerciseId: BENCH, type: 'MAX_WEIGHT' as const, value: 100, reps: 1 },
    { exerciseId: BENCH, type: 'EST_1RM' as const, value: 105, reps: 5 },
    { exerciseId: BENCH, type: 'SESSION_VOLUME' as const, value: 1190, reps: null },
  ];

  it('treats the first result of an exercise as a record', () => {
    expect(detectNewRecords(candidates, new Map())).toEqual(candidates);
  });

  it('requires strictly greater values: equal is not a record', () => {
    const current = new Map([
      [recordKey(BENCH, 'MAX_WEIGHT'), 100],
      [recordKey(BENCH, 'EST_1RM'), 104.5],
      [recordKey(BENCH, 'SESSION_VOLUME'), 2000],
    ]);
    expect(detectNewRecords(candidates, current).map((r) => r.type)).toEqual(['EST_1RM']);
  });
});

describe('recomputeRecords', () => {
  const fact = (sessionId: string, day: string, weightKg: number) => ({
    sessionId,
    userId: 'u1',
    performedAt: new Date(`${day}T10:00:00Z`),
    exercises: [{ exerciseId: BENCH, type: 'WEIGHT_REPS' as const, sets: [{ reps: 5, weightKg }] }],
  });

  it('rebuilds the best value per type; on ties the earliest workout keeps the record', () => {
    const records = recomputeRecords(
      [fact('s3', '2026-03-10', 90), fact('s1', '2026-03-01', 90), fact('s2', '2026-03-05', 85)],
      new Set([BENCH]),
    );
    const maxWeight = records.find((r) => r.type === 'MAX_WEIGHT');
    expect(maxWeight).toMatchObject({ value: 90, sessionId: 's1', reps: 5, userId: 'u1' });
    expect(maxWeight?.achievedAt.toISOString()).toBe('2026-03-01T10:00:00.000Z');
    expect(records.map((r) => r.type).sort()).toEqual(['EST_1RM', 'MAX_WEIGHT', 'SESSION_VOLUME']);
  });

  it('only touches the requested exercises', () => {
    expect(recomputeRecords([fact('s1', '2026-03-01', 90)], new Set(['other']))).toEqual([]);
  });

  it('returns nothing when no facts are left', () => {
    expect(recomputeRecords([], new Set([BENCH]))).toEqual([]);
  });
});
