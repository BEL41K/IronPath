import { type Equipment, type MuscleGroup } from '@ironpath/shared';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, type Model, type QueryFilter } from 'mongoose';
import { escapeRegExp, type Exercise } from './domain/exercise';
import { type ExerciseDocument, ExerciseEntity } from './schemas/exercise.schema';
import { type SeedExercise } from './seed/system-exercises';

export interface ExerciseQuery {
  userId: string | null;
  search?: string;
  muscleGroup?: MuscleGroup;
  equipment?: Equipment;
}

export type NewCustomExercise = Omit<Exercise, 'id' | 'isCustom' | 'ownerId'> & { ownerId: string };

@Injectable()
export class ExercisesRepository {
  constructor(@InjectModel(ExerciseEntity.name) private readonly model: Model<ExerciseEntity>) {}

  async find(query: ExerciseQuery): Promise<Exercise[]> {
    const filter: QueryFilter<ExerciseEntity> = {
      ownerId: query.userId ? { $in: [null, query.userId] } : null,
    };
    if (query.muscleGroup) filter.muscleGroup = query.muscleGroup;
    if (query.equipment) filter.equipment = query.equipment;
    if (query.search) filter.name = { $regex: escapeRegExp(query.search), $options: 'i' };
    const docs = await this.model.find(filter).sort({ name: 1 }).collation({ locale: 'ru' }).exec();
    return docs.map(toExercise);
  }

  async findById(id: string): Promise<Exercise | null> {
    if (!isValidObjectId(id)) return null;
    const doc = await this.model.findById(id).exec();
    return doc ? toExercise(doc) : null;
  }

  /** One $in query for a batch of ids; result order matches `ids`, missing ids map to null. */
  async findByIdsOrdered(ids: readonly string[]): Promise<(Exercise | null)[]> {
    const valid = ids.filter((id) => isValidObjectId(id));
    const docs = await this.model.find({ _id: { $in: valid } }).exec();
    const byId = new Map(docs.map((doc) => [doc._id.toString(), toExercise(doc)]));
    return ids.map((id) => byId.get(id) ?? null);
  }

  async createCustom(data: NewCustomExercise): Promise<Exercise> {
    return toExercise(await this.model.create({ ...data, instructions: data.instructions ?? undefined }));
  }

  async deleteCustom(id: string, ownerId: string): Promise<boolean> {
    if (!isValidObjectId(id)) return false;
    const result = await this.model.deleteOne({ _id: id, ownerId }).exec();
    return result.deletedCount === 1;
  }

  /** Idempotent: upserts system exercises by slug. Returns the number of inserted documents. */
  async upsertSystem(exercises: readonly SeedExercise[]): Promise<number> {
    const result = await this.model.bulkWrite(
      exercises.map((exercise) => ({
        updateOne: {
          filter: { slug: exercise.slug },
          update: { $set: { ...exercise, ownerId: null } },
          upsert: true,
        },
      })),
    );
    return result.upsertedCount;
  }
}

function toExercise(doc: ExerciseDocument): Exercise {
  return {
    id: doc._id.toString(),
    name: doc.name,
    muscleGroup: doc.muscleGroup,
    secondaryMuscles: doc.secondaryMuscles ?? [],
    equipment: doc.equipment,
    type: doc.type,
    instructions: doc.instructions ?? null,
    isCustom: doc.ownerId !== null,
    ownerId: doc.ownerId ?? null,
  };
}
