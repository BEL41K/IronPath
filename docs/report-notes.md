# IronPath — заметки для пояснительной записки

Структура — SPEC.md §11.4. Только факты: версии, цифры, пути.

## 1. Стек и версии

| Компонент | Технология | Версия | Роль |
|---|---|---|---|
| ОС разработчика | Windows 11 Home | 10.0.26300 | хост |
| Контейнеризация | Docker Desktop (WSL2), Docker CLI | 28.0.4, Compose 2.34.0 | dev-окружение, сборка образов |
| Kubernetes | kind / kubectl | 0.33.0 / 1.32.2 | локальный кластер |
| Рантайм | Node.js / npm | 22.23.5 / 10.9.9 | все сервисы и сборка |
| Язык | TypeScript | 6.0.3 | весь код |
| Линтинг | ESLint / typescript-eslint / Prettier | 10.16 / 8.75 / 3.10 | качество кода |
| Валидация | zod | 4.6 | контракты событий, входные данные |
| БД | MongoDB | 7.0.48 (образ mongo:7.0) | database-per-service |
| Брокер | RabbitMQ | 3.13.7 (образ rabbitmq:3.13-management) | доменные события |
| Утилиты | GNU make / jq | 4.4.1 / 1.8.2 | Makefile, smoke-скрипты |
| Backend-фреймворк | NestJS (`@nestjs/core`, `@nestjs/platform-express`) | 12.6.3 | MVC: резолверы, DI, модули |
| GraphQL-интеграция | `@nestjs/graphql` / `@nestjs/apollo` | 14.2.2 / 14.2.2 | schema-first подграфы, gateway-драйвер |
| GraphQL-сервер | Apollo Server (`@apollo/server`) | 5.5.4 | HTTP-слой GraphQL |
| Federation | `@apollo/gateway` / `@apollo/subgraph` | 2.14.5 / 2.17.0 | supergraph (Federation v2.3) |
| GraphQL | graphql-js | 16.15.0 | ядро; v17 несовместим с Apollo Server 5 |
| ODM | mongoose / `@nestjs/mongoose` | 9.13.2 / 12.0.2 | Model (persistence), Repository |
| Скаляры | graphql-scalars | 2.0.1 | `DateTime`, `Date` |
| Безопасность | jsonwebtoken / bcryptjs | 9.0.3 / 3.0.3 | JWT HS256 (TTL 24 ч), bcrypt cost 10 |
| Батчинг | dataloader | 2.2.3 | `_entities` → один `$in` |
| Ограничение запросов | graphql-depth-limit | 1.1.0 | глубина ≤ 8 |

Лицензии (проверено по `node_modules/*/package.json`): `@apollo/gateway` — **Elastic-2.0**
(не OSI-лицензия: запрещает предоставлять gateway как управляемый сервис третьим лицам; для учебного
проекта и self-hosted использования ограничений нет; MIT-альтернатива — Hive Gateway, упомянуть в
ADR 0002). Остальные ключевые пакеты — MIT, bcryptjs — BSD-3-Clause.

## 2. Структура репозитория и LOC

## 3. ФТ → реализация

| ФТ | Сервис | Где в коде | Экран |
|---|---|---|---|
| ФТ-01 | auth | `apps/auth-service/src/users/users.service.ts` (`register`, `login`), `domain/password.ts`, `domain/token.ts` | |
| ФТ-02 | auth | `users.service.ts` (`updateProfile`), `users.resolver.ts` (`me`) | |
| ФТ-03 | catalog | `apps/catalog-service/src/exercises/exercises.repository.ts` (`find`: regex по `name`, фильтры) | |
| ФТ-04 | catalog | `exercises.service.ts` (`createCustom`, `deleteCustom`), видимость — `domain/exercise.ts` (`isVisibleTo`) | |
| ФТ-05 | training | `apps/training-service/src/plans/*` (CRUD, `duplicate`, мягкое удаление) | |
| ФТ-06 | training | `apps/training-service/src/schedule/*` (`scheduleStatus` — вычисление MISSED/DONE) | |
| ФТ-07 | training | `apps/training-service/src/sessions/domain/session.ts` (чистые операции агрегата), `sessions.service.ts` | |
| ФТ-08 | training | `sessions.service.ts` (`lastPerformance`) | |
| ФТ-09 | training | `sessions.service.ts` (`complete`, `discard`, `logPast`) | |
| ФТ-10 | training | `sessions.repository.ts` (`listCompleted` с пагинацией), `delete` | |

## 4. Фрагменты кода

| Фрагмент | Файл:строки | Зачем |
|---|---|---|
| JWT-контекст на краю | `apps/gateway/src/auth/jwt-context.ts:18-36` | нет токена → аноним, невалидный → `UNAUTHENTICATED` 401 |
| AuthenticatedDataSource | `apps/gateway/src/auth/authenticated-data-source.ts:9-21` | удаляет входящие `x-user-*`, ставит свои из JWT |
| Композиция с ретраями | `apps/gateway/src/composition/retrying-supergraph.ts:19-49` | gateway переживает поздний старт подграфов |
| `@ResolveReference` + DataLoader | `apps/catalog-service/src/exercises/exercises.resolver.ts:35-45`, `exercise.loader.ts:1-10` | батч `_entities` → один `$in` |
| Repository + оптимистичная блокировка | `apps/training-service/src/sessions/sessions.repository.ts:65-92` | сохранение агрегата сессии с проверкой `version` |
| Частичный уникальный индекс | `apps/training-service/src/sessions/schemas/session.schema.ts:78-82` | ≤ 1 активной тренировки (НФТ-05) |

