#!/usr/bin/env bash
# Smoke test through the public entry point (SPEC §10.3), curl + jq only:
#   register → login → exercises → createPlan → startSession → logSet ×3 → completeSession →
#   statsOverview polled every 200 ms until the workout is counted (НФТ-02 latency) →
#   newRecords of the session (ФТ-14) → a forged x-user-id without a token gets no data (НФТ-03).
# Usage: scripts/smoke.sh <env> [base-url]     e.g. scripts/smoke.sh kind http://localhost:8080
# The run is appended to docs/testing/smoke-<env>.txt. Exit code is non-zero on any failure.
set -euo pipefail
cd "$(dirname "$0")/.."

ENV_NAME="${1:?usage: scripts/smoke.sh <env> [base-url]}"
BASE_URL="${2:-${BASE_URL:-http://localhost:8080}}"
GQL="$BASE_URL/graphql"
OUT="docs/testing/smoke-$ENV_NAME.txt"
LATENCY_LIMIT_MS=3000
POLL_TIMEOUT_MS=10000

lines=()
say() {
  echo "$*"
  lines+=("$*")
}
finish() {
  mkdir -p "$(dirname "$OUT")"
  {
    echo "=== smoke $ENV_NAME $(date -u +%Y-%m-%dT%H:%M:%SZ) $GQL ${GIT_COMMIT:+commit ${GIT_COMMIT:0:7}}"
    printf '%s\n' "${lines[@]}"
    echo
  } >>"$OUT"
  exit "$1"
}
pass() { say "PASS  $*"; }
fail() {
  say "FAIL  $*"
  say "RESULT: FAILED"
  finish 1
}
now_ms() { date +%s%3N; }

# gql <query> [variables-json] [token] → response JSON (jq builds the body, so values are escaped safely)
gql() {
  local vars="${2:-}"
  [ -n "$vars" ] || vars='{}'
  local body
  body="$(jq -nc --arg q "$1" --argjson v "$vars" '{query: $q, variables: $v}')"
  local auth=()
  [ -z "${3:-}" ] || auth=(-H "authorization: Bearer $3")
  local res
  res="$(curl -sS -m 15 -H 'content-type: application/json' "${auth[@]}" "${EXTRA_HEADERS[@]}" \
    --data-binary "$body" "$GQL" 2>&1 | tr -d '\r')" || true
  # A proxy error page or a curl failure becomes a GraphQL-style error, so the step fails with a message.
  if jq -e . >/dev/null 2>&1 <<<"$res"; then
    printf '%s\n' "$res"
  else
    jq -nc --arg r "${res:0:200}" '{errors: [{message: ("non-JSON response: " + $r)}]}'
  fi
}
EXTRA_HEADERS=()
field() { jq -r "$1 // empty" <<<"$2" | tr -d '\r'; }
first_error() { jq -r '.errors[0].message // "no data"' <<<"$1" | tr -d '\r'; }

say "target: $GQL"
started=$(now_ms)

# --- ФТ-01: register + login
stamp="$(date +%s)$RANDOM"
email="smoke-$stamp@test.ironpath"
password="Smoke-$stamp!"
reg="$(gql 'mutation($i: RegisterInput!) { register(input: $i) { accessToken user { id } } }' \
  "$(jq -nc --arg e "$email" --arg p "$password" '{i: {email: $e, password: $p, displayName: "Smoke"}}')")"
user_id="$(field '.data.register.user.id' "$reg")"
[ -n "$user_id" ] || fail "register: $(first_error "$reg")"
pass "register $email"

login="$(gql 'mutation($i: LoginInput!) { login(input: $i) { accessToken } }' \
  "$(jq -nc --arg e "$email" --arg p "$password" '{i: {email: $e, password: $p}}')")"
token="$(field '.data.login.accessToken' "$login")"
[ -n "$token" ] || fail "login: $(first_error "$login")"
pass "login → JWT"

# --- ФТ-03: catalog (public)
ex="$(gql '{ exercises(filter: { muscleGroup: CHEST, equipment: BARBELL }) { id name type } }')"
exercise_id="$(jq -r '[.data.exercises[] | select(.type == "WEIGHT_REPS")][0].id // empty' <<<"$ex" | tr -d '\r')"
[ -n "$exercise_id" ] || fail "exercises: $(first_error "$ex")"
pass "exercises: $(jq '.data.exercises | length' <<<"$ex" | tr -d '\r') chest/barbell"

