import { baseEnvSchema, mongoEnvSchema } from '@ironpath/shared';
import { z } from 'zod';

export const DB_NAME = 'ironpath_catalog';

export const catalogEnvSchema = baseEnvSchema.extend(mongoEnvSchema.shape).extend({
  CATALOG_PORT: z.coerce.number().int().positive().default(4002),
});
export type CatalogConfig = z.infer<typeof catalogEnvSchema>;
