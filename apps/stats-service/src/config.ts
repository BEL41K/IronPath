import { baseEnvSchema, mongoEnvSchema, rabbitEnvSchema } from '@ironpath/shared';
import { z } from 'zod';

export const DB_NAME = 'ironpath_stats';

export const statsEnvSchema = baseEnvSchema
  .extend(mongoEnvSchema.shape)
  .extend(rabbitEnvSchema.shape)
  .extend({
    STATS_PORT: z.coerce.number().int().positive().default(4004),
  });
export type StatsConfig = z.infer<typeof statsEnvSchema>;

export const STATS_CONFIG = Symbol('STATS_CONFIG');
