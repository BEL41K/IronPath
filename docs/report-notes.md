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
| AMQP-клиент | amqplib / amqp-connection-manager | 2.4.3 / 5.0.1 | outbox-relay (publisher confirms), consumer stats |
| Unit-тесты | jest / ts-jest / jest-junit | 30.5.2 / 29.4.15 / 17.0.0 | домен stats и outbox, JUnit XML для Jenkins |
| Web: UI | React / React Router | 19.3.1 / 8.5.3 | SPA, маршруты §8 |
| Web: сборка | Vite / @vitejs/plugin-react | 8.4.1 / 6.3.1 | dev-сервер :5173 (прокси `/graphql` → :4000), сборка |
| Web: данные | Apollo Client / graphql-codegen (client-preset) | 4.3.9 / 8.0.0 (7.0.1) | нормализованный кэш (Model), типы из `docs/schema/supergraph.graphql` |
| Web: стили | Tailwind CSS / radix-ui (shadcn/ui-компоненты) | 4.3.5 / 1.8.4 | светлая тема (тёмная палитра сохранена), мобильная вёрстка |
| Web: шрифты | Onest / Nunito (`@fontsource-variable/*`, лицензия OFL) | 5.3.2 / 5.3.1 | основной текст / заголовки и цифры; раздаются самим nginx, без внешних CDN |
| Web: графики и даты | Recharts / date-fns (`ru`) | 3.11.3 / 4.4.0 | прогресс, объём по неделям, календарь |
| Web: линтинг | eslint-plugin-react-hooks / react-refresh | 7.1.1 / 0.5.8 | правила хуков и React Compiler |
| Базовые образы | node:22-alpine / nginx:stable-alpine | Node 22.23.5 / nginx 1.30.8 | рантайм сервисов / web |
| Кластер | kindest/node (Kubernetes) / containerd | v1.37.0 / 2.3.4 | 2 узла: control-plane + worker |
| Метрики | metrics-server | v0.9.1 | `kubectl top`, HPA gateway |
| CI/CD | Jenkins LTS (`jenkins/jenkins:lts-jdk21`) / JDK | 2.580.3 / 21.0.13 | пайплайн `Jenkinsfile`, контроллер в Docker (:8081) |
| Плагины Jenkins | configuration-as-code / job-dsl / workflow-aggregator / git / junit / pipeline-stage-view | 2154.v69dc… / 3759.v91c1… / 608.v6737… / 5.11.0 / 1458.1460… / 2.41 | JCasC, джоба из кода, Pipeline, отчёт тестов |
| Нагрузочные тесты | k6 (`grafana/k6:2.4.0`) | 2.4.0 | `tests/load/k6-read.js`, этап «Load test» |
| Интеграционные тесты | `node:test` (Node 22) / supertest / `@nestjs/testing` / mongodb-memory-server | — / 7.3.2 / 12.6.3 / 11.4.0 (MongoDB 7.0.14) | подграфы in-process на Mongo в памяти, JUnit через `--test-reporter=junit` |
| Скриншоты | Playwright (`mcr.microsoft.com/playwright:v1.65.2-noble`) | 1.65.2 | `tests/screenshots/capture.mjs` |
| Диаграммы | PlantUML (`plantuml/plantuml`, stdlib C4) / draw.io | 1.2026.10 | `docs/diagrams` |
| Подсчёт строк | cloc (`aldanial/cloc`) | — | LOC в §2 |

Лицензии (проверено по `node_modules/*/package.json`): `@apollo/gateway` — **Elastic-2.0**
(не OSI-лицензия: запрещает предоставлять gateway как управляемый сервис третьим лицам; для учебного
проекта и self-hosted использования ограничений нет; MIT-альтернатива — Hive Gateway, упомянуть в
ADR 0002). Остальные ключевые пакеты — MIT, bcryptjs — BSD-3-Clause.

## 2. Структура репозитория и LOC

```
apps/{gateway,auth-service,catalog-service,training-service,stats-service}/src
    graphql/*.graphql      SDL подграфа (контракт первичен)
    <модуль>/*.resolver.ts Controller (GraphQL)
    <модуль>/*.service.ts  сценарии, вызовы домена
    <модуль>/domain/*      чистая доменная логика + unit-тесты
    <модуль>/*.repository.ts, schemas/*  Repository и Model (mongoose)
apps/web/src               pages (View) → hooks (Controller) → Apollo cache (Model), components/ui
packages/shared            enum'ы, zod-контракты событий §6, топология RabbitMQ, Nest-утилиты
infra/                     docker/service.Dockerfile, docker-compose.yml, kind/, k8s/{base,overlays/kind,metrics-server}, jenkins/
scripts/                   k8s-*, build-images, seed-demo.mts, smoke, load-test, resilience, screenshots, lib/graphql.sh
tests/                     e2e/*.e2e.mjs, integration/*.int-spec.mts, load/k6-read.js, screenshots/capture.mjs
docs/                      SPEC, adr/, diagrams/ (+png/), schema/, testing/, screenshots/
```

LOC — `cloc` (образ `aldanial/cloc`, без `node_modules`, `dist`, `generated`, `coverage`, JSON), коммит `8e6562e`:

| Каталог | Файлов | Строк кода | Из них |
|---|---|---|---|
| `apps/gateway` | 7 | 184 | TypeScript |
| `apps/auth-service` | 14 | 388 | TS 342, GraphQL 46 |
| `apps/catalog-service` | 14 | 560 | TS 497, GraphQL 63 |
| `apps/training-service` | 39 | 2 217 | TS 2 068, GraphQL 149 |
| `apps/stats-service` | 25 | 1 411 | TS 1 332, GraphQL 79 |
| `apps/web` | 75 | 6 618 | TS/TSX 6 462, CSS 120, Dockerfile 21, HTML 15 |
| `packages/shared` | 10 | 287 | TypeScript |
| **Итого приложение** | **184** | **11 665** | |
| `tests` | 9 | 1 251 | JS 855, TS 396 |
| `scripts` | 13 | 857 | bash 490, TS 367 |
| `infra` | 23 | 1 177 | YAML 1 085, Dockerfile 84 |

## 3. ФТ → реализация

