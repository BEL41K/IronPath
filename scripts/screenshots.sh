#!/usr/bin/env bash
# Report screenshots (SPEC §11.2) with Playwright in Docker against the Compose stand on the host:
# web :3000, gateway :4000 (Apollo Sandbox), RabbitMQ UI :15673, Jenkins :8081 (credentials from .env).
# Usage: scripts/screenshots.sh            ONLY=01-dashboard,13-profile scripts/screenshots.sh
# Writes docs/screenshots/NN-name.png. The workout flow completes a workout of the demo user.
set -euo pipefail
cd "$(dirname "$0")/.."

PLAYWRIGHT_IMAGE="mcr.microsoft.com/playwright:v$(node -p "require('playwright/package.json').version")-noble"
[ -f .env ] && set -a && . ./.env && set +a

host_dir="$PWD"
command -v cygpath >/dev/null && host_dir="$(cygpath -m "$PWD")"
export MSYS_NO_PATHCONV=1

docker run --rm --ipc=host -v "$host_dir:/work" -w /work \
  -e ONLY="${ONLY:-}" \
  -e RABBIT_URL="http://host.docker.internal:${RABBITMQ_MANAGEMENT_HOST_PORT:-15673}" \
  -e RABBITMQ_USER -e RABBITMQ_PASSWORD -e JENKINS_ADMIN_USER -e JENKINS_ADMIN_PASSWORD \
  "$PLAYWRIGHT_IMAGE" node tests/screenshots/capture.mjs
