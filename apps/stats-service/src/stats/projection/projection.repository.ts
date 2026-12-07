import { type RecordType } from '@ironpath/shared';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { type Model } from 'mongoose';
import { type WorkoutFact } from '../domain/facts';
import { type PersonalRecord } from '../domain/models';
import { recordKey } from '../domain/records';
import {
  DeletedSessionEntity,
  PersonalRecordEntity,
  ProcessedEventEntity,
  RecordEventEntity,
  WorkoutFactEntity,
} from '../schemas/stats.schemas';

const MONGO_DUPLICATE_KEY = 11000;

function isDuplicateKey(error: unknown): boolean {
  return (error as { code?: number }).code === MONGO_DUPLICATE_KEY;
}

export interface CurrentRecord {
  value: number;
  sessionId: string;
}

/** Write side of the stats projection, used only by the event consumer. */
@Injectable()
export class ProjectionRepository {
  constructor(
    @InjectModel(WorkoutFactEntity.name) private readonly facts: Model<WorkoutFactEntity>,
    @InjectModel(PersonalRecordEntity.name) private readonly records: Model<PersonalRecordEntity>,
    @InjectModel(RecordEventEntity.name) private readonly recordEvents: Model<RecordEventEntity>,
    @InjectModel(ProcessedEventEntity.name) private readonly processed: Model<ProcessedEventEntity>,
    @InjectModel(DeletedSessionEntity.name) private readonly deletedSessions: Model<DeletedSessionEntity>,
  ) {}

  // ----- idempotency

  async isProcessed(eventId: string): Promise<boolean> {
    return (await this.processed.exists({ eventId }).exec()) !== null;
  }

  async markProcessed(eventId: string, type: string): Promise<void> {
    try {
      await this.processed.create({ eventId, type, processedAt: new Date() });
    } catch (error) {
      if (!isDuplicateKey(error)) throw error; // a concurrent consumer got there first
    }
  }

  async isSessionDeleted(sessionId: string): Promise<boolean> {
    return (await this.deletedSessions.exists({ sessionId }).exec()) !== null;
  }

  async markSessionDeleted(sessionId: string): Promise<void> {
    await this.deletedSessions
      .updateOne({ sessionId }, { $setOnInsert: { sessionId, deletedAt: new Date() } }, { upsert: true })
      .exec();
  }

  // ----- facts

  /** Upsert by sessionId: applying the same WorkoutCompleted twice leaves one fact. */
  async upsertFact(fact: WorkoutFact): Promise<void> {
    await this.facts.replaceOne({ sessionId: fact.sessionId }, fact, { upsert: true }).exec();
  }

  async deleteFact(sessionId: string): Promise<WorkoutFact | null> {
    return this.facts.findOneAndDelete({ sessionId }).lean<WorkoutFact>().exec();
  }

  async factsWithExercises(userId: string, exerciseIds: readonly string[]): Promise<WorkoutFact[]> {
    return this.facts
      .find({ userId, 'exercises.exerciseId': { $in: exerciseIds } })
      .lean<WorkoutFact[]>()
      .exec();
  }

  // ----- records

  /** Current records of the given exercises, keyed by recordKey(exerciseId, type). */
  async currentRecords(userId: string, exerciseIds: readonly string[]): Promise<Map<string, CurrentRecord>> {
    const docs = await this.records
      .find({ userId, exerciseId: { $in: exerciseIds } }, { exerciseId: 1, type: 1, value: 1, sessionId: 1 })
      .lean<{ exerciseId: string; type: RecordType; value: number; sessionId: string }[]>()
      .exec();
    return new Map(
      docs.map((d) => [recordKey(d.exerciseId, d.type), { value: d.value, sessionId: d.sessionId }]),
    );
  }

  async exercisesWithRecordsOf(userId: string, sessionId: string): Promise<string[]> {
    return this.records.distinct('exerciseId', { userId, sessionId }).exec();
  }

  /**
   * Compare-and-set of a personal record: succeeds only if there is no record yet, the stored value is
   * lower, or it is this very session's record (replay). Atomic, so concurrent consumers cannot lower a
   * record; a stored higher value makes the upsert hit the unique index, which means "not a record".
   */
  async raiseRecord(record: PersonalRecord): Promise<boolean> {
    const { userId, exerciseId, type, value, sessionId } = record;
    try {
      const result = await this.records
        .updateOne(
          { userId, exerciseId, type, $or: [{ value: { $lt: value } }, { sessionId, value }] },
          { $set: record },
          { upsert: true },
        )
        .exec();
      return result.matchedCount + result.upsertedCount > 0;
    } catch (error) {
      if (isDuplicateKey(error)) return false;
      throw error;
    }
  }

  /** History entry behind WorkoutSession.newRecords; one per session, exercise and type. */
  async saveRecordEvent(record: PersonalRecord): Promise<void> {
    const { userId, exerciseId, type, sessionId } = record;
    await this.recordEvents
      .updateOne({ userId, sessionId, exerciseId, type }, { $set: record }, { upsert: true })
      .exec();
  }

  async deleteRecordEvents(sessionId: string): Promise<void> {
    await this.recordEvents.deleteMany({ sessionId }).exec();
  }

  /** Replaces the current records of the given exercises with recomputed ones. */
  async replaceRecords(
    userId: string,
    exerciseIds: readonly string[],
    records: readonly PersonalRecord[],
  ): Promise<void> {
    await this.records.deleteMany({ userId, exerciseId: { $in: exerciseIds } }).exec();
    if (records.length > 0) await this.records.insertMany(records);
  }
}
