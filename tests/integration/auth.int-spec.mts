import 'reflect-metadata';
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { parseEnv } from '@ironpath/shared';
import { type INestApplication } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { type Model } from 'mongoose';
import { AppModule } from '../../apps/auth-service/dist/app.module.js';
import { authEnvSchema } from '../../apps/auth-service/dist/config.js';
import { UserEntity } from '../../apps/auth-service/dist/users/schemas/user.schema.js';
import { errorCode, gql } from './support/graphql.mts';
import { BASE_ENV, startMongo, type TestMongo } from './support/mongo.mts';

const JWT_SECRET = 'integration-test-secret-0123456789';

interface AuthPayload {
  accessToken: string;
  user: { id: string; email: string; displayName: string };
}

const REGISTER = `mutation($i: RegisterInput!) { register(input: $i) { accessToken user { id email displayName } } }`;
const LOGIN = `mutation($i: LoginInput!) { login(input: $i) { accessToken user { id } } }`;

describe('auth-service: регистрация и вход (ФТ-01, НФТ-03)', () => {
  let mongo: TestMongo;
  let app: INestApplication;

  before(async () => {
    mongo = await startMongo();
    const config = parseEnv(authEnvSchema, { ...BASE_ENV, ...mongo.env, JWT_SECRET, JWT_TTL: '24h' });
    const moduleRef = await Test.createTestingModule({ imports: [AppModule.register(config)] }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    await app.init();
  });

  after(async () => {
    await app?.close();
    await mongo?.stop();
  });

  it('register stores a bcrypt hash (cost 10) and returns an HS256 token with a 24 h TTL', async () => {
    const res = await gql<{ register: AuthPayload }>(app, REGISTER, {
      i: { email: 'Ivan@Example.com', password: 'Secret-123', displayName: 'Иван' },
    });
    assert.equal(res.errors, undefined);
    const payload = res.data!.register;
    assert.equal(payload.user.email, 'ivan@example.com');

    const claims = jwt.verify(payload.accessToken, JWT_SECRET, { algorithms: ['HS256'] }) as jwt.JwtPayload;
    assert.equal(claims.sub, payload.user.id);
    assert.equal(claims.email, 'ivan@example.com');
    assert.equal(claims.exp! - claims.iat!, 24 * 3600);

    const users = app.get<Model<UserEntity>>(getModelToken(UserEntity.name));
    const stored = await users.findById(payload.user.id).lean();
    assert.ok(stored);
    assert.ok(!stored.passwordHash.includes('Secret-123'));
    assert.equal(bcrypt.getRounds(stored.passwordHash), 10);
  });

  it('rejects a second account with the same email (case-insensitive) with BAD_USER_INPUT (SPEC §5.1)', async () => {
    const res = await gql(app, REGISTER, {
      i: { email: 'IVAN@example.com', password: 'Other-123', displayName: 'Двойник' },
    });
    assert.equal(res.data, null);
    assert.equal(errorCode(res), 'BAD_USER_INPUT');
  });

  it('login succeeds with the right password and fails with UNAUTHENTICATED otherwise', async () => {
    const ok = await gql<{ login: AuthPayload }>(app, LOGIN, {
      i: { email: 'ivan@example.com', password: 'Secret-123' },
    });
    assert.equal(ok.errors, undefined);
    assert.equal(ok.data!.login.accessToken.split('.').length, 3);

    for (const i of [
      { email: 'ivan@example.com', password: 'wrong-password' },
      { email: 'nobody@example.com', password: 'Secret-123' },
    ]) {
      const bad = await gql(app, LOGIN, { i });
      assert.equal(errorCode(bad), 'UNAUTHENTICATED');
    }
  });

  it('me returns the caller identified by the gateway headers and null for anonymous requests', async () => {
    const login = await gql<{ login: AuthPayload }>(app, LOGIN, {
      i: { email: 'ivan@example.com', password: 'Secret-123' },
    });
    const userId = login.data!.login.user.id;

    const me = await gql<{ me: { id: string; displayName: string } | null }>(
      app,
      '{ me { id displayName } }',
      {},
      userId,
    );
    assert.deepEqual(me.data!.me, { id: userId, displayName: 'Иван' });

    const anonymous = await gql<{ me: unknown }>(app, '{ me { id } }');
    assert.equal(anonymous.data!.me, null);
  });
});
