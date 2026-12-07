import { z } from 'zod';
import { objectId } from '../../plans/dto/plan.inputs';

export const startSessionInputSchema = z.object({
  planId: objectId.nullish(),
  scheduledWorkoutId: objectId.nullish(),
  name: z.string().trim().min(1).max(80).nullish(),
});

const setFields = {
  reps: z.number().int().min(0).max(1000),
  weightKg: z.number().min(0).max(1000),
  rpe: z.number().min(1).max(10).nullish(),
};

/** logSet: logging a set means it was performed, so `completed` defaults to true. */
export const logSetInputSchema = z.object({ ...setFields, completed: z.boolean().nullish() });
export type SetInput = z.infer<typeof logSetInputSchema>;

export const notesSchema = z.string().trim().max(1000).nullish();

export const pastWorkoutInputSchema = z.object({
  name: z.string().trim().min(1).max(80),
  planId: objectId.nullish(),
  startedAt: z.date(),
  durationMin: z.number().int().min(1).max(600),
  notes: notesSchema,
  exercises: z
    .array(
      z.object({
        exerciseId: objectId,
        sets: z.array(z.object({ ...setFields, completed: z.boolean().nullish() })).max(50),
      }),
    )
    .min(1)
    .max(30),
});
export type PastWorkoutInput = z.infer<typeof pastWorkoutInputSchema>;

export const paginationSchema = z.object({
  limit: z.number().int().min(1).max(100),
  offset: z.number().int().min(0),
});
