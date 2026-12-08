# ADR 0002. API Gateway на GraphQL Federation v2

**Статус:** принято, 2026-12-08.

## Контекст

SPA нужен один API, а экран собирает данные нескольких сервисов: сводка тренировки — `session` (training),
`exercise { name }` (catalog), `newRecords` (stats). Задание требует API Gateway и GraphQL SDL (contract-first).

## Решение

`@apollo/gateway` 2.14.5 в NestJS (`ApolloGatewayDriver`), Federation v2.3. Каждый подграф владеет SDL
`apps/<svc>/src/graphql/*.graphql`; stats дополняет сущность `WorkoutSession @key(fields: "id")` полем `newRecords`,
catalog резолвит `Exercise` через `@ResolveReference` + DataLoader. Композиция — `IntrospectAndCompose` с ретраями
(`retrying-supergraph.ts`, ≈ 60 с), запрос к подграфу ≤ 10 с, на краю — JWT (ADR 0005) и глубина ≤ 8.

## Альтернативы

- REST-gateway: агрегацию под каждый экран пришлось бы писать вручную, нет SDL-контракта, которого требует задание.
- Schema stitching: связи схем описываются в gateway, а не в подграфах — владение типами размывается.
- Hive Gateway (MIT, совместим с Federation v2): нет готового драйвера `@nestjs/graphql`. `@apollo/gateway` под
  Elastic-2.0 запрещает лишь предоставлять gateway как управляемый сервис — для self-hosted курсовой это не
  ограничение; Hive Gateway — путь миграции, если понадобится OSI-лицензия.

## Последствия

- (+) Supergraph — источник codegen-типов web; query plan сам обходит подграфы (e2e 45/45, 6 упражнений → 1 `$in`).
- (−) Gateway — стартовая зависимость: слушает порт только после композиции (нужен startupProbe), при rollout ждал
  133 с IP удалённого пода до введения таймаута 10 с; `@opentelemetry` из зависимостей Apollo — 53 МБ в образе.
