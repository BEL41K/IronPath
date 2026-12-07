/**
 * Demo data (SPEC §11.3), created only through the public GraphQL API of the gateway, so statistics are
 * built by the real pipeline: training outbox → RabbitMQ → stats projection.
 *
 * - user demo@ironpath.ru / Demo12345! (Тимофей, 180 cm, 78 kg, HYPERTROPHY);
 * - plans Push / Pull / Legs;
 * - 10 weeks of history (Mon/Wed/Fri) with +2.5 kg progression every 1–2 weeks, noise and two skipped weeks;
 * - the current week up to today, schedule for the next 2 weeks.
 * Idempotent: an existing demo user keeps its account, its plans, schedule and workouts are recreated.
 *
 * Usage: npm run seed  (GATEWAY_URL defaults to http://localhost:4000/graphql)
 */
const GATEWAY_URL = process.env.GATEWAY_URL ?? 'http://localhost:4000/graphql';
const TIME_ZONE = process.env.APP_TZ ?? 'Europe/Moscow';
const DEMO = { email: 'demo@ironpath.ru', password: 'Demo12345!', displayName: 'Тимофей' };
const HISTORY_WEEKS = 10;
/** Weeks ago (1 = last week) without workouts: makes streaks interesting. */
const SKIPPED_WEEKS = new Set([6, 2]);
const STATS_TIMEOUT_MS = 120_000;

// ---------------------------------------------------------------- GraphQL client

interface GraphQLResponse<T> {
  data?: T;
  errors?: { message: string; extensions?: { code?: string } }[];
}

// No parameter properties: Node's type stripping supports only erasable TypeScript syntax.
class GraphQLRequestError extends Error {
  readonly code: string | undefined;

  constructor(message: string, code: string | undefined) {
    super(message);
    this.code = code;
  }
}

let token: string | null = null;

async function gql<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const response = await fetch(GATEWAY_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ query, variables }),
  });
  const body = (await response.json()) as GraphQLResponse<T>;
  if (body.errors?.length || !body.data) {
    const first = body.errors?.[0];
    throw new GraphQLRequestError(first?.message ?? `HTTP ${response.status}`, first?.extensions?.code);
  }
  return body.data;
}

// ---------------------------------------------------------------- helpers

