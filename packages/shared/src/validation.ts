import { type z } from 'zod';
import { badInput } from './errors';

/** Validates resolver input with zod; failures become BAD_USER_INPUT with field-level details. */
export function validate<S extends z.ZodType>(schema: S, value: unknown): z.infer<S> {
  const result = schema.safeParse(value);
  if (!result.success) {
    const fields = result.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
    throw badInput(fields.map((f) => (f.path ? `${f.path}: ${f.message}` : f.message)).join('; '), {
      fields,
    });
  }
  return result.data;
}
