import { readAuthUser } from '@ironpath/shared';

type Headers = Record<string, string | string[] | undefined>;

/** User id from the raw GraphQL context (used where param decorators are unavailable, e.g. references). */
export function userIdFromContext(context: { req?: { headers: Headers } }): string | null {
  return context.req ? (readAuthUser(context.req.headers)?.id ?? null) : null;
}
