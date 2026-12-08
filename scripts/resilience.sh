#!/usr/bin/env bash
# Resilience checks on the kind cluster (SPEC §10.5):
#   1) НФТ-04: stats-service scaled to 0 → 3 workouts completed through the API → events wait in the durable
#      RabbitMQ queue → stats-service back → time until the statistics catch up, nothing lost;
#   2) НФТ-07: one gateway pod deleted → time until its replacement is Ready (≤ 30 s), API availability meanwhile.
# Usage: scripts/resilience.sh [base-url] [rabbitmq-api]   defaults: http://localhost:8080 http://localhost:15672/api
# Output is written to docs/testing/resilience.txt. Exit code is non-zero on any failure.
set -euo pipefail
cd "$(dirname "$0")/.."

BASE_URL="${1:-http://localhost:8080}"
RABBIT_API="${2:-http://localhost:15672/api}"
GQL="$BASE_URL/graphql"
NS=ironpath
OUT=docs/testing/resilience.txt
QUEUE=stats.workout-events
WORKOUTS=3
READY_LIMIT_S=30

[ -f .env ] && set -a && . ./.env && set +a
RABBIT_AUTH="${RABBITMQ_USER:?RABBITMQ_USER is not set}:${RABBITMQ_PASSWORD:?RABBITMQ_PASSWORD is not set}"

# shellcheck source=lib/graphql.sh
source scripts/lib/graphql.sh

lines=()
say() {
  echo "$*"
  lines+=("$*")
}
finish() {
  mkdir -p "$(dirname "$OUT")"
  {
    echo "=== resilience $(date -u +%Y-%m-%dT%H:%M:%SZ) $GQL images: $(kubectl -n "$NS" get deploy gateway \
      -o jsonpath='{.spec.template.spec.containers[0].image}')"
    printf '%s\n' "${lines[@]}"
  } >"$OUT"
  exit "$1"
}
fail() {
  say "FAIL  $*"
  say "RESULT: FAILED"
  finish 1
}
pass() { say "PASS  $*"; }
secs() { awk -v ms="$1" 'BEGIN { printf "%.1f", ms / 1000 }'; }

queue_messages() {
  curl -s -m 5 -u "$RABBIT_AUTH" "$RABBIT_API/queues/%2F/$QUEUE" | jq -r '"\(.messages // 0) \(.consumers // 0)"' | tr -d '\r'
}
workouts_of() { field '.data.statsOverview.totalWorkouts' "$(gql '{ statsOverview { totalWorkouts } }' '' "$1")"; }
ready_gateway_pods() {
  kubectl -n "$NS" get pods -l app=gateway -o json | jq -r '.items[]
    | select(.metadata.deletionTimestamp == null)
    | select(any(.status.conditions[]?; .type == "Ready" and .status == "True")) | .metadata.name' | tr -d '\r'
}

say "target: $GQL, RabbitMQ API: $RABBIT_API"

# --- preparation: a fresh user, so the counts below belong to this run only
stamp="$(date +%s)$RANDOM"
reg="$(gql 'mutation($i: RegisterInput!) { register(input: $i) { accessToken } }' \
  "$(jq -nc --arg e "resilience-$stamp@test.ironpath" '{i: {email: $e, password: "Resilience-1!", displayName: "Resilience"}}')")"
token="$(field '.data.register.accessToken' "$reg")"
[ -n "$token" ] || fail "register: $(first_error "$reg")"
ex="$(gql '{ exercises(filter: { muscleGroup: CHEST, equipment: BARBELL }) { id type } }')"
exercise_id="$(jq -r '[.data.exercises[] | select(.type == "WEIGHT_REPS")][0].id // empty' <<<"$ex" | tr -d '\r')"
[ -n "$exercise_id" ] || fail "exercises: $(first_error "$ex")"
plan="$(gql 'mutation($i: PlanInput!) { createPlan(input: $i) { id } }'   "$(jq -nc --arg e "$exercise_id" '{i: {name: "Resilience", exercises: [{exerciseId: $e, targetSets: 1, targetReps: 5}]}}')" "$token")"
plan_id="$(field '.data.createPlan.id' "$plan")"
[ -n "$plan_id" ] || fail "createPlan: $(first_error "$plan")"
before="$(workouts_of "$token")"
[ -n "$before" ] || fail "statsOverview is not available before the test"

# --- 1) НФТ-04: stats-service down, workouts keep being completed, statistics catch up afterwards
say ""
say "## 1. stats-service недоступен (НФТ-04)"
# Whatever happens below, the script never leaves stats-service scaled down.
trap 'kubectl -n "$NS" scale deploy/stats-service --replicas=1 >/dev/null 2>&1 || true' EXIT
kubectl -n "$NS" scale deploy/stats-service --replicas=0 >/dev/null
kubectl -n "$NS" wait --for=delete pod -l app=stats-service --timeout=90s >/dev/null 2>&1 || true
say "kubectl scale deploy/stats-service --replicas=0 → pods: $(kubectl -n "$NS" get pods -l app=stats-service --no-headers 2>/dev/null | wc -l)"

