import { type Equipment, type ExerciseType, type MuscleGroup } from '@ironpath/shared';

/** System catalog. `slug` is the stable key for the idempotent upsert; never change existing slugs. */
export interface SeedExercise {
  slug: string;
  name: string;
  muscleGroup: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  equipment: Equipment;
  type: ExerciseType;
  instructions?: string;
}

function ex(
  slug: string,
  name: string,
  muscleGroup: MuscleGroup,
  secondaryMuscles: MuscleGroup[],
  equipment: Equipment,
  instructions?: string,
  type: ExerciseType = equipment === 'BODYWEIGHT' ? 'BODYWEIGHT_REPS' : 'WEIGHT_REPS',
): SeedExercise {
  return {
    slug,
    name,
    muscleGroup,
    secondaryMuscles,
    equipment,
    type,
    ...(instructions ? { instructions } : {}),
  };
}

export const SYSTEM_EXERCISES: readonly SeedExercise[] = [
  // Chest
  ex(
    'bench-press',
    'Жим штанги лёжа',
    'CHEST',
    ['TRICEPS', 'SHOULDERS'],
    'BARBELL',
    'Лопатки сведены, стопы упираются в пол. Опустите гриф к нижней части груди и выжмите вверх.',
  ),
  ex(
    'incline-bench-press',
    'Жим штанги на наклонной скамье',
    'CHEST',
    ['SHOULDERS', 'TRICEPS'],
    'BARBELL',
    'Наклон скамьи 30–45°. Опускайте гриф к верхней части груди.',
  ),
  ex('dumbbell-bench-press', 'Жим гантелей лёжа', 'CHEST', ['TRICEPS', 'SHOULDERS'], 'DUMBBELL'),
  ex(
    'incline-dumbbell-press',
    'Жим гантелей на наклонной скамье',
    'CHEST',
    ['SHOULDERS', 'TRICEPS'],
    'DUMBBELL',
  ),
  ex(
    'dumbbell-fly',
    'Разведение гантелей лёжа',
    'CHEST',
    [],
    'DUMBBELL',
    'Локти слегка согнуты и зафиксированы, движение только в плечевом суставе.',
  ),
  ex('cable-crossover', 'Сведение рук в кроссовере', 'CHEST', [], 'CABLE'),
  ex('chest-press-machine', 'Жим от груди в тренажёре', 'CHEST', ['TRICEPS'], 'MACHINE'),
  ex(
    'push-up',
    'Отжимания от пола',
    'CHEST',
    ['TRICEPS', 'SHOULDERS', 'CORE'],
    'BODYWEIGHT',
    'Корпус прямой, опускайтесь до касания грудью пола.',
  ),
  ex('dips', 'Отжимания на брусьях', 'CHEST', ['TRICEPS', 'SHOULDERS'], 'BODYWEIGHT'),

  // Back
  ex(
    'deadlift',
    'Становая тяга',
    'BACK',
    ['HAMSTRINGS', 'GLUTES', 'FOREARMS'],
    'BARBELL',
    'Спина нейтральная, гриф идёт вдоль ног. Начинайте движение ногами, завершайте разгибанием таза.',
  ),
  ex(
    'barbell-row',
    'Тяга штанги в наклоне',
    'BACK',
    ['BICEPS'],
    'BARBELL',
    'Наклон корпуса около 45°, тяните гриф к поясу, сводя лопатки.',
  ),
  ex(
    'pull-up',
    'Подтягивания',
    'BACK',
    ['BICEPS'],
    'BODYWEIGHT',
    'Хват чуть шире плеч, подтягивайтесь до уровня подбородка над перекладиной.',
  ),
  ex('chin-up', 'Подтягивания обратным хватом', 'BACK', ['BICEPS'], 'BODYWEIGHT'),
  ex('lat-pulldown', 'Тяга верхнего блока', 'BACK', ['BICEPS'], 'CABLE'),
  ex('seated-cable-row', 'Тяга горизонтального блока', 'BACK', ['BICEPS'], 'CABLE'),
  ex('dumbbell-row', 'Тяга гантели в наклоне', 'BACK', ['BICEPS'], 'DUMBBELL'),
  ex('t-bar-row', 'Т-тяга', 'BACK', ['BICEPS'], 'BARBELL'),
  ex('hyperextension', 'Гиперэкстензия', 'BACK', ['GLUTES', 'HAMSTRINGS'], 'BODYWEIGHT'),

  // Shoulders
  ex(
    'overhead-press',
    'Жим штанги стоя',
    'SHOULDERS',
    ['TRICEPS', 'CORE'],
    'BARBELL',
    'Ягодицы и пресс напряжены, выжимайте гриф вертикально над головой.',
  ),
  ex('seated-dumbbell-press', 'Жим гантелей сидя', 'SHOULDERS', ['TRICEPS'], 'DUMBBELL'),
  ex(
    'lateral-raise',
    'Махи гантелями в стороны',
    'SHOULDERS',
    [],
    'DUMBBELL',
    'Поднимайте гантели до уровня плеч, не раскачивая корпус.',
  ),
  ex('rear-delt-fly', 'Разведение гантелей в наклоне', 'SHOULDERS', ['BACK'], 'DUMBBELL'),
  ex('face-pull', 'Тяга каната к лицу', 'SHOULDERS', ['BACK'], 'CABLE'),
  ex('upright-row', 'Тяга штанги к подбородку', 'SHOULDERS', [], 'BARBELL'),
  ex('shoulder-press-machine', 'Жим вверх в тренажёре', 'SHOULDERS', ['TRICEPS'], 'MACHINE'),
  ex('band-pull-apart', 'Разведение эспандера перед собой', 'SHOULDERS', ['BACK'], 'BAND'),

  // Biceps
  ex(
    'barbell-curl',
    'Подъём штанги на бицепс',
    'BICEPS',
    ['FOREARMS'],
    'BARBELL',
    'Локти прижаты к корпусу, без рывков корпусом.',
  ),
  ex('dumbbell-curl', 'Подъём гантелей на бицепс', 'BICEPS', ['FOREARMS'], 'DUMBBELL'),
  ex('hammer-curl', 'Молотковые сгибания', 'BICEPS', ['FOREARMS'], 'DUMBBELL'),
  ex('preacher-curl', 'Сгибания на скамье Скотта', 'BICEPS', [], 'BARBELL'),
  ex('cable-curl', 'Сгибания рук на блоке', 'BICEPS', [], 'CABLE'),

  // Triceps
  ex('close-grip-bench-press', 'Жим штанги узким хватом', 'TRICEPS', ['CHEST'], 'BARBELL'),
  ex('skull-crusher', 'Французский жим лёжа', 'TRICEPS', [], 'BARBELL'),
  ex('triceps-pushdown', 'Разгибания рук на блоке', 'TRICEPS', [], 'CABLE'),
  ex('overhead-triceps-extension', 'Разгибание гантели из-за головы', 'TRICEPS', [], 'DUMBBELL'),

  // Forearms
  ex('wrist-curl', 'Сгибания запястий со штангой', 'FOREARMS', [], 'BARBELL'),
  ex('reverse-curl', 'Сгибания рук обратным хватом', 'FOREARMS', ['BICEPS'], 'BARBELL'),

  // Quads
  ex(
    'back-squat',
    'Приседания со штангой',
    'QUADS',
    ['GLUTES', 'HAMSTRINGS', 'CORE'],
    'BARBELL',
    'Гриф на трапециях, колени по направлению носков, опускайтесь до параллели бедра с полом или ниже.',
  ),
  ex('front-squat', 'Фронтальные приседания', 'QUADS', ['GLUTES', 'CORE'], 'BARBELL'),
  ex(
    'leg-press',
    'Жим ногами',
    'QUADS',
    ['GLUTES'],
    'MACHINE',
    'Поясница прижата к спинке, не разгибайте колени полностью в верхней точке.',
  ),
  ex('leg-extension', 'Разгибания ног в тренажёре', 'QUADS', [], 'MACHINE'),
  ex('bulgarian-split-squat', 'Болгарские выпады', 'QUADS', ['GLUTES'], 'DUMBBELL'),
  ex('goblet-squat', 'Гоблет-приседания', 'QUADS', ['GLUTES'], 'KETTLEBELL'),
  ex('walking-lunge', 'Выпады с гантелями', 'QUADS', ['GLUTES', 'HAMSTRINGS'], 'DUMBBELL'),

  // Hamstrings
  ex(
    'romanian-deadlift',
    'Румынская тяга',
    'HAMSTRINGS',
    ['GLUTES', 'BACK'],
    'BARBELL',
    'Колени слегка согнуты, таз уводится назад, гриф скользит по бёдрам.',
  ),
  ex('leg-curl', 'Сгибания ног лёжа', 'HAMSTRINGS', [], 'MACHINE'),

  // Glutes
  ex('hip-thrust', 'Ягодичный мост со штангой', 'GLUTES', ['HAMSTRINGS'], 'BARBELL'),
  ex('kettlebell-swing', 'Махи гирей', 'GLUTES', ['HAMSTRINGS', 'CORE'], 'KETTLEBELL'),

  // Calves
  ex('standing-calf-raise', 'Подъёмы на носки стоя', 'CALVES', [], 'MACHINE'),
  ex('seated-calf-raise', 'Подъёмы на носки сидя', 'CALVES', [], 'MACHINE'),

  // Core
  ex('crunch', 'Скручивания', 'CORE', [], 'BODYWEIGHT'),
  ex('hanging-leg-raise', 'Подъём ног в висе', 'CORE', [], 'BODYWEIGHT'),
  ex('cable-crunch', 'Скручивания на блоке', 'CORE', [], 'CABLE'),
  ex('ab-wheel-rollout', 'Ролик для пресса', 'CORE', ['SHOULDERS'], 'OTHER', undefined, 'BODYWEIGHT_REPS'),

  // Full body
  ex('power-clean', 'Взятие штанги на грудь', 'FULL_BODY', ['QUADS', 'BACK', 'SHOULDERS'], 'BARBELL'),
  ex('thruster', 'Трастеры', 'FULL_BODY', ['QUADS', 'SHOULDERS'], 'BARBELL'),
  ex('burpee', 'Бёрпи', 'FULL_BODY', ['CHEST', 'QUADS'], 'BODYWEIGHT'),
];
