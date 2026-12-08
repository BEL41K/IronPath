#!/usr/bin/env bash
# k6 read load test in Docker (SPEC §10.4, НФТ-01): tests/load/k6-read.js, 50 VU × 60 s.
# Usage: scripts/load-test.sh <env> [base-url]
#   from the host:  scripts/load-test.sh kind    http://host.docker.internal:8080
#                   scripts/load-test.sh compose http://host.docker.internal:4000
#   from Jenkins:   scripts/load-test.sh kind    http://ironpath-control-plane:30080   (kind network)
# Writes docs/testing/k6-<env>.json (--summary-export) and docs/testing/k6-<env>.txt (console summary).
# Exit code is k6's: non-zero when a threshold (p95 < 300 ms, errors < 1 %) is crossed.
set -euo pipefail
cd "$(dirname "$0")/.."

ENV_NAME="${1:?usage: scripts/load-test.sh <env> [base-url]}"
BASE_URL="${2:-http://host.docker.internal:8080}"
K6_IMAGE="${K6_IMAGE:-grafana/k6:2.4.0}"

if [ -f /.dockerenv ]; then
  # Inside the Jenkins container: share its volumes (same workspace path) and its network.
  run_opts=(--volumes-from "$HOSTNAME" --network kind -w "$PWD")
  workdir="$PWD"
else
  # On the host (Git Bash on Windows): mount the repo; stop MSYS from rewriting container paths.
  host_dir="$PWD"
  command -v cygpath >/dev/null && host_dir="$(cygpath -m "$PWD")"
  export MSYS_NO_PATHCONV=1
  run_opts=(-v "$host_dir:/work" -w /work)
  workdir=/work
fi

mkdir -p docs/testing
echo "k6 → $BASE_URL ($ENV_NAME)"
docker run --rm -u 0 "${run_opts[@]}" "$K6_IMAGE" run --quiet --no-color \
  -e "BASE_URL=$BASE_URL" \
  --summary-export "$workdir/docs/testing/k6-$ENV_NAME.json" \
  "$workdir/tests/load/k6-read.js" 2>&1 | tee "docs/testing/k6-$ENV_NAME.txt"
