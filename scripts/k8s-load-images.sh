#!/usr/bin/env bash
# Copies images from the host Docker into the kind nodes (no registry): the app images tagged TAG and the
# infrastructure images, so pods never pull from Docker Hub inside the cluster.
#
# Images are exported for the host platform only (`docker save --platform`) and loaded as archives.
# `kind load docker-image` imports with --all-platforms, which fails with the containerd image store of
# Docker Desktop: multi-platform indexes (mongo, rabbitmq) reference platforms that were never pulled.
set -euo pipefail
cd "$(dirname "$0")/.."

CLUSTER="${CLUSTER:-ironpath}"
TAG="${TAG:-$(git rev-parse --short=7 HEAD)}"
PLATFORM="${PLATFORM:-$(docker version --format '{{.Server.Os}}/{{.Server.Arch}}')}"
APPS=(gateway auth-service catalog-service training-service stats-service web)
# metrics-server: same version as infra/k8s/metrics-server/kustomization.yaml.
INFRA=(mongo:7.0 rabbitmq:3.13-management registry.k8s.io/metrics-server/metrics-server:v0.9.1)

images=()
for app in "${APPS[@]}"; do images+=("ironpath/$app:$TAG"); done
if [ "${SKIP_INFRA_IMAGES:-0}" != "1" ]; then
  for image in "${INFRA[@]}"; do
    docker image inspect "$image" >/dev/null 2>&1 || docker pull --platform "$PLATFORM" "$image"
    images+=("$image")
  done
fi

workdir="$(mktemp -d)"
trap 'rm -rf "$workdir"' EXIT

start=$(date +%s)
for image in "${images[@]}"; do
  archive="$workdir/image.tar"
  docker save --platform "$PLATFORM" -o "$archive" "$image"
  kind load image-archive --name "$CLUSTER" "$archive" >/dev/null
  rm -f "$archive"
  echo "loaded $image"
done
echo "loaded ${#images[@]} images ($PLATFORM) into kind/$CLUSTER in $(($(date +%s) - start)) s"