## 5. Результаты тестов и замеров

- Фаза 1, приёмочный e2e через gateway (`tests/e2e/federation.e2e.mjs`): **45/45 PASS**, вывод —
  `docs/testing/phase1-federation.txt`.
- DataLoader (профилировщик Mongo, `ironpath_catalog`, уровень 2): `myPlans { exercises { exercise { name } } }`
  для плана из 6 упражнений → **1** запрос `find({ _id: { $in: [6 id] } })` к catalog.

## 6. Рисунки (диаграммы и скриншоты)

## 7. Команды запуска

## 8. Ограничения и направления развития

## 9. Проблемы и решения

- Хост — Windows, а не Linux: bash-скрипты запускаются через Git Bash, Makefile явно использует
  `C:/PROGRA~1/Git/bin/bash.exe` (в PATH `bash` указывает на WSL без дистрибутива).
- `core.autocrlf=true` на хосте → `.gitattributes` с `eol=lf` (первый коммит фазы 0, `71f9fff`).
- TypeScript 7.0 (нативный компилятор) не поддерживается typescript-eslint (`<6.1`), ts-jest (`<7`) и
  @nestjs/cli (`~6.0`) → зафиксирован TypeScript `~6.0.3`.

## Журнал фаз

### Фаза 0 — окружение и каркас (2026-12-07) ✅
- `make env-check` → «All good» (exit 0): git 2.46.2, Docker 28.0.4 / Compose 2.34.0, kind 0.33.0,
  kubectl 1.32.2, jq 1.8.2, GNU make 4.4.1, Node 22.23.5, npm 10.9.9.
- Docker Desktop после `.wslconfig`: 10 ГБ RAM, 8 CPU (`docker info`).
- `make infra-up` (`docker compose up -d --wait mongo rabbitmq`) → оба контейнера `healthy` за 9 с;
  MongoDB 7.0.48, RabbitMQ 3.13.7, management API `:15672/api/overview` отвечает.
- Каркас: npm workspaces (`apps/*`, `packages/*`), `packages/shared` (enum'ы + zod-схемы событий §6),
  `tsconfig.base.json` (strict), ESLint 10 + Prettier, `.env.example`, `infra/docker-compose.yml`, `Makefile`.
- `make lint` — 0 ошибок; `npm run build`/`typecheck` для `@ironpath/shared` — успешно.
- Проблема: первый pull с Docker Hub упал по `TLS handshake timeout`, повтор прошёл.

### Фаза 1 — подграфы и gateway (2026-12-07) ✅
- SDL 4 подграфов (Federation v2.3): `apps/{auth,catalog,training,stats}-service/src/graphql/*.graphql`;
  копии и supergraph — `docs/schema/` (`npm run schema:dump`, supergraph — 350 строк, 37 типов/enum/input).
- Сервисы: auth (:4001), catalog (:4002, seed 57 системных упражнений, upsert по `slug`),
  training (:4003, планы/расписание/сессии без outbox), stats (:4004, Federation-связка и чтение
  read-модели; проекции — фаза 2), gateway (:4000, Apollo Sandbox на `/graphql`).
- Запуск: `make infra-up`, `npm run build`, `npm run start:services`; gateway собрал supergraph со 2-й
  попытки (стартовал раньше auth-service) — ретраи работают.
- Критерии §12 проверены e2e (45/45): register/login, `me`, `exercises`, план, старт по расписанию →
  подходы из плана, `logSet` ×3, `completeSession`, запрос `session { exercises { exercise { name } } newRecords }`
  через 3 подграфа, чужие план/сессия недоступны (`null`/`NOT_FOUND`), подделанный `x-user-id` без
  токена → `UNAUTHENTICATED`, невалидный токен → HTTP 401, глубина 10 → отказ depth-limit (8),
  вторая активная тренировка → `CONFLICT`.
- Проблема: `scalar Date` с `LocalDateResolver` из graphql-scalars переименовывался в `LocalDate`
  в исполняемой схеме, а в композицию уходил SDL с `Date` → gateway получал `Unknown type "Date"`.
  Решение — скаляр с явным именем (`apps/training-service/src/common/scalars.ts`).
- Проблема: правило `consistent-type-imports` предлагало `import type` для классов, внедряемых через
  конструктор → сломало бы DI NestJS. Решение — `parserOptions.emitDecoratorMetadata` в ESLint.
- Проблема: двойные декларации `@apollo/server` (ESM для `@nestjs/apollo`, CJS для сборки) → приведение
  типа плагина Sandbox с комментарием (`apps/gateway/src/app.module.ts`).