| ФТ | Сервис | Где в коде | Экран |
|---|---|---|---|
| ФТ-01 | auth | `apps/auth-service/src/users/users.service.ts` (`register`, `login`), `domain/password.ts`, `domain/token.ts` | `/login`, `/register` (`apps/web/src/pages/AuthPage.tsx`) |
| ФТ-02 | auth | `users.service.ts` (`updateProfile`), `users.resolver.ts` (`me`) | `/profile` |
| ФТ-03 | catalog | `apps/catalog-service/src/exercises/exercises.repository.ts` (`find`: regex по `name`, фильтры) | `/exercises`, пикер упражнений |
| ФТ-04 | catalog | `exercises.service.ts` (`createCustom`, `deleteCustom`), видимость — `domain/exercise.ts` (`isVisibleTo`) | `/exercises` («Своё упражнение») |
| ФТ-05 | training | `apps/training-service/src/plans/*` (CRUD, `duplicate`, мягкое удаление) | `/plans`, `/plans/:id` |
| ФТ-06 | training | `apps/training-service/src/schedule/*` (`scheduleStatus` — вычисление MISSED/DONE) | `/calendar` (месяц/неделя) |
| ФТ-07 | training | `apps/training-service/src/sessions/domain/session.ts` (чистые операции агрегата), `sessions.service.ts` | `/workout` (`hooks/useActiveWorkout.ts`) |
| ФТ-08 | training + web | `sessions.service.ts` (`lastPerformance`); таймер — `apps/web/src/hooks/useRestTimer.ts` | `/workout` («Прошлый раз», таймер отдыха) |
| ФТ-09 | training | `sessions.service.ts` (`complete`, `discard`, `logPast`) + outbox-событие | `/workout` (завершение), `/history/new` |
| ФТ-10 | training | `sessions.repository.ts` (`listCompleted` с пагинацией), `delete` + tombstone | `/history`, `/history/:id` |
| ФТ-11 | stats | `apps/stats-service/src/stats/domain/records.ts` (детекция), `projection/projection.repository.ts` (CAS) | `/progress` (таблица рекордов), дашборд |
| ФТ-12 | stats | `stats.repository.ts` (`exerciseProgress`), `domain/one-rep-max.ts` (Эпли) | `/progress` («Динамика упражнения») |
| ФТ-13 | stats | `stats.repository.ts` (`$dateTrunc` по неделям в `APP_TZ`), `domain/streaks.ts`, `domain/series.ts` | `/` (дашборд, тепловая карта), `/progress` |
| ФТ-14 | stats + web | `WorkoutSession.newRecords` (`stats.resolver.ts`), поллинг — `apps/web/src/hooks/useSessionRecords.ts` | сводка после завершения тренировки |

## 4. Фрагменты кода

| Фрагмент | Файл:строки | Зачем |
|---|---|---|
| JWT-контекст на краю | `apps/gateway/src/auth/jwt-context.ts:18-36` | нет токена → аноним, невалидный → `UNAUTHENTICATED` 401 |
| AuthenticatedDataSource | `apps/gateway/src/auth/authenticated-data-source.ts:15-34` | удаляет входящие `x-user-*`, ставит свои из JWT |
| Композиция с ретраями | `apps/gateway/src/composition/retrying-supergraph.ts:19-49` | gateway переживает поздний старт подграфов |
| `@ResolveReference` + DataLoader | `apps/catalog-service/src/exercises/exercises.resolver.ts:35-45`, `exercise.loader.ts:1-10` | батч `_entities` → один `$in` |
| Repository + оптимистичная блокировка | `apps/training-service/src/sessions/sessions.repository.ts:65-92` | сохранение агрегата сессии с проверкой `version` |
| Частичный уникальный индекс | `apps/training-service/src/sessions/schemas/session.schema.ts:78-82` | ≤ 1 активной тренировки (НФТ-05) |
| Outbox атомарно со сменой статуса | `apps/training-service/src/sessions/sessions.service.ts:120-129`, `sessions.repository.ts:21-40, 74-100` | событие не теряется и не публикуется без факта |
| Tombstone при удалении | `apps/training-service/src/sessions/sessions.service.ts:170-189` | WorkoutDeleted без транзакций Mongo |
| Outbox-relay (интервал 2 с + kick, аренда, backoff) | `apps/training-service/src/outbox/outbox.relay.ts:39-130`, захват — `outbox.repository.ts:51-100` | at-least-once, безопасно при 2 репликах |
| Publisher confirms | `apps/training-service/src/outbox/event-publisher.ts:45-55` | persistent-сообщения + ConfirmChannel |
| Payload события | `apps/training-service/src/outbox/domain/outbox.ts:63-102` | контракт §6 (только выполненные подходы) |
| CatalogClient + LRU | `apps/training-service/src/catalog/catalog.client.ts:43-73`, `lru-cache.ts` | обогащение события через `_entities` |
| Топология RabbitMQ | `packages/shared/src/events.ts:26-36` | topic-exchange, DLX, очередь stats, DLQ |
| Идемпотентный consumer | `apps/stats-service/src/stats/projection/workout-events.consumer.ts:45-104` | manual ack, prefetch 10, DLQ |
| Применение событий | `apps/stats-service/src/stats/projection/projection.service.ts:22-72` | `processed_events`, upsert факта, пересчёт при удалении |
| CAS рекорда | `apps/stats-service/src/stats/projection/projection.repository.ts:96-117` | рекорд нельзя понизить гонкой реплик |
| Детекция рекордов / 1ПМ / серии | `apps/stats-service/src/stats/domain/records.ts:27-128`, `one-rep-max.ts:13-17`, `streaks.ts:16-38` | ФТ-11, ФТ-12, ФТ-13 |
| Агрегация по неделям | `apps/stats-service/src/stats/stats.repository.ts:29-36, 74-102` | `$dateTrunc` (неделя с понедельника, `APP_TZ`) |
| Контроллер активной тренировки (web) | `apps/web/src/hooks/useActiveWorkout.ts:87-278` | MVC на клиенте: View → хук → кэш Apollo |
| SerialLink (web) | `apps/web/src/lib/apollo.ts:14-57` | мутации сессии по очереди при оптимистичном UI |
| Таймер отдыха | `apps/web/src/hooks/useRestTimer.ts:38` | отсчёт от абсолютного дедлайна, не от тиков |
| Jenkinsfile: сборка → загрузка → деплой → smoke | `Jenkinsfile:83-107`, `scripts/k8s-deploy.sh:14-27` | образы с тегом-sha, overlay с закреплёнными тегами, ожидание всех rollout |
| Deployment gateway с probes | `infra/k8s/base/gateway.yaml:47-71` | ресурсы, startup/readiness/liveness, `preStop`, read-only FS |
| HPA gateway | `infra/k8s/base/gateway-hpa.yaml:1-19` | 2..5 реплик по CPU 70 % |
| Таймаут запросов к подграфам | `apps/gateway/src/auth/authenticated-data-source.ts:9, 16-21` | gateway не зависает на IP удалённого пода при rollout |

