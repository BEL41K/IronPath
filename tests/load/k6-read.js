// k6 read load test (SPEC §10.4, НФТ-01): 50 VU for 60 s against the gateway (directly or via web nginx).
// setup() logs in as the demo user (make seed); every iteration sends one of the read queries the UI
// uses most. GraphQL errors arrive with HTTP 200, so they are counted separately (graphql_errors).
//   docker run --rm -i grafana/k6 run -e BASE_URL=http://host.docker.internal:8080 - < tests/load/k6-read.js
import http from 'k6/http';
import { check, fail } from 'k6';
import { Rate } from 'k6/metrics';

const GQL = `${__ENV.BASE_URL || 'http://host.docker.internal:8080'}/graphql`;
const graphqlErrors = new Rate('graphql_errors');

export const options = {
  scenarios: {
    read: {
      executor: 'constant-vus',
      vus: Number(__ENV.VUS || 50),
      duration: __ENV.DURATION || '60s',
    },
  },
  thresholds: {
    http_req_duration: ['p(95)<300'],
    http_req_failed: ['rate<0.01'],
    graphql_errors: ['rate<0.01'],
  },
  summaryTrendStats: ['avg', 'min', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'],
};

function parseJson(res) {
  try {
    return res.json();
  } catch {
    return null;
  }
}

function gql(name, query, variables, token) {
  const headers = { 'content-type': 'application/json' };
  if (token) headers.authorization = `Bearer ${token}`;
  const res = http.post(GQL, JSON.stringify({ query, variables }), { headers, tags: { name } });
  const body = parseJson(res);
  const ok = res.status === 200 && body !== null && !body.errors;
  graphqlErrors.add(!ok, { name });
  check(res, { [`${name}: 200 without errors`]: () => ok });
  return body;
}

export function setup() {
  const login = gql('login', 'mutation($i: LoginInput!) { login(input: $i) { accessToken } }', {
    i: { email: __ENV.DEMO_EMAIL || 'demo@ironpath.ru', password: __ENV.DEMO_PASSWORD || 'Demo12345!' },
  });
  const token = login?.data?.login?.accessToken;
  if (!token) fail(`demo login failed (run make seed first): ${JSON.stringify(login?.errors)}`);
  const records = gql('personalRecords', '{ personalRecords { exercise { id } } }', {}, token);
  const exerciseIds = [...new Set((records?.data?.personalRecords ?? []).map((r) => r.exercise.id))];
  if (exerciseIds.length === 0) fail('demo user has no personal records (run make seed first)');
  return { token, exerciseIds };
}

const MUSCLES = ['CHEST', 'BACK', 'QUADS', 'SHOULDERS'];

export default function (data) {
  const roll = Math.random();
  if (roll < 0.3) {
    const muscle = MUSCLES[Math.floor(Math.random() * MUSCLES.length)];
    gql(
      'exercises',
      'query($m: MuscleGroup) { exercises(filter: { muscleGroup: $m }) { id name equipment } }',
      {
        m: muscle,
      },
    );
  } else if (roll < 0.55) {
    gql(
      'statsOverview',
      '{ statsOverview { totalWorkouts totalVolumeKg currentStreakWeeks thisWeek { workouts totalVolumeKg } } }',
      {},
      data.token,
    );
  } else if (roll < 0.8) {
    gql(
      'mySessions',
      '{ mySessions(limit: 10) { total items { id name startedAt totalVolumeKg } } }',
      {},
      data.token,
    );
  } else {
    const exerciseId = data.exerciseIds[Math.floor(Math.random() * data.exerciseIds.length)];
    gql(
      'exerciseProgress',
      'query($e: ID!) { exerciseProgress(exerciseId: $e) { date maxWeightKg estimated1RmKg } }',
      { e: exerciseId },
      data.token,
    );
  }
}
