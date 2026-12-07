/**
 * Domain enums shared by every subgraph. Values MUST stay identical to the GraphQL SDL enums,
 * otherwise supergraph composition fails (SPEC §5).
 */

export const MUSCLE_GROUPS = [
  'CHEST',
  'BACK',
  'SHOULDERS',
  'BICEPS',
  'TRICEPS',
  'FOREARMS',
  'QUADS',
  'HAMSTRINGS',
  'GLUTES',
  'CALVES',
  'CORE',
  'FULL_BODY',
  'CARDIO',
] as const;
export type MuscleGroup = (typeof MUSCLE_GROUPS)[number];

export const EQUIPMENT = [
  'BARBELL',
  'DUMBBELL',
  'MACHINE',
  'CABLE',
  'BODYWEIGHT',
  'KETTLEBELL',
  'BAND',
  'OTHER',
] as const;
export type Equipment = (typeof EQUIPMENT)[number];

export const EXERCISE_TYPES = ['WEIGHT_REPS', 'BODYWEIGHT_REPS'] as const;
export type ExerciseType = (typeof EXERCISE_TYPES)[number];

export const FITNESS_GOALS = ['STRENGTH', 'HYPERTROPHY', 'ENDURANCE', 'WEIGHT_LOSS', 'GENERAL'] as const;
export type FitnessGoal = (typeof FITNESS_GOALS)[number];

export const RECORD_TYPES = ['MAX_WEIGHT', 'EST_1RM', 'SESSION_VOLUME', 'MAX_REPS'] as const;
export type RecordType = (typeof RECORD_TYPES)[number];
