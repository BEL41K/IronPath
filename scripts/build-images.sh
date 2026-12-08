#!/usr/bin/env bash
# Builds all IronPath images as ironpath/<app>:<TAG>. TAG defaults to the short git sha (never "latest").
# The five NestJS images share one Dockerfile; its build stage is built once and reused from the cache.
# Usage: scripts/build-images.sh            (TAG=<sha>)
#        TAG=abc1234 PARALLEL=1 scripts/build-images.sh
set -euo pipefail
cd "$(dirname "$0")/.."

TAG="${TAG:-$(git rev-parse --short=7 HEAD)}"
PARALLEL="${PARALLEL:-0}"
export DOCKER_BUILDKIT=1

declare -A PORTS=(
  [gateway]=4000 [auth-service]=4001 [catalog-service]=4002 [training-service]=4003 [stats-service]=4004
)

# Docker Hub from this network drops TLS handshakes now and then; a failed build is retried.
with_retry() {
  local attempt
  for attempt in 1 2 3; do
    "$@" && return 0
    echo "attempt $attempt failed: $*" >&2
    sleep $((attempt * 5))
  done
  return 1
}

build_service() {
  with_retry docker build -q -f infra/docker/service.Dockerfile \
    --build-arg "APP=$1" --build-arg "PORT=${PORTS[$1]}" -t "ironpath/$1:$TAG" . >/dev/null
  echo "built ironpath/$1:$TAG"
}

build_web() {
  with_retry docker build -q -f apps/web/Dockerfile -t "ironpath/web:$TAG" . >/dev/null
  echo "built ironpath/web:$TAG"
}

start=$(date +%s)
# The first image warms up the shared build stage; the rest reuse it.
build_service gateway
if [ "$PARALLEL" = "1" ]; then
  pids=()
  for app in auth-service catalog-service training-service stats-service; do
    build_service "$app" & pids+=($!)
  done
  build_web & pids+=($!)
  for pid in "${pids[@]}"; do wait "$pid"; done
else
  for app in auth-service catalog-service training-service stats-service; do build_service "$app"; done
  build_web
fi
echo "all images tagged $TAG in $(($(date +%s) - start)) s"