## 5. Результаты тестов и замеров

- Фаза 1, приёмочный e2e через gateway (`tests/e2e/federation.e2e.mjs`): **45/45 PASS**, вывод —
  `docs/testing/phase1-federation.txt`.
- DataLoader (профилировщик Mongo, `ironpath_catalog`, уровень 2): `myPlans { exercises { exercise { name } } }`
  для плана из 6 упражнений → **1** запрос `find({ _id: { $in: [6 id] } })` к catalog.
- Unit-тесты (`npm test`, вывод — `docs/testing/phase2-unit-tests.txt`): stats-service **38/38**, покрытие
  `src/stats/domain` — **100 %** statements/branches/functions/lines (порог 70 % в `coverageThreshold`);
  training-service **17/17** (`outbox/domain` и `catalog/lru-cache.ts` — 100 %, `sessions/domain` — 41 %).
- Приёмка фазы 2 на `main` (стек :4000–4004, после слияния фаз 2 и 3):
  - `tests/e2e/federation.e2e.mjs` — **45/45** (`docs/testing/phase2-federation.txt`);
  - `tests/e2e/events.e2e.mjs` — **9/9** (`docs/testing/phase2-events.txt`): НФТ-02 `completeSession` →
    обновлённый `statsOverview`, n = 20: **p50 89 мс, p95 96 мс, max 98 мс** (цель ≤ 3 с); повторная
    публикация того же события ×2 → статистика не изменилась (21 → 21 тренировок, 9190 → 9190 кг, 6 → 6
    рекордов); невалидное сообщение → `stats.dlq`; удаление более тяжёлой тренировки → `MAX_WEIGHT`
    110 → 105 кг за 92 мс.
  - `npm run seed`: 25 тренировок за 10 недель, 3 плана, 6 записей расписания; статистика догнала за
    0,8 с; `statsOverview` — 25 тренировок, 215 056 кг, серия 2 / лучшая 4 недели; 46 личных рекордов.
    Полный вывод запросов §5.4 — `docs/testing/phase2-stats.txt`.
- Ретраи relay (стенд агента фазы 2, :5000): при недоступном catalog — повторы через 1/2/4/8/16 с;
  процесс убит во время аренды → новый экземпляр опубликовал событие после истечения аренды (30 с).
- Веб-клиент (фаза 3), браузер, демо-аккаунт: старт запланированной тренировки → подходы 200×5 и 180×6
  → завершение → в сводке через ~1 с **3 новых рекорда** (1ПМ 233,5 кг, 200 кг × 5, объём 2 080 кг);
  `/progress` строит графики по данным seed. Ширина 390 px: `scrollWidth = 390` на `/`, `/workout`,
  `/plans`, `/plans/new`, `/calendar`, `/history`, `/history/new`, `/progress`, `/exercises`, `/profile`.
- Сборка web: 4 449 модулей, основной чанк 833 kB (236 kB gzip), чанк Recharts 431 kB (122 kB gzip).
- Фаза 4, образы (`scripts/build-images.sh`, тег = короткий sha `1dcd69e`): холодная сборка 6 образов —
  **327 с**; размеры: gateway 459 МБ, auth 489 МБ, catalog 486 МБ, training 490 МБ, stats 490 МБ, web 103 МБ
  (в сервисах `node_modules` 212 МБ, из них `@opentelemetry` 53 МБ от Apollo, typescript 24 МБ).
- `make dev` (Compose, образы из кэша): все 8 контейнеров `healthy` за **42 с**; e2e через gateway :4000 —
  federation **41/41** (`GATEWAY_ONLY_HEALTH=1`), events **9/9**, НФТ-02 p95 **101 мс**; seed через nginx
  `:3000/graphql` — успешно (`docs/testing/phase4-compose-*.txt`).
- `make k8s-up` (kind, `SKIP_BUILD=1`): создание кластера 38 с, загрузка 9 образов в 2 узла 70–133 с, деплой
  с ожиданием всех rollout **29 с**; весь `k8s-up` на существующем кластере — **103 с**. Все 10 подов Ready,
  0 рестартов. Через `http://localhost:8080/graphql` (NodePort 30080 → nginx → gateway): federation **41/41**,
  events **9/9**, НФТ-02 p95 **117 мс**, seed — успешно; RabbitMQ UI `:15672` (3.13.7).
  `kubectl get hpa` → `cpu: 64%/70%`, `ScalingActive=True`. Потребление: worker 769m CPU / 1873 МиБ,
  поды сервисов 73–92 МиБ (`docs/testing/phase4-kind-*.txt`).
- Фаза 5, Jenkins, сборка `ironpath #2` (коммит `eca86a1`, лог — `docs/testing/phase5-jenkins-build-2.txt`):
  **SUCCESS за 6 мин 24 с** (цель НФТ-08 ≤ 10 мин). Этапы: Checkout 35 с, Install 24 с, Lint 10 с, Unit tests 9 с
  (JUnit **55/55**: stats 38, training 17), Build images 149 с (6 образов параллельно, тег `eca86a1`),
  Load into kind 64 с, Deploy 24 с, Smoke 2 с. Smoke через `http://ironpath-control-plane:30080`: PASS за 1298 мс,
  НФТ-02 — статистика обновилась через **317 мс** после `completeSession`, `newRecords` = 1ПМ 128,5 / 110 кг /
  объём 1575 кг. После сборки все 6 Deployment — образы `ironpath/*:eca86a1`, 10 подов Ready, 0 рестартов.
