import { baseEnvSchema } from '@ironpath/shared';
import { z } from 'zod';

export const gatewayEnvSchema = baseEnvSchema.extend({
  GATEWAY_PORT: z.coerce.number().int().positive().default(4000),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  AUTH_SERVICE_URL: z.url(),
  CATALOG_SERVICE_URL: z.url(),
  TRAINING_SERVICE_URL: z.url(),
  STATS_SERVICE_URL: z.url(),
  /** How often the gateway re-introspects subgraphs to pick up schema changes. */
  GATEWAY_POLL_INTERVAL_MS: z.coerce.number().int().min(0).default(10_000),
  GATEWAY_MAX_QUERY_DEPTH: z.coerce.number().int().positive().default(8),
  /** Schema introspection (needed by Apollo Sandbox); off by default when NODE_ENV=production. */
  GATEWAY_INTROSPECTION: z.stringbool().optional(),
});
export type GatewayConfig = z.infer<typeof gatewayEnvSchema>;

export function subgraphList(config: GatewayConfig): { name: string; url: string }[] {
  return [
    { name: 'auth', url: config.AUTH_SERVICE_URL },
    { name: 'catalog', url: config.CATALOG_SERVICE_URL },
    { name: 'training', url: config.TRAINING_SERVICE_URL },
    { name: 'stats', url: config.STATS_SERVICE_URL },
  ];
}
