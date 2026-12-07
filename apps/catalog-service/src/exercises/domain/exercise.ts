import { type Equipment, type ExerciseType, type MuscleGroup } from '@ironpath/shared';

export interface Exercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  equipment: Equipment;
  type: ExerciseType;
  instructions: string | null;
  isCustom: boolean;
  /** Author of a custom exercise; null for system exercises. */
  ownerId: string | null;
}

/** System exercises are public; custom ones are visible only to their author. */
export function isVisibleTo(exercise: Exercise, userId: string | null): boolean {
  return exercise.ownerId === null || exercise.ownerId === userId;
}

/** Escapes user input before it is used inside a RegExp. */
export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
