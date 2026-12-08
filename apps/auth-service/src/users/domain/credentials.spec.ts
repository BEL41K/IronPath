import { describe, expect, it } from '@jest/globals';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { BCRYPT_COST, hashPassword, verifyPassword } from './password';
import { issueAccessToken } from './token';

const SECRET = 'unit-test-secret-0123456789';

describe('password (НФТ-03)', () => {
  it('hashes with bcrypt cost 10 and a random salt', async () => {
    const [a, b] = await Promise.all([hashPassword('Secret-123'), hashPassword('Secret-123')]);
    expect(BCRYPT_COST).toBe(10);
    expect(bcrypt.getRounds(a)).toBe(10);
    expect(a).not.toBe(b);
    expect(a).not.toContain('Secret-123');
  });

  it('verifies only the original password', async () => {
    const hash = await hashPassword('Secret-123');
    await expect(verifyPassword('Secret-123', hash)).resolves.toBe(true);
    await expect(verifyPassword('secret-123', hash)).resolves.toBe(false);
    await expect(verifyPassword('', hash)).resolves.toBe(false);
  });
});

describe('access token (НФТ-03)', () => {
  const user = { id: '6b174e914065c790db6665c6', email: 'ivan@example.com' };

  it('is an HS256 JWT with sub/email claims and the configured TTL', () => {
    const token = issueAccessToken(user, SECRET, '24h');
    const header = JSON.parse(Buffer.from(token.split('.')[0]!, 'base64url').toString()) as { alg: string };
    expect(header.alg).toBe('HS256');
    const claims = jwt.verify(token, SECRET, { algorithms: ['HS256'] }) as jwt.JwtPayload;
    expect(claims).toMatchObject({ sub: user.id, email: user.email });
    expect(claims.exp! - claims.iat!).toBe(24 * 3600);
  });

  it('is rejected with another secret, another algorithm or after expiry', () => {
    const token = issueAccessToken(user, SECRET, '24h');
    expect(() => jwt.verify(token, 'another-secret-0123456789')).toThrow(jwt.JsonWebTokenError);
    expect(() => jwt.verify(token, SECRET, { algorithms: ['RS256'] })).toThrow(jwt.JsonWebTokenError);
    const expired = issueAccessToken(user, SECRET, '-1s');
    expect(() => jwt.verify(expired, SECRET)).toThrow(jwt.TokenExpiredError);
  });
});
