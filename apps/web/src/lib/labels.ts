import type {
  Equipment,
  ExerciseType,
  FitnessGoal,
  MuscleGroup,
  RecordType,
  ScheduleStatus,
} from '@/generated/graphql';

export const MUSCLE_GROUPS: readonly MuscleGroup[] = [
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
];

export const MUSCLE_LABEL: Record<MuscleGroup, string> = {
  CHEST: 'Грудь',
  BACK: 'Спина',
  SHOULDERS: 'Плечи',
  BICEPS: 'Бицепс',
  TRICEPS: 'Трицепс',
  FOREARMS: 'Предплечья',
  QUADS: 'Квадрицепсы',
  HAMSTRINGS: 'Бицепс бедра',
  GLUTES: 'Ягодицы',
  CALVES: 'Икры',
  CORE: 'Пресс',
  FULL_BODY: 'Всё тело',
  CARDIO: 'Кардио',
};

export const EQUIPMENT: readonly Equipment[] = [
  'BARBELL',
  'DUMBBELL',
  'MACHINE',
  'CABLE',
  'BODYWEIGHT',
  'KETTLEBELL',
  'BAND',
  'OTHER',
];

export const EQUIPMENT_LABEL: Record<Equipment, string> = {
  BARBELL: 'Штанга',
  DUMBBELL: 'Гантели',
  MACHINE: 'Тренажёр',
  CABLE: 'Блок',
  BODYWEIGHT: 'Свой вес',
  KETTLEBELL: 'Гиря',
  BAND: 'Резинка',
  OTHER: 'Другое',
};

export const EXERCISE_TYPE_LABEL: Record<ExerciseType, string> = {
  WEIGHT_REPS: 'Вес × повторы',
  BODYWEIGHT_REPS: 'Повторы с весом тела',
};

export const GOALS: readonly FitnessGoal[] = [
  'STRENGTH',
  'HYPERTROPHY',
  'ENDURANCE',
  'WEIGHT_LOSS',
  'GENERAL',
];

export const GOAL_LABEL: Record<FitnessGoal, string> = {
  STRENGTH: 'Сила',
  HYPERTROPHY: 'Мышечная масса',
  ENDURANCE: 'Выносливость',
  WEIGHT_LOSS: 'Снижение веса',
  GENERAL: 'Общая форма',
};

export const RECORD_LABEL: Record<RecordType, string> = {
  MAX_WEIGHT: 'Макс. вес',
  EST_1RM: 'Расч. 1ПМ',
  SESSION_VOLUME: 'Объём за тренировку',
  MAX_REPS: 'Макс. повторы',
};

export const SCHEDULE_STATUS_LABEL: Record<ScheduleStatus, string> = {
  PLANNED: 'Запланирована',
  DONE: 'Выполнена',
  MISSED: 'Пропущена',
};

/** Plan colour presets (PlanInput.color must be #RRGGBB). */
export const PLAN_COLORS: readonly string[] = [
  '#b8f23a',
  '#ff8a3d',
  '#4cc9f0',
  '#f72585',
  '#a78bfa',
  '#facc15',
  '#34d399',
  '#f87171',
];
