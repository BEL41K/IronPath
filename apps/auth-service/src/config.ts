import { baseEnvSchema, mongoEnvSchema } from '@ironpath/shared';
import { z } from 'zod';

export const DB_NAME = 'ironpath_auth';

export const authEnvSchema = baseEnvSchema.extend(mongoEnvSchema.shape).extend({
  AUTH_PORT: z.coerce.number().int().positive().default(4001),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  JWT_TTL: z.string().default('24h'),
});
export type AuthConfig = z.infer<typeof authEnvSchema>;

export const AUTH_CONFIG = Symbol('AUTH_CONFIG');
