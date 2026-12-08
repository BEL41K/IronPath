// Federation/auth/ownership acceptance test through the gateway (phase 1 criteria, SPEC §12).
// Usage: npm run test:e2e  (needs the services running: npm run start:services)
const GW = process.env.GATEWAY_URL ?? 'http://localhost:4000/graphql';
const results = [];
let failed = 0;

async function gql(query, variables = {}, { token, headers = {} } = {}) {
  const res = await fetch(GW, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: JSON.stringify({ query, variables }),
  });
  const body = await res.json();
  return { status: res.status, ...body };
}

function check(name, ok, detail = '') {
  results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed++;
}
const code = (r) => r.errors?.[0]?.extensions?.code;

const stamp = Date.now();
const userA = { email: `a${stamp}@test.ironpath`, password: 'Passw0rd!', displayName: 'Атлет А' };
const userB = { email: `b${stamp}@test.ironpath`, password: 'Passw0rd!', displayName: 'Атлет Б' };

/** Re-runs `query` until `done(result)` or the timeout: stats is eventually consistent (НФТ-02). */
async function poll(query, variables, options, done, timeoutMs = 3000) {
  const started = Date.now();
  for (;;) {
    const result = await gql(query, variables, options);
    if (done(result) || Date.now() - started >= timeoutMs)
      return { ...result, waitedMs: Date.now() - started };
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}

// --- health (subgraph ports follow the gateway port: 4000 → 4001..4004). In Compose and kind the
// subgraphs are internal only (SPEC §4.1): GATEWAY_ONLY_HEALTH=1 checks just the gateway.
const gatewayPort = Number(new URL(GW).port || 80);
const healthTargets =
  process.env.GATEWAY_ONLY_HEALTH === '1'
    ? [['gateway', 0]]
    : [
        ['gateway', 0],
        ['auth', 1],
        ['catalog', 2],
        ['training', 3],
        ['stats', 4],
      ];
for (const [name, offset] of healthTargets) {
  const r = await fetch(`http://localhost:${gatewayPort + offset}/health`);
  check(`GET /health ${name}`, r.status === 200, `HTTP ${r.status}`);
}

// --- ФТ-01 register/login, ФТ-02 me/profile
const REGISTER = `mutation($i: RegisterInput!) { register(input: $i) { accessToken user { id email displayName } } }`;
const regA = await gql(REGISTER, { i: userA });
const tokenA = regA.data?.register.accessToken;
check('register A', !!tokenA, regA.errors?.[0]?.message);
const regB = await gql(REGISTER, { i: userB });
const tokenB = regB.data?.register.accessToken;
check('register B', !!tokenB);
const dup = await gql(REGISTER, { i: userA });
check('duplicate email → BAD_USER_INPUT', code(dup) === 'BAD_USER_INPUT', code(dup));
const weak = await gql(REGISTER, { i: { ...userA, email: `w${stamp}@test.ironpath`, password: '123' } });
check('short password → BAD_USER_INPUT', code(weak) === 'BAD_USER_INPUT', weak.errors?.[0]?.message);
const login = await gql(`mutation($i: LoginInput!) { login(input: $i) { accessToken user { email } } }`, {
  i: { email: userA.email.toUpperCase(), password: userA.password },
});
check('login A (email case-insensitive)', !!login.data?.login.accessToken);
const badLogin = await gql(`mutation($i: LoginInput!) { login(input: $i) { accessToken } }`, {
  i: { email: userA.email, password: 'wrong-password' },
});
check('wrong password → UNAUTHENTICATED', code(badLogin) === 'UNAUTHENTICATED', code(badLogin));
const me = await gql(`{ me { id email displayName createdAt } }`, {}, { token: tokenA });
check('me (with token)', me.data?.me?.email === userA.email, me.data?.me?.displayName);
const meAnon = await gql(`{ me { id } }`);
check('me (anonymous) → null', meAnon.data?.me === null);
const prof = await gql(
  `mutation { updateProfile(input: { heightCm: 180, weightKg: 78.5, goal: HYPERTROPHY }) { heightCm weightKg goal } }`,
  {},
  { token: tokenA },
);
check(
  'updateProfile',
  prof.data?.updateProfile?.goal === 'HYPERTROPHY',
  JSON.stringify(prof.data?.updateProfile),
);

// --- ФТ-03/04 catalog
const all = await gql(`{ exercises { id name muscleGroup equipment isCustom } }`);
const exercises = all.data?.exercises ?? [];
check('exercises (anonymous)', exercises.length >= 50, `${exercises.length} exercises`);
const chest = await gql(`{ exercises(filter: { muscleGroup: CHEST, equipment: BARBELL }) { name } }`);
check(
  'filter CHEST+BARBELL',
  chest.data?.exercises.length > 0,
  chest.data?.exercises.map((e) => e.name).join(', '),
);
const search = await gql(`{ exercises(filter: { search: "жим" }) { name } }`);
check(
  'search "жим" (case-insensitive)',
  search.data?.exercises.length > 0,
  `${search.data?.exercises.length} found`,
);
const custom = await gql(
  `mutation { createCustomExercise(input: { name: "Жим Ларсена", muscleGroup: CHEST, equipment: BARBELL, type: WEIGHT_REPS }) { id isCustom } }`,
  {},
  { token: tokenA },
);
const customId = custom.data?.createCustomExercise.id;
check('createCustomExercise A', custom.data?.createCustomExercise.isCustom === true);
const bSees = await gql(`query($id: ID!) { exercise(id: $id) { id } }`, { id: customId }, { token: tokenB });
check('custom exercise of A invisible to B', bSees.data?.exercise === null);

const byName = (n) => exercises.find((e) => e.name === n)?.id;
const bench = byName('Жим штанги лёжа');
const ohp = byName('Жим штанги стоя');

// --- ФТ-05 plans
const plan = await gql(
  `mutation($i: PlanInput!) { createPlan(input: $i) { id name exercises { order targetSets exercise { id name muscleGroup } } } }`,
  {
    i: {
      name: 'Push — грудь/плечи/трицепс',
      color: '#84cc16',
      exercises: [
        { exerciseId: bench, targetSets: 3, targetReps: 8, targetWeightKg: 80, restSeconds: 120 },
        { exerciseId: ohp, targetSets: 3, targetReps: 10, targetWeightKg: 40 },
      ],
    },
  },
  { token: tokenA },
);
const planId = plan.data?.createPlan.id;
check(
  'createPlan: exercise names via Federation (training → catalog)',
  plan.data?.createPlan.exercises[0]?.exercise.name === 'Жим штанги лёжа',
  plan.data?.createPlan.exercises.map((e) => e.exercise.name).join(', '),
);
const dupPlan = await gql(
  `mutation($id: ID!) { duplicatePlan(id: $id) { id name } }`,
  { id: planId },
  { token: tokenA },
);
check(
  'duplicatePlan',
  dupPlan.data?.duplicatePlan.name.endsWith('(копия)'),
  dupPlan.data?.duplicatePlan.name,
);
const foreignPlan = await gql(`query($id: ID!) { plan(id: $id) { id } }`, { id: planId }, { token: tokenB });
check('B cannot read plan of A → null', foreignPlan.data?.plan === null);
const foreignUpdate = await gql(
  `mutation($id: ID!) { updatePlan(id: $id, input: { name: "hack", exercises: [] }) { id } }`,
  { id: planId },
  { token: tokenB },
);
check('B cannot update plan of A → NOT_FOUND', code(foreignUpdate) === 'NOT_FOUND', code(foreignUpdate));

// --- ФТ-06 schedule
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Moscow' }).format(new Date());
const sched = await gql(
  `mutation($p: ID!, $d: Date!) { schedulePlan(planId: $p, date: $d) { id date status plan { name } } }`,
  { p: planId, d: today },
  { token: tokenA },
);
check(
  'schedulePlan today → PLANNED',
  sched.data?.schedulePlan.status === 'PLANNED',
  JSON.stringify(sched.data?.schedulePlan),
);
const mySched = await gql(
  `query($f: Date!, $t: Date!) { mySchedule(from: $f, to: $t) { id status } }`,
  { f: today, t: today },
  { token: tokenA },
);
check('mySchedule', mySched.data?.mySchedule.length === 1);

// --- ФТ-07/09 session lifecycle
const SESSION_FIELDS = `id status totalSets totalVolumeKg exercises { order restSeconds exercise { name } sets { id reps weightKg completed } }`;
const start = await gql(
  `mutation($i: StartSessionInput!) { startSession(input: $i) { ${SESSION_FIELDS} } }`,
  { i: { scheduledWorkoutId: sched.data?.schedulePlan.id } },
  { token: tokenA },
);
const session = start.data?.startSession;
check(
  'startSession from schedule: plan sets copied',
  session?.exercises[0]?.sets.length === 3 && session.exercises[0].sets.every((s) => !s.completed),
  `${session?.exercises.length} exercises, ${session?.exercises[0]?.sets.length} empty sets in the first`,
);
const second = await gql(`mutation { startSession(input: {}) { id } }`, {}, { token: tokenA });
check('second active session → CONFLICT (partial unique index)', code(second) === 'CONFLICT', code(second));

const LOG = `mutation($s: ID!, $e: ID!, $i: SetInput!) { logSet(sessionId: $s, exerciseId: $e, input: $i) { totalSets totalVolumeKg } }`;
let logged;
for (const [reps, weightKg] of [
  [8, 80],
  [8, 82.5],
  [6, 85],
]) {
  logged = await gql(LOG, { s: session.id, e: bench, i: { reps, weightKg } }, { token: tokenA });
}
check('logSet ×3', logged.data?.logSet.totalSets === 3, `volume ${logged.data?.logSet.totalVolumeKg} kg`);
const firstSetId = session.exercises[0].sets[0].id;
const upd = await gql(
  `mutation($s: ID!, $id: ID!) { updateSet(sessionId: $s, setId: $id, input: { reps: 10, weightKg: 70, completed: true }) { totalSets } }`,
  { s: session.id, id: firstSetId },
  { token: tokenA },
);
check('updateSet (mark planned set completed)', upd.data?.updateSet.totalSets === 4);
const del = await gql(
  `mutation($s: ID!, $id: ID!) { deleteSet(sessionId: $s, setId: $id) { totalSets } }`,
  { s: session.id, id: session.exercises[0].sets[1].id },
  { token: tokenA },
);
check('deleteSet', del.data?.deleteSet.totalSets === 4);
const foreignLog = await gql(
  LOG,
  { s: session.id, e: bench, i: { reps: 1, weightKg: 1 } },
  { token: tokenB },
);
check('B cannot log into session of A → NOT_FOUND', code(foreignLog) === 'NOT_FOUND', code(foreignLog));

const done = await gql(
  `mutation($id: ID!) { completeSession(id: $id, notes: "Отличная тренировка") { status durationSec totalVolumeKg } }`,
  { id: session.id },
  { token: tokenA },
);
check(
  'completeSession',
  done.data?.completeSession.status === 'COMPLETED',
  JSON.stringify(done.data?.completeSession),
);
const schedAfter = await gql(
  `query($f: Date!, $t: Date!) { mySchedule(from: $f, to: $t) { status sessionId } }`,
  { f: today, t: today },
  { token: tokenA },
);
check('schedule entry → DONE', schedAfter.data?.mySchedule[0]?.status === 'DONE');

// --- Federation across 3 subgraphs: training (session) → catalog (_entities) → stats (_entities).
// newRecords is filled asynchronously (outbox → RabbitMQ → stats), so the query is polled.
const fed = await poll(
  `query($id: ID!) { session(id: $id) { id name plan { name } exercises { exercise { name muscleGroup } sets { reps weightKg } } newRecords { type value exercise { name } } } }`,
  { id: session.id },
  { token: tokenA },
  (r) => (r.data?.session?.newRecords.length ?? 0) > 0,
);
check(
  'session { exercises { exercise { name } } newRecords } via Federation',
  !fed.errors &&
    fed.data?.session.exercises[0].exercise.name === 'Жим штанги лёжа' &&
    fed.data.session.newRecords.length > 0,
  fed.errors
    ? JSON.stringify(fed.errors)
    : `plan="${fed.data.session.plan.name}", newRecords=${fed.data.session.newRecords
        .map((r) => `${r.type}=${r.value}`)
        .join(', ')} after ${fed.waitedMs} ms`,
);
const last = await gql(
  `query($e: ID!) { lastPerformance(exerciseId: $e) { sets { reps weightKg } } }`,
  { e: bench },
  { token: tokenA },
);
check(
  'lastPerformance',
  last.data?.lastPerformance?.sets.length === 4,
  JSON.stringify(last.data?.lastPerformance?.sets),
);
const hist = await gql(
  `{ mySessions(limit: 10) { total items { name totalVolumeKg } } }`,
  {},
  { token: tokenA },
);
check('mySessions', hist.data?.mySessions.total === 1, JSON.stringify(hist.data?.mySessions.items));
const foreignSession = await gql(
  `query($id: ID!) { session(id: $id) { id } }`,
  { id: session.id },
  { token: tokenB },
);
check('B cannot read session of A → null', foreignSession.data?.session === null);

const past = await gql(
  `mutation($i: PastWorkoutInput!) { logPastWorkout(input: $i) { status durationSec totalSets } }`,
  {
    i: {
      name: 'Вчера',
      startedAt: new Date(Date.now() - 86_400_000).toISOString(),
      durationMin: 60,
      exercises: [{ exerciseId: ohp, sets: [{ reps: 10, weightKg: 40 }] }],
    },
  },
  { token: tokenA },
);
check(
  'logPastWorkout',
  past.data?.logPastWorkout.status === 'COMPLETED',
  JSON.stringify(past.data?.logPastWorkout),
);
const future = await gql(
  `mutation($i: PastWorkoutInput!) { logPastWorkout(input: $i) { id } }`,
  {
    i: {
      name: 'Завтра',
      startedAt: new Date(Date.now() + 86_400_000).toISOString(),
      durationMin: 60,
      exercises: [{ exerciseId: ohp, sets: [] }],
    },
  },
  { token: tokenA },
);
check('logPastWorkout in the future → BAD_USER_INPUT', code(future) === 'BAD_USER_INPUT');

// --- stats read model built from the events of both workouts
const stats = await poll(
  `{ statsOverview { totalWorkouts currentStreakWeeks thisWeek { weekStart workouts } } personalRecords { type } }`,
  {},
  { token: tokenA },
  (r) => r.data?.statsOverview.totalWorkouts === 2,
);
check(
  'statsOverview / personalRecords (projection of 2 workouts)',
  !stats.errors &&
    stats.data.statsOverview.totalWorkouts === 2 &&
    stats.data.statsOverview.currentStreakWeeks >= 1 &&
    stats.data.personalRecords.length > 0,
  `${JSON.stringify(stats.data?.statsOverview)}, records=${stats.data?.personalRecords.length}`,
);

// --- deletions and cancellations (ФТ-04, ФТ-05, ФТ-06, ФТ-07, ФТ-09, ФТ-10)
const page = await gql(`{ mySessions(limit: 1, offset: 1) { total items { id } } }`, {}, { token: tokenA });
check(
  'mySessions pagination (limit 1, offset 1)',
  page.data?.mySessions.total === 2 && page.data.mySessions.items.length === 1,
  JSON.stringify(page.data?.mySessions),
);
const empty = await gql(
  `mutation { startSession(input: { name: "Свободная" }) { id exercises { order } } }`,
  {},
  { token: tokenA },
);
const emptyId = empty.data?.startSession.id;
check('startSession without a plan → no exercises', empty.data?.startSession.exercises.length === 0);
const added = await gql(
  `mutation($s: ID!, $e: ID!) { addSessionExercise(sessionId: $s, exerciseId: $e) { exercises { exercise { name } } } }`,
  { s: emptyId, e: bench },
  { token: tokenA },
);
check(
  'addSessionExercise',
  added.data?.addSessionExercise.exercises[0]?.exercise.name === 'Жим штанги лёжа',
  added.data?.addSessionExercise.exercises[0]?.exercise.name,
);
const discarded = await gql(
  `mutation($id: ID!) { discardSession(id: $id) }`,
  { id: emptyId },
  { token: tokenA },
);
const activeAfter = await gql(`{ activeSession { id } }`, {}, { token: tokenA });
check(
  'discardSession → no active session',
  discarded.data?.discardSession === true && activeAfter.data?.activeSession === null,
);
const tomorrow = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Moscow' }).format(
  new Date(Date.now() + 86_400_000),
);
const sched2 = await gql(
  `mutation($p: ID!, $d: Date!) { schedulePlan(planId: $p, date: $d) { id } }`,
  { p: planId, d: tomorrow },
  { token: tokenA },
);
const unsched = await gql(
  `mutation($id: ID!) { unschedule(id: $id) }`,
  { id: sched2.data?.schedulePlan.id },
  { token: tokenA },
);
const schedLeft = await gql(
  `query($f: Date!, $t: Date!) { mySchedule(from: $f, to: $t) { id } }`,
  { f: tomorrow, t: tomorrow },
  { token: tokenA },
);
check(
  'unschedule removes the entry',
  unsched.data?.unschedule === true && schedLeft.data?.mySchedule.length === 0,
);
const dupId = dupPlan.data?.duplicatePlan.id;
const delPlan = await gql(`mutation($id: ID!) { deletePlan(id: $id) }`, { id: dupId }, { token: tokenA });
const plansLeft = await gql(`{ myPlans { id } }`, {}, { token: tokenA });
check(
  'deletePlan hides the plan from myPlans',
  delPlan.data?.deletePlan === true && !plansLeft.data?.myPlans.some((p) => p.id === dupId),
  `${plansLeft.data?.myPlans.length} plans left`,
);
const foreignDelEx = await gql(
  `mutation($id: ID!) { deleteCustomExercise(id: $id) }`,
  { id: customId },
  { token: tokenB },
);
check('B cannot delete custom exercise of A', foreignDelEx.data?.deleteCustomExercise !== true);
const delEx = await gql(
  `mutation($id: ID!) { deleteCustomExercise(id: $id) }`,
  { id: customId },
  { token: tokenA },
);
check('deleteCustomExercise', delEx.data?.deleteCustomExercise === true);