- Smoke-скрипт (`scripts/smoke.sh`) с хоста: kind `:8080` и Compose `:3000` — PASS (`docs/testing/smoke-{kind,compose}.txt`).
- **Фаза 6** (итоговая таблица по всем ФТ/НФТ — `docs/testing/results.md`):
  - Unit (`npm test`, `docs/testing/unit-tests.txt`): **59/59** — stats 38 (`stats/domain` 100 %), training 17
    (`outbox/domain` 100 %, всего 62 % statements), auth 4 (`users/domain` 100 %: bcrypt cost 10, JWT HS256/24 ч).
  - Интеграционные (`make test-integration`, `docs/testing/integration-tests.txt`, JUnit `junit/integration.xml`):
    **13/13 за 13,1 с** (auth 4, training 5, stats 4) на mongodb-memory-server (MongoDB 7.0.14, с авторизацией);
    в контейнере Jenkins — 13/13 за 19,5 с.
  - e2e через gateway (`tests/e2e/federation.e2e.mjs`, дополнен 8 проверками отмен и пагинации):
    **49/49** на Compose и на kind (`docs/testing/phase6-federation-{compose,kind}.txt`).
  - Smoke: Compose — PASS за 4 716 мс, НФТ-02 **632 мс**; kind (образы `85ac69d`) — PASS за 5 060 мс, НФТ-02 **659 мс**.
  - k6, 50 VU × 60 с (`docs/testing/k6-{compose,kind}.{txt,json}`):

    | Стенд | Точка входа | p50 | p90 | p95 | p99 | RPS | Запросов | Ошибок |
    |---|---|---|---|---|---|---|---|---|
    | Compose | gateway `:4000` | 120 мс | 190 мс | **225 мс** | 528 мс | 359 | 21 646 | 0 % |
    | kind | nginx `:8080` → gateway | 155 мс | 244 мс | **284 мс** | 471 мс | 344 | 20 721 | 0 % |

    История на kind: лимит 500m CPU — p95 **810 мс** (CFS-троттлинг: stats-service — 869 из 2 056 периодов,
    75 с суммарно; nginx — 8 воркеров в cgroup на 0,5 CPU) → лимит 1 CPU — 582 мс → автотюнинг воркеров nginx
    + mongo 2 CPU — 299,5 мс → повтор — 283,8 мс.
  - Устойчивость (`make resilience`, kind, `docs/testing/resilience.txt`): stats-service 0 реплик → 3 тренировки
    завершены, в durable-очереди 3 сообщения / 0 consumers; после `scale 1` статистика догнала за **7,9 с**
    (под Ready через 6 с), очередь 0, потерь и дублей нет. Удаление пода gateway → новый Ready через **6,9 с**,
    за время замены 8 успешных запросов и 0 ошибок (вторая реплика).
  - Состояние kind после деплоя `85ac69d` (`docs/testing/k8s-state.txt`): 10 подов Running, 0 рестартов;
    HPA `cpu: 11%/70%` (2..5); потребление: сервисы 1–8m CPU и 71–102 МиБ, mongo 115m/96 МиБ, rabbitmq 126m/53 МиБ.
  - Jenkins `#3` (коммит `b2f46de`, запущен опросом SCM): SUCCESS за **1 мин 49 с** (слои образов из кэша).
  - Jenkins `#6` (коммит `074a8e1`, итог фазы 6, пустой кэш сборки Docker): SUCCESS за **4 мин 37 с** —
    Checkout 2 с, Install 28 с, Lint 9 с, Unit tests 7 с, Integration tests 22 с, Build images 125 с,
    Load into kind 59 с, Deploy 15 с, Smoke 1 с (Load test пропущен по условию). JUnit: **72 пройдено, 0 упало**
    (59 unit + 13 интеграционных). Деплой `074a8e1` за 15 с, smoke PASS за 1221 мс, НФТ-02 — 324 мс.
    Сборки `#4` и `#5` того же коммита прерваны (ABORTED) из-за падения Docker Desktop (§9), не из-за кода.

## 6. Рисунки (диаграммы и скриншоты)

Диаграммы — `docs/diagrams/*.puml` → `docs/diagrams/png/*.png` (`make diagrams`), DFD — `*.drawio`,
PNG рядом в `png/` (2×, отрисованы по той же геометрии; после правки в draw.io экспортировать заново). Скриншоты — `docs/screenshots/NN-*.png` (`make screenshots`,
Playwright 1.65.2, Compose-стенд после `make seed`, светлая тема, 1440×900 и 390×844 @2x).

