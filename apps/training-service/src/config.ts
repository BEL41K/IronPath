import { baseEnvSchema, mongoEnvSchema } from '@ironpath/shared';
import { z } from 'zod';

export const DB_NAME = 'ironpath_training';

export const trainingEnvSchema = baseEnvSchema.extend(mongoEnvSchema.shape).extend({
  TRAINING_PORT: z.coerce.number().int().positive().default(4003),
});
export type TrainingConfig = z.infer<typeof trainingEnvSchema>;

export const TRAINING_CONFIG = Symbol('TRAINING_CONFIG');
