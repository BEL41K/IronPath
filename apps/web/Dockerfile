# syntax=docker/dockerfile:1
# Web client: Vite build → static files served by nginx, which also proxies /graphql to the gateway.
# Build context: repo root.  docker build -f apps/web/Dockerfile -t ironpath/web:<sha> .

FROM node:22-alpine AS build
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
    npm ci --no-audit --no-fund --include-workspace-root --workspace=apps/web
COPY apps/web apps/web
RUN npm run build -w apps/web

FROM nginx:stable-alpine AS runtime
# Rendered by the image's entrypoint (envsubst) into /etc/nginx/conf.d/default.conf on start.
ENV GATEWAY_UPSTREAM=http://gateway:4000
COPY apps/web/nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /repo/apps/web/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1/health || exit 1
