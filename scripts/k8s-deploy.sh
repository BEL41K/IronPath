#!/usr/bin/env bash
# Deploys the kind overlay with every app image pinned to TAG (short git sha) and waits for all rollouts.
# The tags go into a rendered overlay (infra/k8s/overlays/.release, gitignored) instead of a later
# `kubectl set image`: a repeated `kubectl apply` then never reverts Deployments to another tag.
# Used by `make k8s-deploy`, `make k8s-up` and the Jenkins Deploy stage.
set -euo pipefail
cd "$(dirname "$0")/.."

TAG="${TAG:-$(git rev-parse --short=7 HEAD)}"
NS=ironpath
APPS=(gateway auth-service catalog-service training-service stats-service web)
RELEASE_DIR=infra/k8s/overlays/.release

mkdir -p "$RELEASE_DIR"
{
  echo '# Rendered by scripts/k8s-deploy.sh — do not edit.'
  echo 'apiVersion: kustomize.config.k8s.io/v1beta1'
  echo 'kind: Kustomization'
  echo 'resources: [../kind]'
  echo 'images:'
  for app in "${APPS[@]}"; do echo "  - { name: ironpath/$app, newTag: '$TAG' }"; done
} >"$RELEASE_DIR/kustomization.yaml"

start=$(date +%s)
kubectl apply -k "$RELEASE_DIR"
for sts in mongo rabbitmq; do kubectl -n "$NS" rollout status "statefulset/$sts" --timeout=300s; done
for app in "${APPS[@]}"; do kubectl -n "$NS" rollout status "deployment/$app" --timeout=180s; done
echo "deployed tag $TAG in $(($(date +%s) - start)) s"