| № | Файл | Подпись |
|---|---|---|
| 1 | `diagrams/png/c4-context.png` | Рисунок 1 – Диаграмма контекста системы IronPath (C4, уровень 1) (разработано автором) |
| 2 | `diagrams/png/c4-container.png` | Рисунок 2 – Диаграмма контейнеров IronPath (C4, уровень 2) (разработано автором) |
| 3 | `diagrams/png/component-gateway.png` | Рисунок 3 – Диаграмма компонентов API Gateway (разработано автором) |
| 4 | `diagrams/png/component-training.png` | Рисунок 4 – Диаграмма компонентов training-service (разработано автором) |
| 5 | `diagrams/png/component-web.png` | Рисунок 5 – Диаграмма компонентов веб-клиента (разработано автором) |
| 6 | `diagrams/png/seq-auth.png` | Рисунок 6 – Диаграмма последовательности входа и аутентифицированного запроса (разработано автором) |
| 7 | `diagrams/png/seq-federated-query.png` | Рисунок 7 – Диаграмма последовательности федеративного запроса тренировки (разработано автором) |
| 8 | `diagrams/png/seq-complete-workout.png` | Рисунок 8 – Диаграмма последовательности завершения тренировки и обновления статистики (разработано автором) |
| 9 | `diagrams/png/er-logical.png` | Рисунок 9 – Логическая модель данных (разработано автором) |
| 10 | `diagrams/png/data-model-mongo.png` | Рисунок 10 – Физическая документная модель данных MongoDB (разработано автором) |
| 11 | `diagrams/png/deployment.png` | Рисунок 11 – Диаграмма развёртывания в kind (разработано автором) |
| 12 | `diagrams/png/cicd-pipeline.png` | Рисунок 12 – Диаграмма деятельности конвейера CI/CD в Jenkins (разработано автором) |
| 13 | `diagrams/png/dfd-level0.png` | Рисунок 13 – Контекстная диаграмма потоков данных (DFD, уровень 0) (разработано автором) |
| 14 | `diagrams/png/dfd-level1.png` | Рисунок 14 – Диаграмма потоков данных первого уровня (DFD, уровень 1) (разработано автором) |
| 15 | `screenshots/01-dashboard.png` | Рисунок 15 – Главная страница (дашборд) демо-пользователя (разработано автором) |
| 16 | `screenshots/02-exercises-panel.png` | Рисунок 16 – Каталог упражнений с панелью упражнения, рекордами и графиком прогресса (разработано автором) |
| 17 | `screenshots/03-plans.png` | Рисунок 17 – Список планов тренировок (разработано автором) |
| 18 | `screenshots/04-plan-editor.png` | Рисунок 18 – Редактор плана тренировки (разработано автором) |
| 19 | `screenshots/05-calendar.png` | Рисунок 19 – Календарь тренировок (месяц) (разработано автором) |
| 20 | `screenshots/06-workout-rest-timer.png` | Рисунок 20 – Активная тренировка с таймером отдыха (разработано автором) |
| 21 | `screenshots/07-dashboard-mobile.png` | Рисунок 21 – Дашборд на мобильном экране 390 px (разработано автором) |
| 22 | `screenshots/08-workout-mobile.png` | Рисунок 22 – Активная тренировка на мобильном экране 390 px (разработано автором) |
| 23 | `screenshots/09-summary-records.png` | Рисунок 23 – Сводка после завершения тренировки с новыми личными рекордами (разработано автором) |
| 24 | `screenshots/10-history.png` | Рисунок 24 – История тренировок (разработано автором) |
| 25 | `screenshots/11-session-detail.png` | Рисунок 25 – Детальный просмотр тренировки (разработано автором) |
| 26 | `screenshots/12-progress.png` | Рисунок 26 – Страница прогресса: объём по неделям, группы мышц, динамика упражнения (разработано автором) |
| 27 | `screenshots/13-profile.png` | Рисунок 27 – Профиль пользователя (разработано автором) |
| 28 | `screenshots/14-apollo-sandbox.png` | Рисунок 28 – Запрос к API Gateway в Apollo Sandbox (разработано автором) |
| 29 | `screenshots/15-rabbitmq-queue.png` | Рисунок 29 – Очередь stats.workout-events в RabbitMQ Management (разработано автором) |
| 30 | `screenshots/16-jenkins-stage-view.png` | Рисунок 30 – Stage View конвейера ironpath в Jenkins (разработано автором) |

Терминальные выводы для скриншотов вручную: `docs/testing/k8s-state.txt` (`kubectl get pods -o wide`,
`kubectl get hpa`, `kubectl top pods`). Ранние скриншоты dev-сборки — `docs/screenshots/dev/*.jpg`
(таймер отдыха, конфликт второй активной тренировки, календарь на телефоне).

## 7. Команды запуска

| Команда | Что делает |
|---|---|
| `make env-check` | проверка инструментов на хосте |
| `make dev` / `make dev-down` | весь стек в Docker Compose: web http://localhost:3000, gateway :4000, RabbitMQ UI :15673 |
| `make infra-up` + `npm run start:services` | только Mongo и RabbitMQ в Docker, сервисы из исходников (разработка) |
| `make images` | сборка 6 образов `ironpath/<app>:<sha>` |
| `make k8s-up` | kind-кластер → образы → загрузка в узлы → Secret из `.env` → metrics-server → деплой; web http://localhost:8080, RabbitMQ UI :15672 |
| `make k8s-deploy` / `make k8s-down` | повторный деплой с тегом `TAG` / удаление кластера |
| `make seed` | демо-данные через gateway (`GATEWAY_URL`) |
| `make jenkins-up` / `make jenkins-down` | Jenkins на http://localhost:8081 (JCasC, джоба `ironpath`, опрос GitHub раз в 2 мин); нужен поднятый kind |
| `make smoke` / `make load-test` | smoke-сценарий и k6 против стенда `STAND=kind` (по умолчанию) или `STAND=compose` |
| `make lint` / `make test` | ESLint + Prettier / unit-тесты Jest всех сервисов |
| `make test-integration` | сборка сервисов и интеграционные тесты на mongodb-memory-server |
| `npm run test:e2e` / `npm run test:e2e:events` | приёмочные e2e через gateway (`GATEWAY_URL`) / события и идемпотентность |
| `make resilience` | kind: отключение stats-service и удаление пода gateway → `docs/testing/resilience.txt` |
| `make diagrams` | PNG из `docs/diagrams/*.puml` (образ `plantuml/plantuml`) |
| `make screenshots` | скриншоты для отчёта с Compose-стенда (Playwright в Docker, `ONLY=<имена>` — выборочно) |

## 8. Ограничения и направления развития

- MongoDB — один инстанс без replica set: нет транзакций (outbox в документе сессии, tombstone при удалении)
  и нет отказоустойчивости БД; развитие — replica set или оператор MongoDB в Kubernetes.
- RabbitMQ — один узел; при потере узла durable-очередь недоступна до его восстановления (кворумные очереди
  и кластер из 3 узлов — следующий шаг).
- Нет HTTPS и Ingress-контроллера: в kind вход через NodePort, TLS не настроен.
- JWT без refresh-токенов и отзыва: выход из аккаунта — удаление токена на клиенте, токен живёт 24 ч.
- Секреты — Kubernetes Secret из `.env` (base64); для эксплуатации — Sealed Secrets / Vault.
- HPA только у gateway и только по CPU; подграфы масштабируются вручную (`replicas`).
- Нет централизованных логов, метрик и трассировки (Prometheus/Grafana, OpenTelemetry), только `kubectl logs` и `top`.
- Статистика согласована в конечном счёте (eventual consistency): до ~1 с после завершения тренировки
  сводка может показывать старые значения — клиент опрашивает `newRecords`.
