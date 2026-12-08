import 'reflect-metadata';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, describe, it } from 'node:test';
import { parseEnv, RoutingKey, type WorkoutEvent } from '@ironpath/shared';
import { type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Types } from 'mongoose';
import { AppModule } from '../../apps/stats-service/dist/app.module.js';
import { statsEnvSchema } from '../../apps/stats-service/dist/config.js';
import { ProjectionService } from '../../apps/stats-service/dist/stats/projection/projection.service.js';
import { WorkoutEventsConsumer } from '../../apps/stats-service/dist/stats/projection/workout-events.consumer.js';
import { gql } from './support/graphql.mts';
import { BASE_ENV, RABBIT_ENV, startMongo, type TestMongo } from './support/mongo.mts';

const USER = new Types.ObjectId().toHexString();
const BENCH = new Types.ObjectId().toHexString();

/** A WorkoutCompleted event as training-service publishes it (SPEC §6): one exercise, all sets of `weightKg`. */
function completed(sessionId: string, weightKg: number, daysAgo: number): WorkoutEvent {
  const finishedAt = new Date(Date.now() - daysAgo * 86_400_000);
  const startedAt = new Date(finishedAt.getTime() - 3_600_000);
  return {
    eventId: randomUUID(),
    type: RoutingKey.WorkoutCompleted,
    version: 1,
    occurredAt: finishedAt.toISOString(),
    payload: {
      sessionId,
      userId: USER,
      name: 'Push',
      startedAt: startedAt.toISOString(),
      finishedAt: finishedAt.toISOString(),
      durationSec: 3600,
      exercises: [
        {
          exerciseId: BENCH,
          exerciseName: 'Жим штанги лёжа',
          muscleGroup: 'CHEST',
          type: 'WEIGHT_REPS',
          sets: [1, 2, 3].map(() => ({ reps: 5, weightKg })),
        },
      ],
    },
  };
}

const deleted = (sessionId: string): WorkoutEvent => ({
  eventId: randomUUID(),
  type: RoutingKey.WorkoutDeleted,
  version: 1,
  occurredAt: new Date().toISOString(),
  payload: { sessionId, userId: USER },
});

interface Snapshot {
  statsOverview: { totalWorkouts: number; totalVolumeKg: number };
  personalRecords: { type: string; value: number; sessionId: string }[];
}

describe('stats-service: проекция событий (ФТ-11, ФТ-13, НФТ-05)', () => {
  let mongo: TestMongo;
  let app: INestApplication;
  let projection: ProjectionService;

  const snapshot = async (): Promise<Snapshot> => {
    const res = await gql<Snapshot>(
      app,
      '{ statsOverview { totalWorkouts totalVolumeKg } personalRecords { type value sessionId } }',
      {},
      USER,
    );
    assert.equal(res.errors, undefined);
    return res.data!;
  };
  const record = (s: Snapshot, type: string) => s.personalRecords.find((r) => r.type === type);

  before(async () => {
    mongo = await startMongo();
    const config = parseEnv(statsEnvSchema, { ...BASE_ENV, ...mongo.env, ...RABBIT_ENV });
    const moduleRef = await Test.createTestingModule({ imports: [AppModule.register(config)] })
      // Events are handed to the projection directly instead of arriving from RabbitMQ.
      .overrideProvider(WorkoutEventsConsumer)
      .useValue({})
      .compile();
    app = moduleRef.createNestApplication({ logger: false });
    await app.init();
    projection = app.get(ProjectionService);
  });

  after(async () => {
    await app?.close();
    await mongo?.stop();
  });

  const light = new Types.ObjectId().toHexString();
  const heavy = new Types.ObjectId().toHexString();
  const lightEvent = completed(light, 100, 2);

  it('a completed workout becomes a fact and sets the first records', async () => {
    assert.equal(await projection.apply(lightEvent), 'applied');
    const s = await snapshot();
    assert.equal(s.statsOverview.totalWorkouts, 1);
    assert.equal(s.statsOverview.totalVolumeKg, 1500);
    assert.equal(record(s, 'MAX_WEIGHT')?.value, 100);
    assert.equal(record(s, 'SESSION_VOLUME')?.value, 1500);
  });

  it('the same event delivered again changes nothing (idempotent consumer)', async () => {
    const before = await snapshot();
    assert.equal(await projection.apply(lightEvent), 'duplicate');
    assert.equal(await projection.apply(lightEvent), 'duplicate');
    assert.deepEqual(await snapshot(), before);
  });

  it('a heavier workout raises MAX_WEIGHT; deleting it restores the previous record', async () => {
    assert.equal(await projection.apply(completed(heavy, 110, 1)), 'applied');
    let s = await snapshot();
    assert.equal(s.statsOverview.totalWorkouts, 2);
    assert.deepEqual(record(s, 'MAX_WEIGHT'), { type: 'MAX_WEIGHT', value: 110, sessionId: heavy });

    assert.equal(await projection.apply(deleted(heavy)), 'applied');
    s = await snapshot();
    assert.equal(s.statsOverview.totalWorkouts, 1);
    assert.equal(s.statsOverview.totalVolumeKg, 1500);
    assert.deepEqual(record(s, 'MAX_WEIGHT'), { type: 'MAX_WEIGHT', value: 100, sessionId: light });
  });

  it('a completion that arrives after the deletion of the same workout is ignored', async () => {
    const late = new Types.ObjectId().toHexString();
    assert.equal(await projection.apply(deleted(late)), 'applied');
    assert.equal(await projection.apply(completed(late, 150, 0)), 'applied');
    const s = await snapshot();
    assert.equal(s.statsOverview.totalWorkouts, 1);
    assert.equal(record(s, 'MAX_WEIGHT')?.value, 100);
  });
});