for i in $(seq 1 "$WORKOUTS"); do
  start="$(gql 'mutation($i: StartSessionInput!) { startSession(input: $i) { id } }' \
    "$(jq -nc --arg p "$plan_id" --arg n "Resilience $i" '{i: {planId: $p, name: $n}}')" "$token")"
  sid="$(field '.data.startSession.id' "$start")"
  [ -n "$sid" ] || fail "startSession $i while stats is down: $(first_error "$start")"
  logged="$(gql 'mutation($s: ID!, $e: ID!, $i: SetInput!) { logSet(sessionId: $s, exerciseId: $e, input: $i) { totalSets } }' \
    "$(jq -nc --arg s "$sid" --arg e "$exercise_id" --argjson w $((60 + i * 5)) '{s: $s, e: $e, i: {reps: 5, weightKg: $w}}')" "$token")"
  [ -n "$(field '.data.logSet.totalSets' "$logged")" ] || fail "logSet $i: $(first_error "$logged")"
  done_res="$(gql 'mutation($id: ID!) { completeSession(id: $id) { status } }' "$(jq -nc --arg id "$sid" '{id: $id}')" "$token")"
  [ "$(field '.data.completeSession.status' "$done_res")" = "COMPLETED" ] || fail "completeSession $i: $(first_error "$done_res")"
done
pass "$WORKOUTS тренировки завершены через API при выключенном stats-service"

down_view="$(gql '{ statsOverview { totalWorkouts } }' '' "$token")"
say "statsOverview во время сбоя: $(first_error "$down_view")"

# The relay publishes within ~2 s; the management API refreshes queue stats every few seconds.
queued=""
for _ in $(seq 1 30); do
  read -r messages consumers <<<"$(queue_messages)"
  if [ "${messages:-0}" -ge "$WORKOUTS" ]; then
    queued="$messages"
    break
  fi
  sleep 1
done
[ -n "$queued" ] || fail "queue $QUEUE: expected ≥ $WORKOUTS messages, got ${messages:-?}"
pass "очередь $QUEUE: $queued сообщ., consumers $consumers (события ждут в durable-очереди)"

kubectl -n "$NS" scale deploy/stats-service --replicas=1 >/dev/null
t0=$(now_ms)
caught=""
while [ $(($(now_ms) - t0)) -lt 180000 ]; do
  now="$(workouts_of "$token")"
  if [ -n "$now" ] && [ "$now" -ge $((before + WORKOUTS)) ]; then
    caught=$(($(now_ms) - t0))
    break
  fi
  sleep 0.5
done
[ -n "$caught" ] || fail "statistics did not catch up within 180 s"
[ "$now" -eq $((before + WORKOUTS)) ] || fail "expected $((before + WORKOUTS)) workouts, got $now (duplicates?)"
pod_ready="$(kubectl -n "$NS" get pods -l app=stats-service -o json | jq -r '.items[0] as $p
  | (($p.status.conditions[] | select(.type == "Ready") | .lastTransitionTime | fromdate)
     - ($p.metadata.creationTimestamp | fromdate))' | tr -d '\r')"
pass "scale 1 → статистика догнала за $(secs "$caught") с (под Ready через ${pod_ready} с), тренировок $before → $now, потерь и дублей нет"
# Queue stats in the management API lag by a few seconds: wait until they show the drained queue.
for _ in $(seq 1 20); do
  read -r messages consumers <<<"$(queue_messages)"
  [ "$messages" -eq 0 ] && [ "$consumers" -ge 1 ] && break
  sleep 1
done
say "очередь после восстановления: $messages сообщ., consumers $consumers"

# --- 2) НФТ-07: a deleted gateway pod is replaced and Ready within 30 s
say ""
say "## 2. Удаление пода gateway (НФТ-07)"
mapfile -t old_pods < <(ready_gateway_pods)
[ "${#old_pods[@]}" -ge 2 ] || fail "expected ≥ 2 Ready gateway pods, got ${#old_pods[@]}"
victim="${old_pods[0]}"
t0=$(now_ms)
kubectl -n "$NS" delete pod "$victim" --wait=false >/dev/null
ok=0
errors=0
replacement=""
while [ $(($(now_ms) - t0)) -lt 120000 ]; do
  if [ -n "$(field '.data.__typename' "$(gql '{ __typename }')")" ]; then ok=$((ok + 1)); else errors=$((errors + 1)); fi
  for pod in $(ready_gateway_pods); do
    [[ " ${old_pods[*]} " == *" $pod "* ]] || replacement="$pod"
  done
  [ -z "$replacement" ] || break
  sleep 0.5
done
[ -n "$replacement" ] || fail "no replacement gateway pod became Ready within 120 s"
ready_ms=$(($(now_ms) - t0))
say "удалён $victim → новый под $replacement Ready через $(secs "$ready_ms") с"
say "запросы к API во время замены: успешных $ok, ошибок $errors (вторая реплика gateway обслуживала трафик)"
[ "$ready_ms" -le $((READY_LIMIT_S * 1000)) ] || fail "НФТ-07 replacement Ready after $(secs "$ready_ms") s > ${READY_LIMIT_S} s"
pass "НФТ-07: под gateway восстановлен за $(secs "$ready_ms") с (лимит ${READY_LIMIT_S} с)"

say ""
say "RESULT: PASSED"
finish 0