# --- ФТ-05: plan
plan="$(gql 'mutation($i: PlanInput!) { createPlan(input: $i) { id } }' \
  "$(jq -nc --arg e "$exercise_id" \
    '{i: {name: "Smoke plan", exercises: [{exerciseId: $e, targetSets: 1, targetReps: 5, targetWeightKg: 90, restSeconds: 60}]}}')" \
  "$token")"
plan_id="$(field '.data.createPlan.id' "$plan")"
[ -n "$plan_id" ] || fail "createPlan: $(first_error "$plan")"
pass "createPlan"

before="$(gql '{ statsOverview { totalWorkouts } }' '' "$token")"
workouts_before="$(field '.data.statsOverview.totalWorkouts' "$before")"
[ -n "$workouts_before" ] || fail "statsOverview: $(first_error "$before")"

# --- ФТ-07: session with 3 logged sets
session="$(gql 'mutation($i: StartSessionInput!) { startSession(input: $i) { id } }' \
  "$(jq -nc --arg p "$plan_id" '{i: {planId: $p}}')" "$token")"
session_id="$(field '.data.startSession.id' "$session")"
[ -n "$session_id" ] || fail "startSession: $(first_error "$session")"
pass "startSession from plan"

for weight in 100 105 110; do
  set_res="$(gql 'mutation($s: ID!, $e: ID!, $i: SetInput!) { logSet(sessionId: $s, exerciseId: $e, input: $i) { totalSets } }' \
    "$(jq -nc --arg s "$session_id" --arg e "$exercise_id" --argjson w "$weight" '{s: $s, e: $e, i: {reps: 5, weightKg: $w}}')" \
    "$token")"
  [ -n "$(field '.data.logSet.totalSets' "$set_res")" ] || fail "logSet ${weight}kg: $(first_error "$set_res")"
done
pass "logSet ×3 (5×100, 5×105, 5×110)"

# --- ФТ-09 + НФТ-02: complete, then wait for the projection in stats-service
t0=$(now_ms)
done_res="$(gql 'mutation($id: ID!) { completeSession(id: $id) { status } }' \
  "$(jq -nc --arg id "$session_id" '{id: $id}')" "$token")"
[ "$(field '.data.completeSession.status' "$done_res")" = "COMPLETED" ] || fail "completeSession: $(first_error "$done_res")"
pass "completeSession"

latency=""
while [ $(($(now_ms) - t0)) -lt "$POLL_TIMEOUT_MS" ]; do
  now="$(field '.data.statsOverview.totalWorkouts' "$(gql '{ statsOverview { totalWorkouts } }' '' "$token")")"
  if [ -n "$now" ] && [ "$now" -gt "$workouts_before" ]; then
    latency=$(($(now_ms) - t0))
    break
  fi
  sleep 0.2
done
[ -n "$latency" ] || fail "НФТ-02 statistics not updated within ${POLL_TIMEOUT_MS} ms"
[ "$latency" -le "$LATENCY_LIMIT_MS" ] || fail "НФТ-02 statistics updated after ${latency} ms > ${LATENCY_LIMIT_MS} ms"
pass "НФТ-02 statsOverview updated ${latency} ms after completeSession (limit ${LATENCY_LIMIT_MS} ms)"

# --- ФТ-14: newRecords resolved through Federation (training entity, stats field)
records="$(gql 'query($id: ID!) { session(id: $id) { newRecords { type value } } }' \
  "$(jq -nc --arg id "$session_id" '{id: $id}')" "$token")"
max_weight="$(jq -r '[.data.session.newRecords[] | select(.type == "MAX_WEIGHT")][0].value // empty' <<<"$records" | tr -d '\r')"
[ "$max_weight" = "110" ] || fail "newRecords: expected MAX_WEIGHT 110, got '${max_weight}' ($(first_error "$records"))"
pass "newRecords: $(jq -c '[.data.session.newRecords[] | "\(.type)=\(.value)"]' <<<"$records" | tr -d '\r')"

# --- НФТ-03: identity comes only from the JWT; a client-sent x-user-id is dropped by the gateway
EXTRA_HEADERS=(-H "x-user-id: $user_id")
forged="$(gql '{ mySessions(limit: 1) { total } }')"
EXTRA_HEADERS=()
code="$(field '.errors[0].extensions.code' "$forged")"
[ "$code" = "UNAUTHENTICATED" ] && [ -z "$(field '.data.mySessions.total' "$forged")" ] ||
  fail "НФТ-03 forged x-user-id: expected UNAUTHENTICATED, got $(jq -c . <<<"$forged")"
pass "НФТ-03 forged x-user-id without token → UNAUTHENTICATED"

say "RESULT: PASSED in $(($(now_ms) - started)) ms"
finish 0
