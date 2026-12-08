# GraphQL helpers for the shell test scripts (smoke.sh, resilience.sh): curl + jq only.
# The caller sets GQL (the /graphql URL); EXTRA_HEADERS may hold extra curl -H arguments.
# shellcheck shell=bash

EXTRA_HEADERS=()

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
field() { jq -r "$1 // empty" <<<"$2" | tr -d '\r'; }
first_error() { jq -r '.errors[0].message // "no data"' <<<"$1" | tr -d '\r'; }
