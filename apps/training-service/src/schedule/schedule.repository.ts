import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, type Model } from 'mongoose';
import { type ScheduledWorkout } from './domain/schedule';
import { type ScheduledWorkoutDocument, ScheduledWorkoutEntity } from './schemas/scheduled-workout.schema';

@Injectable()
export class ScheduleRepository {
  constructor(
    @InjectModel(ScheduledWorkoutEntity.name) private readonly model: Model<ScheduledWorkoutEntity>,
  ) {}

  async listRange(userId: string, from: string, to: string): Promise<ScheduledWorkout[]> {
    const docs = await this.model
      .find({ userId, date: { $gte: from, $lte: to } })
      .sort({ date: 1, createdAt: 1 })
      .exec();
    return docs.map(toEntry);
  }

  async findOwned(userId: string, id: string): Promise<ScheduledWorkout | null> {
    if (!isValidObjectId(id)) return null;
    const doc = await this.model.findOne({ _id: id, userId }).exec();
    return doc ? toEntry(doc) : null;
  }

  async create(userId: string, planId: string, date: string): Promise<ScheduledWorkout> {
    return toEntry(await this.model.create({ userId, planId, date }));
  }

  async delete(userId: string, id: string): Promise<boolean> {
    if (!isValidObjectId(id)) return false;
    return (await this.model.deleteOne({ _id: id, userId }).exec()).deletedCount === 1;
  }

  /** Links a session only if the entry is still free (atomic guard against double start). */
  async linkSession(userId: string, id: string, sessionId: string): Promise<boolean> {
    const result = await this.model
      .updateOne({ _id: id, userId, sessionId: null, completedAt: null }, { $set: { sessionId } })
      .exec();
    return result.modifiedCount === 1;
  }

  async markCompleted(sessionId: string, completedAt: Date): Promise<void> {
    await this.model.updateOne({ sessionId }, { $set: { completedAt } }).exec();
  }

  /** Session discarded or deleted: the entry becomes PLANNED/MISSED again. */
  async detachSession(sessionId: string): Promise<void> {
    await this.model.updateOne({ sessionId }, { $set: { sessionId: null, completedAt: null } }).exec();
  }
}

function toEntry(doc: ScheduledWorkoutDocument): ScheduledWorkout {
  return {
    id: doc._id.toString(),
    userId: doc.userId,
    planId: doc.planId,
    date: doc.date,
    sessionId: doc.sessionId ?? null,
    completedAt: doc.completedAt ?? null,
  };
}
