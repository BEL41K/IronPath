import { type AccessTokenClaims, type AuthUser } from '@ironpath/shared';
import { GraphQLError } from 'graphql';
import jwt from 'jsonwebtoken';

export interface GatewayContext {
  /** null for anonymous requests; subgraphs decide which operations are public. */
  user: AuthUser | null;
}

interface IncomingRequest {
  headers: Record<string, string | string[] | undefined>;
}

/**
 * Builds the request context at the edge (SPEC §7): a missing token gives an anonymous context,
 * an invalid or expired token is rejected with UNAUTHENTICATED (HTTP 401).
 */
export function createContextFactory(secret: string) {
  return ({ req }: { req: IncomingRequest }): GatewayContext => {
    const header = req.headers.authorization;
    const value = Array.isArray(header) ? header[0] : header;
    if (!value) return { user: null };

    const match = /^Bearer\s+(.+)$/i.exec(value.trim());
    if (!match) throw invalidToken('Authorization header must be "Bearer <token>"');

    try {
      const claims = jwt.verify(match[1], secret, { algorithms: ['HS256'] }) as Partial<AccessTokenClaims>;
      if (typeof claims.sub !== 'string' || typeof claims.email !== 'string')
        throw new Error('Malformed claims');
      return { user: { id: claims.sub, email: claims.email } };
    } catch {
      throw invalidToken('Invalid or expired token');
    }
  };
}

function invalidToken(message: string): GraphQLError {
  return new GraphQLError(message, { extensions: { code: 'UNAUTHENTICATED', http: { status: 401 } } });
}
