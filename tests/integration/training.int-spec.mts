import 'reflect-metadata';
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { parseEnv } from '@ironpath/shared';
import { type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Types } from 'mongoose';
import { AppModule } from '../../apps/training-service/dist/app.module.js';
import { trainingEnvSchema } from '../../apps/training-service/dist/config.js';
import { EventPublisher } from '../../apps/training-service/dist/outbox/event-publisher.js';
import { OutboxRelay } from '../../apps/training-service/dist/outbox/outbox.relay.js';
import { errorCode, gql } from './support/graphql.mts';
import { BASE_ENV, RABBIT_ENV, startMongo, type TestMongo } from './support/mongo.mts';

const ALICE = new Types.ObjectId().toHexString();
const BOB = new Types.ObjectId().toHexString();
const BENCH = new Types.ObjectId().toHexString();

const CREATE_PLAN = `mutation($i: PlanInput!) { createPlan(input: $i) { id name } }`;
const START = `mutation($i: StartSessionInput!) { startSession(input: $i) { id status exercises { exercise { id } } } }`;

describe('training-service: владение данными и активная тренировка (ФТ-05, ФТ-07, НФТ-03, НФТ-05)', () => {
  let mongo: TestMongo;
  let app: INestApplication;
  let planId: string;
  let sessionId: string;

  before(async () => {
    mongo = await startMongo();
    const config = parseEnv(trainingEnvSchema, { ...BASE_ENV, ...mongo.env, ...RABBIT_ENV });
    const moduleRef = await Test.createTestingModule({ imports: [AppModule.register(config)] })
      // No broker here: events stay in the outbox, which is exactly what training guarantees on its own.
      .overrideProvider(OutboxRelay)
      .useValue({ kick: () => undefined })
      .overrideProvider(EventPublisher)
      .useValue({})
      .compile();
    app = moduleRef.createNestApplication({ logger: false });
    await app.init();

    const plan = await gql<{ createPlan: { id: string } }>(
      app,
      CREATE_PLAN,
      {
        i: {
          name: 'Push',
          exercises: [{ exerciseId: BENCH, targetSets: 3, targetReps: 5, targetWeightKg: 100 }],
        },
      },
      ALICE,
    );
    assert.equal(plan.errors, undefined);
    planId = plan.data!.createPlan.id;
  });

  after(async () => {
    await app?.close();
    await mongo?.stop();
  });

  it('anonymous requests get UNAUTHENTICATED', async () => {
    const res = await gql(app, '{ myPlans { id } }');
    assert.equal(errorCode(res), 'UNAUTHENTICATED');
  });

  it("another user neither sees nor changes someone else's plan (NOT_FOUND, existence not disclosed)", async () => {
    const own = await gql<{ plan: { id: string } | null }>(
      app,
      `query($id: ID!) { plan(id: $id) { id } }`,
      { id: planId },
      ALICE,
    );
    assert.equal(own.data!.plan!.id, planId);

    const foreign = await gql<{ plan: unknown }>(
      app,
      `query($id: ID!) { plan(id: $id) { id } }`,
      { id: planId },
      BOB,
    );
    assert.equal(foreign.data!.plan, null);

    const bobPlans = await gql<{ myPlans: unknown[] }>(app, '{ myPlans { id } }', {}, BOB);
    assert.deepEqual(bobPlans.data!.myPlans, []);

    const update = await gql(
      app,
      `mutation($id: ID!, $i: PlanInput!) { updatePlan(id: $id, input: $i) { id } }`,
      { id: planId, i: { name: 'Hijacked', exercises: [] } },
      BOB,
    );
    assert.equal(errorCode(update), 'NOT_FOUND');

    const remove = await gql(app, `mutation($id: ID!) { deletePlan(id: $id) }`, { id: planId }, BOB);
    assert.equal(errorCode(remove), 'NOT_FOUND');
  });

  it('a session started from a plan copies its exercises and is private to its owner', async () => {
    const res = await gql<{
      startSession: { id: string; status: string; exercises: { exercise: { id: string } }[] };
    }>(app, START, { i: { planId } }, ALICE);
    assert.equal(res.errors, undefined);
    const session = res.data!.startSession;
    assert.equal(session.status, 'IN_PROGRESS');
    assert.deepEqual(
      session.exercises.map((e) => e.exercise.id),
      [BENCH],
    );
    sessionId = session.id;

    const foreign = await gql<{ session: unknown }>(
      app,
      `query($id: ID!) { session(id: $id) { id } }`,
      { id: sessionId },
      BOB,
    );
    assert.equal(foreign.data!.session, null);
  });

  it('a second active workout of the same user is rejected with CONFLICT, other users are not affected', async () => {
    const second = await gql(app, START, { i: { name: 'Ещё одна' } }, ALICE);
    assert.equal(errorCode(second), 'CONFLICT');

    const bob = await gql<{ startSession: { id: string } }>(app, START, { i: { name: 'Bob' } }, BOB);
    assert.equal(bob.errors, undefined);
  });

  it('after completing the active workout a new one can be started', async () => {
    const logged = await gql<{ logSet: { totalSets: number } }>(
      app,
      `mutation($s: ID!, $e: ID!, $i: SetInput!) { logSet(sessionId: $s, exerciseId: $e, input: $i) { totalSets } }`,
      { s: sessionId, e: BENCH, i: { reps: 5, weightKg: 100 } },
      ALICE,
    );
    assert.equal(logged.errors, undefined);

    const done = await gql<{ completeSession: { status: string } }>(
      app,
      `mutation($id: ID!) { completeSession(id: $id) { status } }`,
      { id: sessionId },
      ALICE,
    );
    assert.equal(done.data!.completeSession.status, 'COMPLETED');

    const next = await gql<{ startSession: { status: string } }>(
      app,
      START,
      { i: { name: 'Следующая' } },
      ALICE,
    );
    assert.equal(next.data!.startSession.status, 'IN_PROGRESS');
  });
});
