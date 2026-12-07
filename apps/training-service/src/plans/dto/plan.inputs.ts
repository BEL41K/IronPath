import { z } from 'zod';

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

export const planInputSchema = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(500).nullish(),
  color: z
    .string()
    .regex(/^#[0-9a-f]{6}$/i, 'Color must be #RRGGBB')
    .nullish(),
  exercises: z
    .array(
      z.object({
        exerciseId: objectId,
        targetSets: z.number().int().min(1).max(20),
        targetReps: z.number().int().min(1).max(100),
        targetWeightKg: z.number().min(0).max(1000).nullish(),
        restSeconds: z.number().int().min(0).max(1800).nullish(),
        notes: z.string().trim().max(300).nullish(),
      }),
    )
    .max(30),
});
export type PlanInput = z.infer<typeof planInputSchema>;
