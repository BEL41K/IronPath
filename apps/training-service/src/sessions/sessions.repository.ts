import { conflict } from '@ironpath/shared';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, type Model, Types } from 'mongoose';
import { type OutboxEntry } from '../outbox/domain/outbox';
import { type SessionExercise, type WorkoutSession } from './domain/session';
import { type SessionDocument, SessionEntity } from './schemas/session.schema';

export type NewSession = Omit<WorkoutSession, 'id' | 'version'>;

const MONGO_DUPLICATE_KEY = 11000;

@Injectable()
export class SessionsRepository {
  constructor(@InjectModel(SessionEntity.name) private readonly model: Model<SessionEntity>) {}

  newId(): string {
    return new Types.ObjectId().toString();
  }

  /**
   * Fails with CONFLICT when the user already has an active workout (partial unique index).
   * An outbox entry, if given, is stored in the same document insert (atomic with the session).
   */
  async create(data: NewSession, outbox: OutboxEntry | null = null): Promise<WorkoutSession> {
    try {
      const doc = await this.model.create({
        ...data,
        exercises: toExerciseDocs(data.exercises),
        version: 0,
        outbox,
      });
      return toSession(doc);
    } catch (error) {
      if ((error as { code?: number }).code === MONGO_DUPLICATE_KEY) {
        throw conflict('You already have an active workout');
      }
      throw error;
    }
  }

  async findOwned(userId: string, id: string): Promise<WorkoutSession | null> {
    if (!isValidObjectId(id)) return null;
    const doc = await this.model.findOne({ _id: id, userId }).exec();
    return doc ? toSession(doc) : null;
  }

  async findActive(userId: string): Promise<WorkoutSession | null> {
    const doc = await this.model.findOne({ userId, status: 'IN_PROGRESS' }).exec();
    return doc ? toSession(doc) : null;
  }

  async listCompleted(
    userId: string,
    limit: number,
    offset: number,
  ): Promise<{ items: WorkoutSession[]; total: number }> {
    const filter = { userId, status: 'COMPLETED' as const };
    const [docs, total] = await Promise.all([
      this.model.find(filter).sort({ startedAt: -1 }).skip(offset).limit(limit).exec(),
      this.model.countDocuments(filter).exec(),
    ]);
    return { items: docs.map(toSession), total };
  }

  async findLastCompletedWithExercise(userId: string, exerciseId: string): Promise<WorkoutSession | null> {
    const doc = await this.model
      .findOne({ userId, status: 'COMPLETED', 'exercises.exerciseId': exerciseId })
      .sort({ startedAt: -1 })
      .exec();
    return doc ? toSession(doc) : null;
  }

  /**
   * Writes the whole aggregate if nobody changed it since it was read (optimistic locking).
   * An outbox entry, if given, is written by the same single-document update (SPEC §6).
   */
  async save(session: WorkoutSession, outbox: OutboxEntry | null = null): Promise<WorkoutSession> {
    const doc = await this.model
      .findOneAndUpdate(
        { _id: session.id, userId: session.userId, version: session.version },
        {
          $set: {
            name: session.name,
            status: session.status,
            finishedAt: session.finishedAt,
            durationSec: session.durationSec,
            notes: session.notes,
            exercises: toExerciseDocs(session.exercises),
            ...(outbox ? { outbox } : {}),
          },
          $inc: { version: 1 },
        },
        { returnDocument: 'after', runValidators: true },
      )
      .exec();
    if (!doc) throw conflict('Workout was changed concurrently, reload and retry');
    return toSession(doc);
  }

  async delete(userId: string, id: string): Promise<boolean> {
    if (!isValidObjectId(id)) return false;
    return (await this.model.deleteOne({ _id: id, userId }).exec()).deletedCount === 1;
  }
}

function toExerciseDocs(exercises: readonly SessionExercise[]) {
  return exercises.map((e) => ({
    exerciseId: e.exerciseId,
    order: e.order,
    restSeconds: e.restSeconds,
    sets: e.sets.map((s) => ({
      _id: new Types.ObjectId(s.id),
      reps: s.reps,
      weightKg: s.weightKg,
      completed: s.completed,
      rpe: s.rpe,
    })),
  }));
}

/** Maps a stored document to the domain aggregate (also used by the outbox relay). */
export function toSession(doc: SessionDocument): WorkoutSession {
  return {
    id: doc._id.toString(),
    userId: doc.userId,
    name: doc.name,
    planId: doc.planId ?? null,
    scheduledWorkoutId: doc.scheduledWorkoutId ?? null,
    status: doc.status,
    startedAt: doc.startedAt,
    finishedAt: doc.finishedAt ?? null,
    durationSec: doc.durationSec ?? null,
    notes: doc.notes ?? null,
    exercises: doc.exercises.map((e) => ({
      exerciseId: e.exerciseId,
      order: e.order,
      restSeconds: e.restSeconds,
      sets: e.sets.map((s) => ({
        id: s._id.toString(),
        reps: s.reps,
        weightKg: s.weightKg,
        completed: s.completed,
        rpe: s.rpe ?? null,
      })),
    })),
    version: doc.version,
  };
}