- Покрытие unit-тестами `training/sessions/domain` — 41 %, `plans`/`schedule` domain — 0–50 % (сценарии
  покрыты e2e и интеграционными тестами).
- Офлайн-режим для зала без связи (PWA, очередь мутаций) не реализован.
- `@apollo/gateway` под лицензией Elastic-2.0; при коммерческом использовании — замена на Hive Gateway (MIT).

## 9. Проблемы и решения

- Хост — Windows, а не Linux: bash-скрипты запускаются через Git Bash, Makefile явно использует
  `C:/PROGRA~1/Git/bin/bash.exe` (в PATH `bash` указывает на WSL без дистрибутива).
- `core.autocrlf=true` на хосте → `.gitattributes` с `eol=lf` (первый коммит фазы 0, `71f9fff`).
- TypeScript 7.0 (нативный компилятор) не поддерживается typescript-eslint (`<6.1`), ts-jest (`<7`) и
  @nestjs/cli (`~6.0`) → зафиксирован TypeScript `~6.0.3`.
- MongoDB без replica set → нет транзакций: outbox хранится в документе сессии (одна атомарная запись),
  для удаления — tombstone с отложенным стартом (`sessions.service.ts:170-189`).
- ts-jest с `module: nodenext` выдавал TS151002 → `tsconfig.spec.json` с `isolatedModules: true`.
- `@types/amqplib` — устаревшая заглушка (amqplib 2.x со своими типами) → не используется.
- Нативный type stripping Node 22 не поддерживает parameter properties → явные поля в `scripts/seed-demo.mts`.
- Web: параллельные мутации подходов ловили `CONFLICT` от оптимистичной блокировки сессии → `SerialLink`
  в цепочке Apollo (мутации сессии по очереди, оптимистичный UI сразу).
- Web: codegen генерировал типы без обязательного `__typename` → `nonOptionalTypename: true`.
- Web: клик по ✓ терялся после правки веса (строка пересоздавалась на blur) → ключ по `set.id`.
- Web: карточки планов на `/workout` при 390 px были на 16 px шире контейнера (элемент grid с
  `min-width: auto` и длинным названием без переноса) → `min-w-0` на карточке.
- Vite dev-сервер на Windows слушал только `[::1]` → `server.host: '127.0.0.1'` в `apps/web/vite.config.ts`.
- Слияние параллельных веток фаз 2 и 3: конфликт только в `package-lock.json` → взят lock фазы 2,
  зависимости web доустановлены `npm install` (lock пересобран).
- kind: `kindest/node:v1.37.0` не поднимал control-plane — kubelet 1.35+ отказывается работать на cgroup v1,
  а Docker Desktop (ядро WSL2 5.15) даёт cgroup v1 → `failCgroupV1: false` в `infra/kind/kind-config.yaml`.
- `kind load docker-image` падал (`content digest … not found`): containerd image store Docker Desktop хранит
  только amd64-часть мультиплатформенных `mongo`/`rabbitmq` → `docker save --platform` + `kind load image-archive`.
- kind копирует `HTTP(S)_PROXY=127.0.0.1:10809` хоста в containerd узлов → `ImagePullBackOff` у metrics-server →
  кластер создаётся без loopback-прокси, все образы (вкл. metrics-server) загружаются заранее.
- Gateway перезапускался при первом старте кластера (слушает порт только после композиции supergraph, liveness
  срабатывал раньше) → `startupProbe` до 2 мин у всех Node-сервисов.
- Удалённый ресурс kustomize (манифест metrics-server с GitHub) не скачался → манифест хранится в репо.
- В Git Bash curl передаёт кириллицу в аргументах не в UTF-8 (поиск «жим» давал пустой ответ) → проверки с
  кириллицей — через Node-скрипты.
- Jenkins: 5 параллельных `docker build` упали по `TLS handshake timeout` — директива `# syntax=docker/dockerfile:1`
  на каждую сборку запрашивает фронтенд из Docker Hub → директива убрана (встроенный фронтенд Docker 28 умеет
  `RUN --mount`), `build-images.sh` повторяет сборку до 3 раз.
- Jenkins: smoke сразу после деплоя ловил `502 Bad Gateway` от nginx. Причина — новый gateway при композиции
  обращался к ClusterIP training, попадал на IP уже удалённого пода и ждал TCP-таймаут ОС 133 с, не проходил
  startupProbe и перезапускался. Решение — таймаут 10 с на запросы к подграфам
  (`apps/gateway/src/auth/authenticated-data-source.ts`) и `preStop: sleep 5 s` у всех Deployment. После правки
  rollout всех 6 Deployment — 21 с, 0 рестартов, smoke сразу после него — PASS.
- `kubectl apply` при каждом деплое возвращал gateway к `replicas: 2`, перебивая HPA (было 4) → поле `replicas`
  у Deployment gateway удалено.
- Git Bash переписывает POSIX-пути в аргументах `docker exec/cp` (`/tmp/x` → `C:/Users/.../Temp/x`) →
  `MSYS_NO_PATHCONV=1`.
- Jest 30 не загружает ESM-only NestJS 12 в Node 22 (`require(esm)` в runtime Jest — только с Node 24.9), а ESM-режим
  Jest ломает `__dirname` в коде приложений → интеграционные тесты на встроенном `node:test` против собранного `dist`.
- Интеграционный тест ожидал `CONFLICT` на повторный email, а SPEC §5.1 и сервис дают `BAD_USER_INPUT` → исправлен тест.
- npm на Windows запускает скрипты через cmd.exe: одинарные кавычки вокруг glob попадали в аргумент → двойные кавычки.
- `docs/testing/junit` отсутствовал в чистом checkout, и JUnit-репортёр `node:test` падал → `pretest:integration` создаёт каталог.
- mongoose 9 печатал предупреждение об устаревшей опции `new: true` → `returnDocument: 'after'` во всех репозиториях.
- `resilience.sh`: `logSet` требует упражнение в тренировке → сценарий создаёт план; упавший прогон оставлял stats-service
  с 0 репликами → `trap` на выходе возвращает 1 реплику; счётчики management API RabbitMQ запаздывают → опрос до пустой очереди.