// --- НФТ-03 security at the edge
const forged = await gql(`{ myPlans { id } }`, {}, { headers: { 'x-user-id': regA.data.register.user.id } });
check('forged x-user-id without token → UNAUTHENTICATED', code(forged) === 'UNAUTHENTICATED', code(forged));
const forgedB = await gql(
  `{ myPlans { id } }`,
  {},
  { token: tokenB, headers: { 'x-user-id': regA.data.register.user.id } },
);
check(
  "forged x-user-id with token of B → still B's data",
  forgedB.data?.myPlans.length === 0,
  `${forgedB.data?.myPlans.length} plans`,
);
const badToken = await gql(`{ me { id } }`, {}, { token: 'not.a.jwt' });
check(
  'invalid token → UNAUTHENTICATED, HTTP 401',
  code(badToken) === 'UNAUTHENTICATED' && badToken.status === 401,
  `HTTP ${badToken.status}`,
);
const deep = await gql(
  `{ mySessions { items { plan { exercises { exercise { id } } } exercises { sets { id } } } } }`,
  {},
  { token: tokenA },
);
check('depth 5 query allowed', !deep.errors);
// The schema has no cycles, so a valid query cannot exceed depth 8; depth-limit works on the AST,
// so an over-deep selection must be rejected by this rule (alongside regular field validation).
const tooDeep = await gql(
  '{ me { a { b { c { d { e { f { g { h { i } } } } } } } } } }',
  {},
  { token: tokenA },
);
const depthError = tooDeep.errors?.find((e) => /exceeds maximum operation depth/.test(e.message));
check('depth 10 query → rejected by depth limit (8)', !!depthError, depthError?.message);

console.log(results.join('\n'));
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
