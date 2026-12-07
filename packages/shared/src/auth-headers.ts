/**
 * Identity propagation between gateway and subgraphs (SPEC §4.1, decision 8).
 * The gateway verifies the JWT, strips any client-supplied x-user-* headers and sets its own.
 */
export const USER_ID_HEADER = 'x-user-id';
export const USER_EMAIL_HEADER = 'x-user-email';

export interface AuthUser {
  id: string;
  email: string;
}

/** Claims carried in the access token issued by auth-service. */
export interface AccessTokenClaims {
  sub: string;
  email: string;
}

type HeaderValue = string | string[] | undefined;

function single(value: HeaderValue): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  return v && v.trim() !== '' ? v.trim() : undefined;
}

/** Reads the identity set by the gateway; returns null for anonymous requests. */
export function readAuthUser(headers: Record<string, HeaderValue>): AuthUser | null {
  const id = single(headers[USER_ID_HEADER]);
  if (!id) return null;
  return { id, email: single(headers[USER_EMAIL_HEADER]) ?? '' };
}
