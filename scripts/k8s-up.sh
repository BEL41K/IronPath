#!/usr/bin/env bash
# One command from zero to a running cluster: kind cluster → images → load → Secret → metrics-server →
# deploy. Idempotent: an existing cluster is reused. SKIP_BUILD=1 reuses images already built for TAG.
set -euo pipefail
cd "$(dirname "$0")/.."

CLUSTER=ironpath
export TAG="${TAG:-$(git rev-parse --short=7 HEAD)}"
start=$(date +%s)

if kind get clusters 2>/dev/null | grep -qx "$CLUSTER"; then
  echo "kind cluster $CLUSTER exists, reusing it"
else
  # kind copies HTTP(S)_PROXY into the nodes' containerd. A proxy on the host loopback (127.0.0.1:…) is
  # unreachable from inside a node and breaks every pull, so it is dropped; all images are preloaded.
  proxy_env=()
  for var in HTTP_PROXY HTTPS_PROXY http_proxy https_proxy; do
    case "${!var:-}" in *://127.0.0.1* | *://localhost*) proxy_env+=(-u "$var") ;; esac
  done
  env "${proxy_env[@]}" kind create cluster --config infra/kind/kind-config.yaml --wait 120s
fi
kubectl config use-context "kind-$CLUSTER" >/dev/null

[ "${SKIP_BUILD:-0}" = "1" ] || scripts/build-images.sh
scripts/k8s-load-images.sh
scripts/k8s-secret.sh
kubectl apply -k infra/k8s/metrics-server
scripts/k8s-deploy.sh

# SPEC §9.2: if metrics-server does not become ready, the HPA manifest stays and the cluster still works.
kubectl -n kube-system rollout status deployment/metrics-server --timeout=600s ||
  echo "WARN: metrics-server is not ready; HPA will show <unknown> targets"

kubectl -n ironpath get pods -o wide
kubectl -n ironpath get hpa
echo "k8s-up done in $(($(date +%s) - start)) s: web http://localhost:8080, RabbitMQ UI http://localhost:15672"
