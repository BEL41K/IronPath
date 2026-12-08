import { type WorkoutDeletedV1 } from '@ironpath/shared';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { type Model } from 'mongoose';
import { type WorkoutSession } from '../sessions/domain/session';
import { SessionEntity } from '../sessions/schemas/session.schema';
import { toSession } from '../sessions/sessions.repository';
import { type OutboxEntry } from './domain/outbox';
import { OutboxTombstoneEntity } from './schemas/outbox.schema';

export type OutboxSource = 'session' | 'tombstone';

export interface DueEvent {
  source: OutboxSource;
  /** Document id in its collection. */
  id: string;
}

export interface ClaimedSessionEvent {
  source: 'session';
  id: string;
  entry: OutboxEntry;
  session: WorkoutSession;
}

export interface ClaimedTombstoneEvent {
  source: 'tombstone';
  id: string;
  entry: OutboxEntry;
  payload: WorkoutDeletedV1;
  createdAt: Date;
}

export type ClaimedEvent = ClaimedSessionEvent | ClaimedTombstoneEvent;

/** Unpublished entries whose (re)try time has come. */
const dueFilter = (now: Date) => ({ 'outbox.published': false, 'outbox.nextAttemptAt': { $lte: now } });

/**
 * Data access of the outbox relay. Several relay instances may run (training has 2 replicas), so an
 * entry is claimed by moving `nextAttemptAt` forward (a lease) with a conditional update.
 */
@Injectable()
export class OutboxRepository {
  constructor(
    @InjectModel(SessionEntity.name) private readonly sessions: Model<SessionEntity>,
    @InjectModel(OutboxTombstoneEntity.name) private readonly tombstones: Model<OutboxTombstoneEntity>,
  ) {}

  /** Due events; oldest workouts first, so that stats sees them in chronological order. */
  async findDue(now: Date, limit: number): Promise<DueEvent[]> {
    const [sessions, tombstones] = await Promise.all([
      this.sessions.find(dueFilter(now), { _id: 1 }).sort({ startedAt: 1 }).limit(limit).lean().exec(),
      this.tombstones.find(dueFilter(now), { _id: 1 }).sort({ createdAt: 1 }).limit(limit).lean().exec(),
    ]);
    return [
      ...sessions.map((d) => ({ source: 'session' as const, id: d._id.toString() })),
      ...tombstones.map((d) => ({ source: 'tombstone' as const, id: d._id.toString() })),
    ];
  }

  /** Takes a lease on the entry; null if another relay instance was faster. */
  async claim(due: DueEvent, now: Date, leaseUntil: Date): Promise<ClaimedEvent | null> {
    const filter = { _id: due.id, ...dueFilter(now) };
    const update = { $set: { 'outbox.nextAttemptAt': leaseUntil } };
    if (due.source === 'session') {
      const doc = await this.sessions.findOneAndUpdate(filter, update, { returnDocument: 'after' }).exec();
      if (!doc?.outbox) return null;
      return { source: 'session', id: due.id, entry: toEntry(doc.outbox), session: toSession(doc) };
    }
    const doc = await this.tombstones.findOneAndUpdate(filter, update, { returnDocument: 'after' }).exec();
    if (!doc) return null;
    return {
      source: 'tombstone',
      id: due.id,
      entry: toEntry(doc.outbox),
      payload: { sessionId: doc.sessionId, userId: doc.userId },
      createdAt: doc.createdAt,
    };
  }

  async markPublished(event: ClaimedEvent, now: Date): Promise<void> {
    const filter = { _id: event.id, 'outbox.eventId': event.entry.eventId };
    const update = {
      $set: { 'outbox.published': true, 'outbox.publishedAt': now, 'outbox.lastError': null },
    };
    if (event.source === 'session') await this.sessions.updateOne(filter, update).exec();
    else await this.tombstones.updateOne(filter, update).exec();
  }

  async markFailed(event: ClaimedEvent, nextAttemptAt: Date, error: string): Promise<void> {
    const filter = { _id: event.id, 'outbox.eventId': event.entry.eventId };
    const update = {
      $inc: { 'outbox.attempts': 1 },
      $set: { 'outbox.nextAttemptAt': nextAttemptAt, 'outbox.lastError': error.slice(0, 500) },
    };
    if (event.source === 'session') await this.sessions.updateOne(filter, update).exec();
    else await this.tombstones.updateOne(filter, update).exec();
  }

  /** WorkoutDeleted outlives the session document, so it waits in a tombstone (SPEC §6). */
  async addTombstone(payload: WorkoutDeletedV1, entry: OutboxEntry): Promise<string> {
    const doc = await this.tombstones.create({ ...payload, outbox: entry });
    return doc._id.toString();
  }

  /** Makes a tombstone due now (it is created with a deferred start, see SessionsService.delete). */
  async releaseTombstone(id: string): Promise<void> {
    await this.tombstones
      .updateOne({ _id: id, 'outbox.published': false }, { $set: { 'outbox.nextAttemptAt': new Date() } })
      .exec();
  }

  async removeTombstone(id: string): Promise<void> {
    await this.tombstones.deleteOne({ _id: id }).exec();
  }
}

function toEntry(outbox: OutboxEntry): OutboxEntry {
  return {
    eventId: outbox.eventId,
    type: outbox.type,
    published: outbox.published,
    attempts: outbox.attempts,
    nextAttemptAt: outbox.nextAttemptAt,
    publishedAt: outbox.publishedAt ?? null,
    lastError: outbox.lastError ?? null,
  };
}