- k6 на kind: p95 810 мс при пороге 300 мс. Диагностика по `cpu.stat` cgroup показала CFS-троттлинг при лимите 500m CPU
  и 8 воркеров nginx в контейнере на 0,5 CPU → лимиты 1 CPU (mongo — 2), автотюнинг воркеров nginx → p95 284 мс (§5).
- Apollo Sandbox был пуст на kind/Compose: интроспекция выключается при `NODE_ENV=production` → флаг
  `GATEWAY_INTROSPECTION`, включён только на Compose-стенде.
- Playwright: посимвольный ввод запроса в Monaco портили автозакрытие скобок и автоотступы → синтетическое событие
  `paste`; первый экземпляр Monaco на странице Sandbox скрытый → локатор `.monaco-editor >> visible=true`.
- Скриншоты выявили ошибки вёрстки: заголовок «Эта неделя» наезжал на карточки (`-mb-2`), подписи осей Y графиков
  обрезались отрицательным отступом, имя в карточке профиля уезжало к правому краю (`justify-between` у `CardHeader`),
  линия графика попадала в кадр недорисованной (анимация Recharts) → исправлено (`d7edfd6`, `85ac69d`), пауза 2 с перед кадром.
- Шрифт Onest с моноширинными цифрами (`tnum`) рисует «1» с широкими полями («1 9 подходов») → глобальный `tnum` убран,
  числа набраны Nunito, моноширинные цифры оставлены только у таймеров.
- Jenkins: первая сборка упала до появления Jenkinsfile в `main` и не записала ревизию → опрос SCM не запускал
  сборки, пока `#2` не была запущена вручную через API (с crumb).
- Jenkins `#4`/`#5`: Docker Desktop падал посреди стадии «Build images» (`containerd: signal: bus error`) — на диске
  хоста оставалось ~1 ГБ, и `docker_data.vhdx` (68,9 ГБ) не мог вырасти → очищены неиспользуемые образы и кэш
  сборки (~47 ГБ внутри vhdx), после перезапуска Docker в kind перезапущены CoreDNS/kube-proxy/kindnet (поды
  ловили `EAI_AGAIN mongo`) → сборка `#6` зелёная.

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

### Фаза 2 — события и статистика (2026-12-08) ✅
- training: outbox в документе сессии (атомарно с `COMPLETED`), tombstone для удаления, relay (2 с + kick,
  аренда 30 с, backoff 1 с…5 мин, publisher confirms), `CatalogClient` (`_entities` + LRU 1000/5 мин).
- stats: consumer RabbitMQ (zod, `processed_events`, DLQ), проекция `workout_facts`, рекорды с CAS,
  пересчёт при `WorkoutDeleted`, все запросы §5.4 (`$dateTrunc`, недели с понедельника в `APP_TZ`).
- `scripts/seed-demo.mts` (`make seed`) — демо-аккаунт только через gateway; `tests/e2e/events.e2e.mjs`.
- Проверено на `main`: unit 38 + 17, e2e 45/45 и 9/9, p95 задержки проекции 96 мс, идемпотентность
  повторной доставки, DLQ, пересчёт рекорда при удалении (цифры — §5).
- Не проверено в этой фазе: «stats лежит → догоняет очередь» (перенесено в resilience-тесты фазы 6).
- Разработка шла параллельно с фазой 3 в отдельном worktree; слито fast-forward.

### Фаза 3 — веб-клиент (2026-12-08) ✅
- `apps/web`: React 19 + Vite 8 + Apollo Client 4 + Tailwind 4 + shadcn/ui (radix-ui) + Recharts + date-fns `ru`,
  типы — graphql-codegen из `docs/schema/supergraph.graphql`. MVC на клиенте: страницы (View) → хуки
  `src/hooks/*` (Controller) → кэш Apollo (Model).
- Все экраны §8: вход/регистрация («Войти как демо»), дашборд, активная тренировка (подходы, ✓, таймер
  отдыха, «Прошлый раз», свайп-удаление), сводка с рекордами, планы, каталог, календарь месяц/неделя,
  история и прошедшая тренировка, прогресс, профиль, 404.
- Проверено на `main` в браузере на демо-аккаунте после seed: полный сценарий с рекордами в сводке,
  графики прогресса на реальных данных, 390 px без горизонтальной прокрутки на 10 маршрутах (§5).
- При проверке найдено и исправлено переполнение карточек планов на `/workout` при 390 px.

### Фаза 4 — контейнеры и Kubernetes (2026-12-08) ✅
- Docker: `infra/docker/service.Dockerfile` (multi-stage, общий для 5 Node-сервисов, non-root, `HEALTHCHECK`),
  `apps/web/Dockerfile` (Vite → nginx, шаблон `apps/web/nginx/default.conf.template`), `.dockerignore`,
  `scripts/build-images.sh`. Compose: полный стек с healthchecks и `depends_on: service_healthy`, наружу —
  только web :3000, gateway :4000 и инфраструктура.
- Kubernetes: `infra/kind/kind-config.yaml` (2 узла, 30080→8080, 31672→15672), kustomize `infra/k8s/base`
  (Namespace, ConfigMap, StatefulSet+PVC для Mongo и RabbitMQ, 6 Deployment+Service, NodePort web/RabbitMQ UI,
  HPA gateway 2..5 при CPU 70 %), `overlays/kind`, metrics-server; скрипты `k8s-up`, `k8s-load-images`,
  `k8s-secret`, `k8s-deploy`; цели Makefile `dev`, `dev-down`, `images`, `k8s-up`, `k8s-deploy`, `k8s-down`.
- Критерии §12 проверены: `make dev` → web на :3000 (демо-вход и дашборд в браузере); `make k8s-up` → все поды
  Ready, приложение на http://localhost:8080, RabbitMQ UI на :15672, `kubectl get hpa` показывает `cpu: 64%/70%`.
  Цифры — §5.
- Compose и kind работают одновременно (RabbitMQ UI Compose перенесён на :15673).

