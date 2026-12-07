import { type AccessTokenClaims } from '@ironpath/shared';
import jwt, { type SignOptions } from 'jsonwebtoken';

/** Issues an HS256 access token; the gateway verifies it with the same secret. */
export function issueAccessToken(user: { id: string; email: string }, secret: string, ttl: string): string {
  const claims: AccessTokenClaims = { sub: user.id, email: user.email };
  return jwt.sign(claims, secret, {
    algorithm: 'HS256',
    expiresIn: ttl as NonNullable<SignOptions['expiresIn']>,
  });
}
