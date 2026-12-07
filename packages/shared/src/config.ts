import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { z } from 'zod';

/**
 * Loads the repo-level .env for host development. Variables already present in the environment win,
 * so containers (compose/K8s) configure services purely through env.
 */
export function loadDotEnv(): void {
  for (const candidate of [resolve(process.cwd(), '.env'), resolve(process.cwd(), '../../.env')]) {
    if (existsSync(candidate)) {
      process.loadEnvFile(candidate);
      return;
    }
  }
}

/** Parses env with a zod schema and fails fast with a readable message. */
export function parseEnv<S extends z.ZodType>(schema: S, env: NodeJS.ProcessEnv = process.env): z.infer<S> {
  const result = schema.safeParse(env);
  if (!result.success) {
    const issues = result.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }
  return result.data;
}

export const baseEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  APP_TZ: z.string().default('Europe/Moscow'),
});

export const mongoEnvSchema = z.object({
  MONGO_HOST: z.string().default('localhost'),
  MONGO_PORT: z.coerce.number().int().positive().default(27017),
  MONGO_ROOT_USER: z.string().min(1),
  MONGO_ROOT_PASSWORD: z.string().min(1),
});
export type MongoEnv = z.infer<typeof mongoEnvSchema>;

export function mongoUri(env: MongoEnv): string {
  const user = encodeURIComponent(env.MONGO_ROOT_USER);
  const password = encodeURIComponent(env.MONGO_ROOT_PASSWORD);
  return `mongodb://${user}:${password}@${env.MONGO_HOST}:${env.MONGO_PORT}/?authSource=admin`;
}

export const rabbitEnvSchema = z.object({
  RABBITMQ_HOST: z.string().default('localhost'),
  RABBITMQ_PORT: z.coerce.number().int().positive().default(5672),
  RABBITMQ_USER: z.string().min(1),
  RABBITMQ_PASSWORD: z.string().min(1),
  RABBITMQ_VHOST: z.string().default('/'),
});
export type RabbitEnv = z.infer<typeof rabbitEnvSchema>;

export function rabbitUri(env: RabbitEnv): string {
  const user = encodeURIComponent(env.RABBITMQ_USER);
  const password = encodeURIComponent(env.RABBITMQ_PASSWORD);
  const vhost = encodeURIComponent(env.RABBITMQ_VHOST);
  return `amqp://${user}:${password}@${env.RABBITMQ_HOST}:${env.RABBITMQ_PORT}/${vhost}`;
}
