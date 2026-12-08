# syntax=docker/dockerfile:1
# Multi-stage image for every NestJS app (gateway and the four subgraphs).
# Build context: repo root.
#   docker build -f infra/docker/service.Dockerfile --build-arg APP=auth-service --build-arg PORT=4001 \
#     -t ironpath/auth-service:<sha> .
# The "build" stage does not depend on APP, so BuildKit builds it once and reuses it for all five images.

ARG NODE_IMAGE=node:22-alpine

# ---------- build: install all backend workspaces, compile shared + every service
FROM ${NODE_IMAGE} AS build
WORKDIR /repo
COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/gateway/package.json apps/gateway/
COPY apps/auth-service/package.json apps/auth-service/
COPY apps/catalog-service/package.json apps/catalog-service/
COPY apps/training-service/package.json apps/training-service/
COPY apps/stats-service/package.json apps/stats-service/
COPY apps/web/package.json apps/web/
RUN --mount=type=cache,target=/root/.npm \
    npm ci --no-audit --no-fund --include-workspace-root \
      --workspace=packages/shared --workspace=apps/gateway --workspace=apps/auth-service \
      --workspace=apps/catalog-service --workspace=apps/training-service --workspace=apps/stats-service
COPY packages/shared packages/shared
COPY apps/gateway apps/gateway
COPY apps/auth-service apps/auth-service
COPY apps/catalog-service apps/catalog-service
COPY apps/training-service apps/training-service
COPY apps/stats-service apps/stats-service
RUN npm run build -w packages/shared -w apps/gateway -w apps/auth-service -w apps/catalog-service \
      -w apps/training-service -w apps/stats-service

# ---------- deps: production dependencies of one app only
FROM ${NODE_IMAGE} AS deps
ARG APP
WORKDIR /app
COPY --from=build /repo/package.json /repo/package-lock.json ./
COPY --from=build /repo/packages/shared/package.json packages/shared/
COPY --from=build /repo/apps/gateway/package.json apps/gateway/
COPY --from=build /repo/apps/auth-service/package.json apps/auth-service/
COPY --from=build /repo/apps/catalog-service/package.json apps/catalog-service/
COPY --from=build /repo/apps/training-service/package.json apps/training-service/
COPY --from=build /repo/apps/stats-service/package.json apps/stats-service/
COPY --from=build /repo/apps/web/package.json apps/web/
RUN --mount=type=cache,target=/root/.npm \
    npm ci --no-audit --no-fund --omit=dev --ignore-scripts \
      --workspace=packages/shared --workspace=apps/${APP} \
 && mkdir -p apps/${APP}/node_modules packages/shared/node_modules

# ---------- runtime
FROM ${NODE_IMAGE} AS runtime
ARG APP
ARG PORT
ENV NODE_ENV=production \
    HEALTH_PORT=${PORT}
WORKDIR /app
COPY --from=deps /app/package.json ./
COPY --from=deps /app/node_modules node_modules
COPY --from=deps /app/packages/shared/node_modules packages/shared/node_modules
COPY --from=build /repo/packages/shared/package.json packages/shared/
COPY --from=build /repo/packages/shared/dist packages/shared/dist
COPY --from=deps /app/apps/${APP}/node_modules apps/${APP}/node_modules
COPY --from=build /repo/apps/${APP}/package.json apps/${APP}/
COPY --from=build /repo/apps/${APP}/dist apps/${APP}/dist
WORKDIR /app/apps/${APP}
USER node
EXPOSE ${PORT}
# Readiness (/health): the service answers and its dependencies (Mongo, composed supergraph) are up.
HEALTHCHECK --interval=10s --timeout=3s --start-period=20s --retries=3 \
  CMD wget -q -O /dev/null "http://127.0.0.1:${HEALTH_PORT}/health" || exit 1
CMD ["node", "dist/main.js"]
