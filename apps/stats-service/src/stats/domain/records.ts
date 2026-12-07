import { type ExerciseType, type RecordType } from '@ironpath/shared';
import { type FactSet, setsVolumeKg } from './facts';
import { type PersonalRecord } from './models';
import { estimate1RM } from './one-rep-max';

/** Best value of one record type for one exercise within one workout. */
export interface RecordCandidate {
  exerciseId: string;
  type: RecordType;
  value: number;
  /** Reps of the set that set the value (null for SESSION_VOLUME). */
  reps: number | null;
}

interface ExerciseSets {
  exerciseId: string;
  type: ExerciseType;
  sets: readonly FactSet[];
}

/**
 * Record types tracked per exercise type (SPEC §5.4):
 * - WEIGHT_REPS: MAX_WEIGHT, EST_1RM, SESSION_VOLUME;
 * - BODYWEIGHT_REPS: MAX_REPS, plus MAX_WEIGHT when extra weight was used (weighted pull-ups/dips).
 * Zero values are never records (an empty bar or a set with 0 reps proves nothing).
 */
export function exerciseBests(exercise: ExerciseSets): RecordCandidate[] {
  const { exerciseId, sets } = exercise;
  const result: RecordCandidate[] = [];
  const push = (type: RecordType, value: number, reps: number | null) => {
    if (value > 0) result.push({ exerciseId, type, value, reps });
  };

  const heaviest = maxWeightSet(sets);
  if (heaviest) push('MAX_WEIGHT', heaviest.weightKg, heaviest.reps);

  if (exercise.type === 'BODYWEIGHT_REPS') {
    const mostReps = sets.reduce<FactSet | null>((best, s) => (!best || s.reps > best.reps ? s : best), null);
    if (mostReps) push('MAX_REPS', mostReps.reps, mostReps.reps);
    return result;
  }

  let best1Rm: { value: number; reps: number } | null = null;
  for (const set of sets) {
    const estimate = estimate1RM(set.weightKg, set.reps);
    if (estimate !== null && (!best1Rm || estimate > best1Rm.value))
      best1Rm = { value: estimate, reps: set.reps };
  }
  if (best1Rm) push('EST_1RM', best1Rm.value, best1Rm.reps);
  push('SESSION_VOLUME', setsVolumeKg(sets), null);
  return result;
}

/** Heaviest set; among equally heavy sets the one with more reps. */
function maxWeightSet(sets: readonly FactSet[]): FactSet | null {
  let best: FactSet | null = null;
  for (const set of sets) {
    if (set.reps <= 0) continue;
    if (!best || set.weightKg > best.weightKg || (set.weightKg === best.weightKg && set.reps > best.reps)) {
      best = set;
    }
  }
  return best;
}

/** Bests of a whole workout; an exercise listed twice is treated as one. */
export function workoutBests(exercises: readonly ExerciseSets[]): RecordCandidate[] {
  const merged = new Map<string, { exerciseId: string; type: ExerciseType; sets: FactSet[] }>();
  for (const e of exercises) {
    const entry = merged.get(e.exerciseId);
    if (entry) entry.sets.push(...e.sets);
    else merged.set(e.exerciseId, { exerciseId: e.exerciseId, type: e.type, sets: [...e.sets] });
  }
  return [...merged.values()].flatMap(exerciseBests);
}

export function recordKey(exerciseId: string, type: RecordType): string {
  return `${exerciseId}:${type}`;
}

/** A candidate is a new personal record only if it is strictly greater than the current one. */
export function detectNewRecords(
  candidates: readonly RecordCandidate[],
  current: ReadonlyMap<string, number>,
): RecordCandidate[] {
  return candidates.filter((c) => {
    const existing = current.get(recordKey(c.exerciseId, c.type));
    return existing === undefined || c.value > existing;
  });
}

interface FactForRecords {
  sessionId: string;
  userId: string;
  performedAt: Date;
  exercises: readonly ExerciseSets[];
}

/**
 * Current records rebuilt from scratch (after a workout was deleted). On equal values the earliest
 * achievement wins, as it would have with incremental detection.
 */
export function recomputeRecords(
  facts: readonly FactForRecords[],
  exerciseIds: ReadonlySet<string>,
): PersonalRecord[] {
  const chronological = [...facts].sort((a, b) => a.performedAt.getTime() - b.performedAt.getTime());
  const best = new Map<string, PersonalRecord>();
  for (const fact of chronological) {
    const relevant = fact.exercises.filter((e) => exerciseIds.has(e.exerciseId));
    for (const candidate of workoutBests(relevant)) {
      const key = recordKey(candidate.exerciseId, candidate.type);
      const existing = best.get(key);
      if (!existing || candidate.value > existing.value) {
        best.set(key, {
          userId: fact.userId,
          exerciseId: candidate.exerciseId,
          type: candidate.type,
          value: candidate.value,
          reps: candidate.reps,
          sessionId: fact.sessionId,
          achievedAt: fact.performedAt,
        });
      }
    }
  }
  return [...best.values()];
}
