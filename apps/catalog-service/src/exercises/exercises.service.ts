import { notFound, validate } from '@ironpath/shared';
import { Injectable } from '@nestjs/common';
import { type Exercise, isVisibleTo } from './domain/exercise';
import { createExerciseInputSchema, exerciseFilterSchema } from './dto/exercise.inputs';
import { ExercisesRepository } from './exercises.repository';

@Injectable()
export class ExercisesService {
  constructor(private readonly exercises: ExercisesRepository) {}

  /** System exercises plus the caller's custom ones (anonymous callers see only system ones). */
  list(userId: string | null, rawFilter: unknown): Promise<Exercise[]> {
    const filter = validate(exerciseFilterSchema, rawFilter);
    return this.exercises.find({
      userId,
      search: filter?.search || undefined,
      muscleGroup: filter?.muscleGroup ?? undefined,
      equipment: filter?.equipment ?? undefined,
    });
  }

  async get(userId: string | null, id: string): Promise<Exercise | null> {
    const exercise = await this.exercises.findById(id);
    return exercise && isVisibleTo(exercise, userId) ? exercise : null;
  }

  createCustom(userId: string, rawInput: unknown): Promise<Exercise> {
    const input = validate(createExerciseInputSchema, rawInput);
    return this.exercises.createCustom({
      name: input.name,
      muscleGroup: input.muscleGroup,
      secondaryMuscles: input.secondaryMuscles ?? [],
      equipment: input.equipment,
      type: input.type,
      instructions: input.instructions ?? null,
      ownerId: userId,
    });
  }

  async deleteCustom(userId: string, id: string): Promise<boolean> {
    if (!(await this.exercises.deleteCustom(id, userId))) throw notFound('Exercise');
    return true;
  }
}
