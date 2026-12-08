// Event pipeline acceptance test (phase 2, SPEC §6, §12): outbox → RabbitMQ → stats projection.
// - НФТ-02: latency from completeSession to updated statistics (p50/p95 over N workouts);
// - НФТ-05: redelivery of the very same message does not change the numbers (idempotent consumer);
// - invalid message → dead-letter queue stats.dlq;
// - deleteSession → personal records recomputed, newRecords of the deleted workout gone.
// Usage: npm run test:e2e:events (needs the running services, the Compose RabbitMQ management API on
// :15673 or RABBITMQ_MANAGEMENT_URL (kind: http://localhost:15672) and the
// RABBITMQ_USER/RABBITMQ_PASSWORD from the environment or .env).
import { existsSync } from 'node:fs';

if (existsSync('.env')) process.loadEnvFile('.env');
const GW = process.env.GATEWAY_URL ?? 'http://localhost:4000/graphql';
const MGMT = process.env.RABBITMQ_MANAGEMENT_URL ?? 'http://localhost:15673';
const RUNS = Number(process.env.LATENCY_RUNS ?? 20);
const CAPTURE_QUEUE = `e2e.capture.${Date.now()}`;
const results = [];
let failed = 0;

function check(name, ok, detail = '') {
  results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed++;
}

let token;
async function gql(query, variables = {}) {
  const res = await fetch(GW, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ query, variables }),
  });
  const body = await res.json();
  if (body.errors) throw new Error(`${body.errors[0].message} (${query.slice(0, 60)}…)`);
  return body.data;
}

