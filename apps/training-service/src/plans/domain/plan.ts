export const DEFAULT_REST_SECONDS = 90;

export interface PlanExercise {
  exerciseId: string;
  order: number;
  targetSets: number;
  targetReps: number;
  targetWeightKg: number | null;
  restSeconds: number;
  notes: string | null;
}

export interface WorkoutPlan {
  id: string;
  userId: string;
  name: string;
  description: string | null;
  color: string | null;
  exercises: PlanExercise[];
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export interface PlanExerciseDraft {
  exerciseId: string;
  targetSets: number;
  targetReps: number;
  targetWeightKg?: number | null;
  restSeconds?: number | null;
  notes?: string | null;
}

/** Input order defines exercise order; missing rest falls back to the default. */
export function normalizePlanExercises(drafts: readonly PlanExerciseDraft[]): PlanExercise[] {
  return drafts.map((draft, index) => ({
    exerciseId: draft.exerciseId,
    order: index,
    targetSets: draft.targetSets,
    targetReps: draft.targetReps,
    targetWeightKg: draft.targetWeightKg ?? null,
    restSeconds: draft.restSeconds ?? DEFAULT_REST_SECONDS,
    notes: draft.notes ?? null,
  }));
}

export function copyName(name: string): string {
  return `${name} (копия)`;
}
