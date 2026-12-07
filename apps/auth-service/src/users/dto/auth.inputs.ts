import { FITNESS_GOALS } from '@ironpath/shared';
import { z } from 'zod';

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ message: 'Invalid email' }));

export const registerInputSchema = z.object({
  email,
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  displayName: z.string().trim().min(1).max(60),
});
export type RegisterInput = z.infer<typeof registerInputSchema>;

export const loginInputSchema = z.object({
  email,
  password: z.string().min(1),
});
export type LoginInput = z.infer<typeof loginInputSchema>;

export const updateProfileInputSchema = z.object({
  displayName: z.string().trim().min(1).max(60).optional(),
  heightCm: z.number().int().min(100).max(250).nullish(),
  weightKg: z.number().min(30).max(300).nullish(),
  goal: z.enum(FITNESS_GOALS).nullish(),
});
export type UpdateProfileInput = z.infer<typeof updateProfileInputSchema>;
