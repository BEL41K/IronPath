#!/usr/bin/env bash
# Creates/updates Secret ironpath-secrets in the ironpath namespace from .env (never committed).
# Template of the keys: infra/k8s/secret.example.yaml.
set -euo pipefail
cd "$(dirname "$0")/.."

ENV_FILE="${ENV_FILE:-.env}"
NS=ironpath
KEYS=(JWT_SECRET MONGO_ROOT_USER MONGO_ROOT_PASSWORD RABBITMQ_USER RABBITMQ_PASSWORD)

[ -f "$ENV_FILE" ] || { echo "error: $ENV_FILE not found (make env)" >&2; exit 1; }

args=()
for key in "${KEYS[@]}"; do
  # Last assignment wins, like in a shell; values may contain '='.
  value="$(grep -E "^${key}=" "$ENV_FILE" | tail -n 1 | cut -d= -f2- | tr -d '\r')"
  [ -n "$value" ] || { echo "error: $key is empty in $ENV_FILE" >&2; exit 1; }
  args+=("--from-literal=${key}=${value}")
done

kubectl create namespace "$NS" --dry-run=client -o yaml | kubectl apply -f - >/dev/null
kubectl -n "$NS" create secret generic ironpath-secrets "${args[@]}" --dry-run=client -o yaml \
  | kubectl apply -f -
