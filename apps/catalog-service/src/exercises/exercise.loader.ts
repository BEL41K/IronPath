import DataLoader from 'dataloader';
import { type Exercise } from './domain/exercise';
import { type ExercisesRepository } from './exercises.repository';

export type ExerciseLoader = DataLoader<string, Exercise | null>;

/** Per-request loader: N entity references from the gateway become one database query. */
export function createExerciseLoader(repository: ExercisesRepository): ExerciseLoader {
  return new DataLoader<string, Exercise | null>((ids) => repository.findByIdsOrdered(ids));
}
