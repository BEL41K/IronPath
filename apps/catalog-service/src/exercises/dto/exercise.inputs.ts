import { EQUIPMENT, EXERCISE_TYPES, MUSCLE_GROUPS } from '@ironpath/shared';
import { z } from 'zod';

export const exerciseFilterSchema = z
  .object({
    search: z.string().trim().max(100).nullish(),
    muscleGroup: z.enum(MUSCLE_GROUPS).nullish(),
    equipment: z.enum(EQUIPMENT).nullish(),
  })
  .nullish();
export type ExerciseFilterInput = z.infer<typeof exerciseFilterSchema>;

export const createExerciseInputSchema = z.object({
  name: z.string().trim().min(2).max(80),
  muscleGroup: z.enum(MUSCLE_GROUPS),
  secondaryMuscles: z.array(z.enum(MUSCLE_GROUPS)).max(6).nullish(),
  equipment: z.enum(EQUIPMENT),
  type: z.enum(EXERCISE_TYPES),
  instructions: z.string().trim().max(2000).nullish(),
});
export type CreateExerciseInput = z.infer<typeof createExerciseInputSchema>;