### Фаза 5 — CI/CD в Jenkins (2026-12-08) ✅
- `infra/jenkins/`: образ (Jenkins LTS 2.580.3 + docker CLI, Node 22, kubectl, kind, jq), `plugins.txt`, `casc.yaml`
  (пользователь из `.env`, джоба `ironpath` через job-dsl, `pollSCM H/2`), `docker-compose.yml` (docker.sock,
  сеть `kind`, внутренний kubeconfig). `make jenkins-up` поднимает стенд без ручной настройки.
- `Jenkinsfile`: Checkout → Install → Lint → Unit tests (JUnit) → Build images (тег = короткий sha) → Load into kind →
  Deploy → Smoke → Load test (параметр `RUN_LOAD_TEST`); артефакты — `docs/testing/**`.
- `scripts/smoke.sh` (сценарий §10.3 на curl + jq), `scripts/load-test.sh` + `tests/load/k6-read.js` (k6 2.4.0).
- Перед первым пушем все шаги прогнаны внутри контейнера Jenkins; найдено и исправлено: сборки падали на запросе
  фронтенда Dockerfile из Docker Hub, gateway при rollout зависал на 133 с на IP удалённого пода (→ таймаут 10 с на
  подграфы, `preStop`), деплой сбрасывал HPA (§9).
- Критерии §12 проверены: сборка `#2` зелёная от checkout до smoke за 6 мин 24 с, в кластере образы с тегом
  `eca86a1` этого коммита (§5). Сборка `#1` упала до пуша (в `main` ещё не было Jenkinsfile) и не записала ревизию —
  опрос SCM у pipeline-джобы ожил только после ручного запуска `#2`.

### Фаза 6 — тестирование и материалы отчёта (2026-12-08) ✅
- Тесты: unit auth (`credentials.spec.ts`), интеграционные `tests/integration/*.int-spec.mts` (13), e2e дополнен до 49 проверок,
  `scripts/resilience.sh`, стадия «Integration tests» в Jenkinsfile, цели `test-integration`, `resilience`, `diagrams`, `screenshots`.
- Прогоны: unit 59/59, интеграционные 13/13; e2e 49/49 на Compose и kind и smoke kind — на образах `85ac69d`;
  k6 (p95 225 / 284 мс без ошибок) и resilience (7,9 с / 6,9 с) на kind — на образах `b2f46de` с манифестами `5db14e6`.
  Итоговая таблица — `docs/testing/results.md`.
- k6 на kind поначалу не проходил порог (p95 810 мс) → ресурсы подов пересчитаны по замерам троттлинга (`5db14e6`).
- Документы: ADR 0001–0006, 12 диаграмм PlantUML + PNG и 2 DFD (draw.io), 16 скриншотов (Playwright в Docker),
  `docs/testing/k8s-state.txt`, README, финальные разделы этого файла (§2, §5–§9).
- Найдено по скриншотам и исправлено: 4 дефекта вёрстки веб-клиента (§9).
- Стадия «Integration tests» проверена запуском `npm run test:integration` внутри контейнера Jenkins (13/13, 19,5 с),
  затем в конвейере: сборка `#6` на коммите `074a8e1` — SUCCESS за 4 мин 37 с, JUnit 72/72, деплой и smoke PASS (§5).

### Доработка дизайна веб-клиента (2026-12-08) ✅
- Только `apps/web` (вид, не поведение): GraphQL-операции, хуки и сервисы не менялись.
- Светлая тема по умолчанию вместо тёмной с неоновым акцентом; основной цвет — оранжевый `oklch(0.64 0.2 38)`,
  фон `oklch(0.972 0.006 260)`, плитки метрик на пастельных подложках (синяя, фиолетовая, зелёная, оранжевая).
- Шрифты: Onest (текст) + Nunito (заголовки и числа), OFL, самохостинг через `@fontsource-variable`. Сравнивались
  на одних экранах Nunito, Rubik и Unbounded: Rubik в жирных начертаниях слишком плотный, Unbounded слишком широкий
  для длинных русских названий упражнений.
- Шкала текста на шаг крупнее Tailwind по умолчанию (`xs` 13 px, `sm` 15 px, `base` 17 px), иконки 20–24 px,
  кнопки-«пилюли» высотой 48 px (крупные — 56 px), поля ввода 48 px, карточки со скруглением 24 px.
- На десктопе плашка активной тренировки перенесена в боковое меню: раньше она перекрывала кнопку «Сохранить»
  в редакторе плана.
- Проверка: `tsc`, ESLint, Prettier — чисто; `make dev` → `make seed` → `make screenshots` (полный сценарий тренировки
  через новый UI, 16 скриншотов пересняты, `docs/screenshots/`).

### Перекомпоновка экранов веб-клиента (2026-12-08) ✅
- Только `apps/web`: GraphQL-операции и сервисы не менялись, новые цифры считаются на клиенте из уже
  запрашиваемых данных (`activityCalendar`, `mySchedule`, `myRecords`).
- Главная — сетка 12 колонок вместо карточек друг под другом: баннер со следующей тренировкой (8 колонок) и серия
  недель с полосой за 8 недель (4), «Эта неделя» + тепловая карта активности (8), рекорды и «Дальше по плану» (4).
  В тепловой карте подписаны все 7 дней недели (`text-sm`), 20 недель на десктопе и 10 на телефоне, снизу итоги.
- «Тренировка»: баннер «Начать новую тренировку» во всю ширину и карточки планов в 3 колонки со списком упражнений.
- Календарь: дни недели 15–17 px, даты 17–18 px, ячейки 112 px; справа счётчики статусов за месяц и 5 ближайших
  записей; на телефоне панель месяца переносится на две строки.
- Упражнения: вместо 57 одинаковых карточек — группы по мышцам (заголовок + счётчик + список) в 2 колонки «кирпичом»,
  фильтры в левой панели. Прогресс: рекорды сгруппированы по упражнению (16 плиток вместо таблицы на 48 строк).
- Рабочая область расширена с 72 до 96 rem; профиль в две колонки.
- Проверка: Playwright-превью 1440×900, 1920×1080 и 390×844 для 8 экранов; скрипт по `getBoundingClientRect`
  подтвердил отсутствие горизонтального переполнения на телефоне (исправлено 4 сетки без `grid-cols-1`);
  `tsc`, ESLint, Prettier, `vite build` — чисто; `make dev` → `make seed` → `make screenshots` (16 скриншотов).
