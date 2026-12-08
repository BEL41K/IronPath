import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, type Model } from 'mongoose';
import { type PlanExercise, type WorkoutPlan } from './domain/plan';
import { type PlanDocument, PlanEntity } from './schemas/plan.schema';

export interface PlanData {
  name: string;
  description: string | null;
  color: string | null;
  exercises: PlanExercise[];
}

@Injectable()
export class PlansRepository {
  constructor(@InjectModel(PlanEntity.name) private readonly model: Model<PlanEntity>) {}

  async listActive(userId: string): Promise<WorkoutPlan[]> {
    const docs = await this.model.find({ userId, deletedAt: null }).sort({ updatedAt: -1 }).exec();
    return docs.map(toPlan);
  }

  /** Includes soft-deleted plans: used to resolve plans referenced by history and schedule. */
  async findOwned(userId: string, id: string): Promise<WorkoutPlan | null> {
    if (!isValidObjectId(id)) return null;
    const doc = await this.model.findOne({ _id: id, userId }).exec();
    return doc ? toPlan(doc) : null;
  }

  async findActiveOwned(userId: string, id: string): Promise<WorkoutPlan | null> {
    if (!isValidObjectId(id)) return null;
    const doc = await this.model.findOne({ _id: id, userId, deletedAt: null }).exec();
    return doc ? toPlan(doc) : null;
  }

  async create(userId: string, data: PlanData): Promise<WorkoutPlan> {
    return toPlan(await this.model.create({ userId, ...data }));
  }

  async update(userId: string, id: string, data: PlanData): Promise<WorkoutPlan | null> {
    if (!isValidObjectId(id)) return null;
    const doc = await this.model
      .findOneAndUpdate(
        { _id: id, userId, deletedAt: null },
        { $set: data },
        { returnDocument: 'after', runValidators: true },
      )
      .exec();
    return doc ? toPlan(doc) : null;
  }

  async softDelete(userId: string, id: string): Promise<boolean> {
    if (!isValidObjectId(id)) return false;
    const result = await this.model
      .updateOne({ _id: id, userId, deletedAt: null }, { $set: { deletedAt: new Date() } })
      .exec();
    return result.modifiedCount === 1;
  }
}

function toPlan(doc: PlanDocument): WorkoutPlan {
  return {
    id: doc._id.toString(),
    userId: doc.userId,
    name: doc.name,
    description: doc.description ?? null,
    color: doc.color ?? null,
    exercises: doc.exercises.map((e) => ({
      exerciseId: e.exerciseId,
      order: e.order,
      targetSets: e.targetSets,
      targetReps: e.targetReps,
      targetWeightKg: e.targetWeightKg ?? null,
      restSeconds: e.restSeconds,
      notes: e.notes ?? null,
    })),
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    deletedAt: doc.deletedAt ?? null,
  };
}
