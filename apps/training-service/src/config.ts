import { baseEnvSchema, mongoEnvSchema, rabbitEnvSchema } from '@ironpath/shared';
import { z } from 'zod';

export const DB_NAME = 'ironpath_training';

export const trainingEnvSchema = baseEnvSchema
  .extend(mongoEnvSchema.shape)
  .extend(rabbitEnvSchema.shape)
  .extend({
    TRAINING_PORT: z.coerce.number().int().positive().default(4003),
    /** catalog-service subgraph endpoint, used to enrich outgoing events with exercise data. */
    CATALOG_SERVICE_URL: z.url().default('http://localhost:4002/graphql'),
  });
export type TrainingConfig = z.infer<typeof trainingEnvSchema>;

export const TRAINING_CONFIG = Symbol('TRAINING_CONFIG');