const auth = Buffer.from(`${process.env.RABBITMQ_USER}:${process.env.RABBITMQ_PASSWORD}`).toString('base64');
async function rabbit(method, path, body) {
  const res = await fetch(`${MGMT}/api${path}`, {
    method,
    headers: { authorization: `Basic ${auth}`, 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`RabbitMQ ${method} ${path}: HTTP ${res.status} ${text}`);
  return text ? JSON.parse(text) : null;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function waitFor(read, done, timeoutMs = 5000, everyMs = 50) {
  const started = performance.now();
  for (;;) {
    const value = await read();
    if (done(value)) return { value, ms: Math.round(performance.now() - started) };
    if (performance.now() - started > timeoutMs) return { value, ms: null };
    await sleep(everyMs);
  }
}
const percentile = (sorted, p) =>
  sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)];

const OVERVIEW = `{ statsOverview { totalWorkouts totalVolumeKg currentStreakWeeks } personalRecords { exercise { id } type value sessionId } }`;
const overview = () => gql(OVERVIEW);
const recordOf = (o, exerciseId, type) =>
  o.personalRecords.find((r) => r.exercise.id === exerciseId && r.type === type);

// --- setup: fresh user, exercises
const stamp = Date.now();
token = (
  await gql(`mutation($i: RegisterInput!) { register(input: $i) { accessToken } }`, {
    i: { email: `events${stamp}@test.ironpath`, password: 'Passw0rd!', displayName: 'Events E2E' },
  })
).register.accessToken;
const { exercises } = await gql(`{ exercises { id name } }`);
const bench = exercises.find((e) => e.name === 'Жим штанги лёжа').id;
const squat = exercises.find((e) => e.name === 'Приседания со штангой').id;

// A copy of every workout event goes to a temporary queue, so the exact message can be re-published.
await rabbit('PUT', `/queues/%2F/${CAPTURE_QUEUE}`, { durable: false, auto_delete: false });
try {
  await rabbit('POST', `/bindings/%2F/e/ironpath.events/q/${CAPTURE_QUEUE}`, {
    routing_key: 'training.workout.*',
  });

  // --- НФТ-02: completeSession → statsOverview.totalWorkouts incremented
  const latencies = [];
  const recordLatencies = [];
  for (let i = 0; i < RUNS; i++) {
    const { startSession } = await gql(`mutation { startSession(input: { name: "Замер ${i + 1}" }) { id } }`);
    await gql(`mutation($s: ID!, $e: ID!) { addSessionExercise(sessionId: $s, exerciseId: $e) { id } }`, {
      s: startSession.id,
      e: squat,
    });
    await gql(
      `mutation($s: ID!, $e: ID!, $i: SetInput!) { logSet(sessionId: $s, exerciseId: $e, input: $i) { id } }`,
      { s: startSession.id, e: squat, i: { reps: 5, weightKg: 60 + i * 2.5 } },
    );
    const before = (await overview()).statsOverview.totalWorkouts;
    const t0 = performance.now();
    await gql(`mutation($id: ID!) { completeSession(id: $id) { id } }`, { id: startSession.id });
    const completedMs = performance.now() - t0;
    const stats = await waitFor(overview, (o) => o.statsOverview.totalWorkouts === before + 1);
    latencies.push(stats.ms === null ? Infinity : stats.ms + Math.round(completedMs));
    const records = await waitFor(
      () => gql(`query($id: ID!) { session(id: $id) { newRecords { type } } }`, { id: startSession.id }),
      (r) => r.session.newRecords.length > 0,
    );
    recordLatencies.push(records.ms ?? Infinity);
  }
  const sorted = [...latencies].sort((a, b) => a - b);
  const p50 = percentile(sorted, 50);
  const p95 = percentile(sorted, 95);
  check(
    `НФТ-02 completeSession → statsOverview updated, p95 ≤ 3000 ms (n=${RUNS})`,
    p95 <= 3000,
    `p50=${p50} ms, p95=${p95} ms, max=${sorted.at(-1)} ms; newRecords visible after +${Math.max(...recordLatencies)} ms max`,
  );

  // --- НФТ-05: the same message delivered twice
  const { logPastWorkout: past } = await gql(
    `mutation($i: PastWorkoutInput!) { logPastWorkout(input: $i) { id } }`,
    {
      i: {
        name: 'Жим',
        startedAt: new Date(Date.now() - 2 * 86_400_000).toISOString(),
        durationMin: 50,
        exercises: [
          {
            exerciseId: bench,
            sets: [
              { reps: 5, weightKg: 100 },
              { reps: 3, weightKg: 105 },
            ],
          },
        ],
      },
    },
  );
  await waitFor(overview, (o) => o.personalRecords.some((r) => r.sessionId === past.id));
  // Drain the capture queue and keep the message of this workout.
  const captured = await rabbit('POST', `/queues/%2F/${CAPTURE_QUEUE}/get`, {
    count: 1000,
    ackmode: 'ack_requeue_false',
    encoding: 'auto',
  });
  const message = captured.find((m) => JSON.parse(m.payload).payload.sessionId === past.id);
  check('captured the WorkoutCompleted message of the workout', !!message, message?.routing_key);
  const event = JSON.parse(message.payload);
  const statsBefore = await overview();
  const factsBefore = JSON.stringify(statsBefore);
  for (let i = 0; i < 2; i++) {
    const published = await rabbit('POST', '/exchanges/%2F/ironpath.events/publish', {
      routing_key: message.routing_key,
      payload: message.payload,
      payload_encoding: 'string',
      properties: { delivery_mode: 2, content_type: 'application/json', message_id: event.eventId },
    });
    check(`re-published event ${event.eventId} (#${i + 1})`, published.routed === true);
  }
  await sleep(1500); // the consumer acks duplicates in a few ms; give it ample time
  const statsAfter = await overview();
  check(
    'redelivered event does not change statistics (idempotent consumer)',
    JSON.stringify(statsAfter) === factsBefore,
    `totalWorkouts ${statsBefore.statsOverview.totalWorkouts} → ${statsAfter.statsOverview.totalWorkouts}, ` +
      `totalVolumeKg ${statsBefore.statsOverview.totalVolumeKg} → ${statsAfter.statsOverview.totalVolumeKg}, ` +
      `records ${statsBefore.personalRecords.length} → ${statsAfter.personalRecords.length}`,
  );

  // --- invalid message → stats.dlq
  const dlqBefore = (await rabbit('GET', '/queues/%2F/stats.dlq')).messages ?? 0;
  await rabbit('POST', '/exchanges/%2F/ironpath.events/publish', {
    routing_key: 'training.workout.completed',
    payload: '{"eventId":"broken","type":"training.workout.completed"}',
    payload_encoding: 'string',
    properties: { delivery_mode: 2, message_id: 'broken' },
  });
  const dlq = await waitFor(
    () => rabbit('GET', '/queues/%2F/stats.dlq'),
    (q) => (q.messages ?? 0) > dlqBefore,
    10_000,
    500, // the management API refreshes queue stats every few seconds
  );
  check(
    'invalid message → nack without requeue → stats.dlq',
    dlq.ms !== null,
    `stats.dlq: ${dlq.value.messages} msg`,
  );
  await rabbit('POST', '/queues/%2F/stats.dlq/get', {
    count: 1,
    ackmode: 'ack_requeue_false',
    encoding: 'auto',
  });

  // --- deleteSession → records recomputed
  const { logPastWorkout: heavier } = await gql(
    `mutation($i: PastWorkoutInput!) { logPastWorkout(input: $i) { id } }`,
    {
      i: {
        name: 'Жим (тяжёлый)',
        startedAt: new Date(Date.now() - 86_400_000).toISOString(),
        durationMin: 50,
        exercises: [{ exerciseId: bench, sets: [{ reps: 2, weightKg: 110 }] }],
      },
    },
  );
  const raised = await waitFor(overview, (o) => recordOf(o, bench, 'MAX_WEIGHT')?.value === 110);
  check(
    'heavier workout → new MAX_WEIGHT record',
    raised.ms !== null,
    `MAX_WEIGHT = 110 kg after ${raised.ms} ms`,
  );
  const t0 = performance.now();
  await gql(`mutation($id: ID!) { deleteSession(id: $id) }`, { id: heavier.id });
  const restored = await waitFor(overview, (o) => recordOf(o, bench, 'MAX_WEIGHT')?.value === 105);
  const maxWeight = recordOf(restored.value, bench, 'MAX_WEIGHT');
  check(
    'deleteSession → MAX_WEIGHT recomputed from remaining workouts',
    restored.ms !== null && maxWeight.sessionId === past.id,
    `MAX_WEIGHT 110 → ${maxWeight?.value} kg (session ${maxWeight?.sessionId}) after ${Math.round(performance.now() - t0)} ms`,
  );
  const gone = await gql(`query($id: ID!) { session(id: $id) { id } }`, { id: heavier.id });
  check('deleted workout is gone from training', gone.session === null);
} finally {
  await rabbit('DELETE', `/queues/%2F/${CAPTURE_QUEUE}`);
}

console.log(results.join('\n'));
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