/** Deterministic PRNG (mulberry32): the same demo data on every run. */
function prng(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const random = prng(20261207);
const randomInt = (min: number, max: number) => min + Math.floor(random() * (max - min + 1));

function dayInZone(instant: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(instant);
}

function addDays(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function mondayOf(day: string): string {
  const shift = (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;
  return addDays(day, -shift);
}

/** Local evening time in APP_TZ (Moscow has no DST: UTC+3) as an instant. */
function eveningOf(day: string, minutesAfter1800: number): Date {
  const utcHour = 18 - 3;
  return new Date(
    Date.parse(`${day}T${String(utcHour).padStart(2, '0')}:00:00Z`) + minutesAfter1800 * 60_000,
  );
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// ---------------------------------------------------------------- program

interface ExerciseSpec {
  name: string;
  sets: number;
  reps: number;
  /** Starting working weight 10 weeks ago; null for bodyweight exercises. */
  startKg: number | null;
  restSeconds: number;
}

interface PlanSpec {
  name: string;
  description: string;
  color: string;
  /** Day of the week: 0 = Monday. */
  weekday: number;
  exercises: ExerciseSpec[];
}

const PLANS: PlanSpec[] = [
  {
    name: 'Push — грудь/плечи/трицепс',
    description: 'Жимовой день: базовые жимы и изоляция на плечи и трицепс.',
    color: '#84cc16',
    weekday: 0,
    exercises: [
      { name: 'Жим штанги лёжа', sets: 4, reps: 8, startKg: 70, restSeconds: 150 },
      { name: 'Жим гантелей на наклонной скамье', sets: 3, reps: 10, startKg: 24, restSeconds: 120 },
      { name: 'Жим штанги стоя', sets: 3, reps: 8, startKg: 40, restSeconds: 120 },
      { name: 'Махи гантелями в стороны', sets: 3, reps: 12, startKg: 10, restSeconds: 60 },
      { name: 'Разгибания рук на блоке', sets: 3, reps: 12, startKg: 25, restSeconds: 60 },
      { name: 'Отжимания на брусьях', sets: 3, reps: 10, startKg: null, restSeconds: 90 },
    ],
  },
  {
    name: 'Pull — спина/бицепс',
    description: 'Тяговый день: становая, подтягивания, тяги и бицепс.',
    color: '#f97316',
    weekday: 2,
    exercises: [
      { name: 'Становая тяга', sets: 3, reps: 5, startKg: 110, restSeconds: 180 },
      { name: 'Подтягивания', sets: 4, reps: 8, startKg: null, restSeconds: 120 },
      { name: 'Тяга штанги в наклоне', sets: 3, reps: 8, startKg: 60, restSeconds: 120 },
      { name: 'Тяга верхнего блока', sets: 3, reps: 10, startKg: 55, restSeconds: 90 },
      { name: 'Подъём штанги на бицепс', sets: 3, reps: 10, startKg: 30, restSeconds: 90 },
      { name: 'Молотковые сгибания', sets: 3, reps: 12, startKg: 14, restSeconds: 60 },
    ],
  },
  {
    name: 'Legs — ноги',
    description: 'День ног: присед, румынская тяга, жим ногами, икры.',
    color: '#06b6d4',
    weekday: 4,
    exercises: [
      { name: 'Приседания со штангой', sets: 4, reps: 6, startKg: 90, restSeconds: 180 },
      { name: 'Румынская тяга', sets: 3, reps: 8, startKg: 80, restSeconds: 150 },
      { name: 'Жим ногами', sets: 3, reps: 10, startKg: 160, restSeconds: 120 },
      { name: 'Сгибания ног лёжа', sets: 3, reps: 12, startKg: 40, restSeconds: 60 },
      { name: 'Подъёмы на носки стоя', sets: 4, reps: 15, startKg: 60, restSeconds: 60 },
    ],
  },
];

/** +2.5 kg every 1–2 weeks: per exercise, the number of increments reached by each week index. */
function progressionLevels(weeks: number): number[] {
  const levels: number[] = [];
  let level = 0;
  let weeksSinceIncrement = 0;
  for (let week = 0; week < weeks; week++) {
    if (week > 0) {
      weeksSinceIncrement++;
      if (weeksSinceIncrement >= 2 || random() < 0.5) {
        level++;
        weeksSinceIncrement = 0;
      }
    }
    levels.push(level);
  }
  return levels;
}

/** Barbell and machine lifts progress by 2.5 kg, light dumbbell/cable work by 1 kg. */
function weightStep(startKg: number): number {
  return startKg >= 40 ? 2.5 : 1;
}

/** Working weight at a progression level; light isolation work moves up at half the pace. */
function workingWeight(startKg: number, level: number): number {
  const steps = startKg >= 40 ? level : Math.floor(level / 2);
  return startKg + steps * weightStep(startKg);
}

interface SetInput {
  reps: number;
  weightKg: number;
  completed: boolean;
}

/** Working sets with noise: a rep more or less, a heavier top set now and then, rarely a failed set. */
function workoutSets(spec: ExerciseSpec, level: number, week: number): SetInput[] {
  if (spec.startKg === null) {
    const reps = spec.reps - 2 + Math.floor(week / 3);
    return Array.from({ length: spec.sets }, (_, i) => ({
      reps: Math.max(3, reps - i + randomInt(-1, 1)),
      weightKg: 0,
      completed: true,
    }));
  }
  const step = weightStep(spec.startKg);
  const working = workingWeight(spec.startKg, level);
  return Array.from({ length: spec.sets }, (_, i) => {
    const last = i === spec.sets - 1;
    const topSet = i === 0 && random() < 0.25;
    return {
      reps: Math.max(1, spec.reps + randomInt(-1, 1) - (last && random() < 0.4 ? 1 : 0) - (topSet ? 2 : 0)),
      weightKg: working + (topSet ? step : 0),
      completed: !(last && random() < 0.05),
    };
  });
}

// ---------------------------------------------------------------- steps

async function authenticate(): Promise<string> {
  const LOGIN = `mutation($i: LoginInput!) { login(input: $i) { accessToken user { id } } }`;
  try {
    const { login } = await gql<{ login: { accessToken: string; user: { id: string } } }>(LOGIN, {
      i: { email: DEMO.email, password: DEMO.password },
    });
    token = login.accessToken;
    console.log(`Demo user exists (${login.user.id}): recreating its data`);
    return login.user.id;
  } catch (error) {
    if (!(error instanceof GraphQLRequestError) || error.code !== 'UNAUTHENTICATED') throw error;
  }
  const { register } = await gql<{ register: { accessToken: string; user: { id: string } } }>(
    `mutation($i: RegisterInput!) { register(input: $i) { accessToken user { id } } }`,
    { i: DEMO },
  );
  token = register.accessToken;
  console.log(`Registered demo user ${register.user.id}`);
  return register.user.id;
}

async function resetData(today: string): Promise<void> {
  const { activeSession } = await gql<{ activeSession: { id: string } | null }>(`{ activeSession { id } }`);
  if (activeSession) await gql(`mutation($id: ID!) { discardSession(id: $id) }`, { id: activeSession.id });

  const { mySchedule } = await gql<{ mySchedule: { id: string }[] }>(
    `query($f: Date!, $t: Date!) { mySchedule(from: $f, to: $t) { id } }`,
    { f: addDays(today, -200), t: addDays(today, 200) },
  );
  for (const entry of mySchedule) await gql(`mutation($id: ID!) { unschedule(id: $id) }`, { id: entry.id });

  let deleted = 0;
  for (;;) {
    const { mySessions } = await gql<{ mySessions: { items: { id: string }[] } }>(
      `{ mySessions(limit: 100, offset: 0) { items { id } } }`,
    );
    if (mySessions.items.length === 0) break;
    for (const s of mySessions.items) {
      await gql(`mutation($id: ID!) { deleteSession(id: $id) }`, { id: s.id });
      deleted++;
    }
  }

  const { myPlans } = await gql<{ myPlans: { id: string }[] }>(`{ myPlans { id } }`);
  for (const plan of myPlans) await gql(`mutation($id: ID!) { deletePlan(id: $id) }`, { id: plan.id });
  console.log(
    `Removed ${deleted} workouts, ${mySchedule.length} schedule entries, ${myPlans.length} plans; waiting for stats…`,
  );

  // Deletions travel through the broker as well: start from an empty projection.
  await waitForStats((o) => o.totalWorkouts === 0 && o.records === 0, 'empty statistics');
}

interface StatsSnapshot {
  totalWorkouts: number;
  records: number;
}

async function waitForStats(done: (s: StatsSnapshot) => boolean, what: string): Promise<number> {
  const started = Date.now();
  for (;;) {
    const data = await gql<{ statsOverview: { totalWorkouts: number }; personalRecords: unknown[] }>(
      `{ statsOverview { totalWorkouts } personalRecords { type } }`,
    );
    const snapshot = {
      totalWorkouts: data.statsOverview.totalWorkouts,
      records: data.personalRecords.length,
    };
    if (done(snapshot)) return Date.now() - started;
    if (Date.now() - started > STATS_TIMEOUT_MS) {
      throw new Error(`Timed out waiting for ${what}: ${JSON.stringify(snapshot)}`);
    }
    await sleep(250);
  }
}

async function main(): Promise<void> {
  const today = dayInZone(new Date());
  const currentMonday = mondayOf(today);
  console.log(`Seeding demo data via ${GATEWAY_URL} (today ${today}, ${TIME_ZONE})`);

  await authenticate();
  await gql(`mutation($i: UpdateProfileInput!) { updateProfile(input: $i) { id } }`, {
    i: { displayName: DEMO.displayName, heightCm: 180, weightKg: 78, goal: 'HYPERTROPHY' },
  });
  await resetData(today);

  const { exercises } = await gql<{ exercises: { id: string; name: string }[] }>(`{ exercises { id name } }`);
  const exerciseId = new Map(exercises.map((e) => [e.name, e.id]));
  const idOf = (name: string): string => {
    const id = exerciseId.get(name);
    if (!id) throw new Error(`Exercise "${name}" is missing in the catalog`);
    return id;
  };

  const planIds = new Map<string, string>();
  for (const plan of PLANS) {
    const { createPlan } = await gql<{ createPlan: { id: string } }>(
      `mutation($i: PlanInput!) { createPlan(input: $i) { id } }`,
      {
        i: {
          name: plan.name,
          description: plan.description,
          color: plan.color,
          exercises: plan.exercises.map((e) => ({
            exerciseId: idOf(e.name),
            targetSets: e.sets,
            targetReps: e.reps,
            // Roughly the current working weight after ~10 weeks of progression.
            targetWeightKg: e.startKg === null ? null : workingWeight(e.startKg, 6),
            restSeconds: e.restSeconds,
          })),
        },
      },
    );
    planIds.set(plan.name, createPlan.id);
  }
  console.log(`Created ${planIds.size} plans`);

  // History: weeks ago 10 … 1 plus the current week up to now (index 0 = oldest week).
  const levels = new Map(
    PLANS.flatMap((p) => p.exercises).map((e) => [e.name, progressionLevels(HISTORY_WEEKS + 1)]),
  );
  const now = Date.now();
  let logged = 0;
  for (let weeksAgo = HISTORY_WEEKS; weeksAgo >= 0; weeksAgo--) {
    if (SKIPPED_WEEKS.has(weeksAgo)) continue;
    const week = HISTORY_WEEKS - weeksAgo;
    const monday = addDays(currentMonday, -7 * weeksAgo);
    for (const plan of PLANS) {
      const startedAt = eveningOf(addDays(monday, plan.weekday), randomInt(0, 60));
      const durationMin = randomInt(55, 80);
      if (startedAt.getTime() + durationMin * 60_000 > now) continue;
      await gql(`mutation($i: PastWorkoutInput!) { logPastWorkout(input: $i) { id } }`, {
        i: {
          name: plan.name,
          planId: planIds.get(plan.name),
          startedAt: startedAt.toISOString(),
          durationMin,
          exercises: plan.exercises.map((e) => ({
            exerciseId: idOf(e.name),
            sets: workoutSets(e, levels.get(e.name)?.[week] ?? 0, week),
          })),
        },
      });
      logged++;
    }
  }
  console.log(`Logged ${logged} past workouts (skipped weeks: ${[...SKIPPED_WEEKS].join(', ')} weeks ago)`);

  let scheduled = 0;
  for (let offset = 1; offset <= 14; offset++) {
    const date = addDays(today, offset);
    const weekday = (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;
    const plan = PLANS.find((p) => p.weekday === weekday);
    if (!plan) continue;
    await gql(`mutation($p: ID!, $d: Date!) { schedulePlan(planId: $p, date: $d) { id } }`, {
      p: planIds.get(plan.name),
      d: date,
    });
    scheduled++;
  }
  console.log(`Scheduled ${scheduled} workouts for the next 2 weeks`);

  const waited = await waitForStats((s) => s.totalWorkouts === logged, `${logged} workouts in stats`);
  const summary = await gql<{
    statsOverview: unknown;
    personalRecords: unknown[];
  }>(
    `{ statsOverview { totalWorkouts totalVolumeKg currentStreakWeeks longestStreakWeeks thisWeek { weekStart workouts totalVolumeKg } } personalRecords { type } }`,
  );
  console.log(`Statistics caught up ${waited} ms after the last workout was logged`);
  console.log(`statsOverview: ${JSON.stringify(summary.statsOverview)}`);
  console.log(`personalRecords: ${summary.personalRecords.length}`);
  console.log(`Done. Log in as ${DEMO.email} / ${DEMO.password}`);
}

await main();
