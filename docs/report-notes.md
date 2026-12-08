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
| Web: стили | Tailwind CSS / radix-ui (shadcn/ui-компоненты) | 4.3.5 / 1.8.4 | тёмная тема, мобильная вёрстка |
| Web: графики и даты | Recharts / date-fns (`ru`) | 3.11.3 / 4.4.0 | прогресс, объём по неделям, календарь |
| Web: линтинг | eslint-plugin-react-hooks / react-refresh | 7.1.1 / 0.5.8 | правила хуков и React Compiler |
| Базовые образы | node:22-alpine / nginx:stable-alpine | Node 22.23.5 / nginx 1.30.8 | рантайм сервисов / web |
| Кластер | kindest/node (Kubernetes) / containerd | v1.37.0 / 2.3.4 | 2 узла: control-plane + worker |
| Метрики | metrics-server | v0.9.1 | `kubectl top`, HPA gateway |
| CI/CD | Jenkins LTS (`jenkins/jenkins:lts-jdk21`) / JDK | 2.580.3 / 21.0.13 | пайплайн `Jenkinsfile`, контроллер в Docker (:8081) |
| Плагины Jenkins | configuration-as-code / job-dsl / workflow-aggregator / git / junit / pipeline-stage-view | 2154.v69dc… / 3759.v91c1… / 608.v6737… / 5.11.0 / 1458.1460… / 2.41 | JCasC, джоба из кода, Pipeline, отчёт тестов |
| Нагрузочные тесты | k6 (`grafana/k6:2.4.0`) | 2.4.0 | `tests/load/k6-read.js`, этап «Load test» |

Лицензии (проверено по `node_modules/*/package.json`): `@apollo/gateway` — **Elastic-2.0**
(не OSI-лицензия: запрещает предоставлять gateway как управляемый сервис третьим лицам; для учебного
проекта и self-hosted использования ограничений нет; MIT-альтернатива — Hive Gateway, упомянуть в
ADR 0002). Остальные ключевые пакеты — MIT, bcryptjs — BSD-3-Clause.

## 2. Структура репозитория и LOC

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
| AuthenticatedDataSource | `apps/gateway/src/auth/authenticated-data-source.ts:9-21` | удаляет входящие `x-user-*`, ставит свои из JWT |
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

## 6. Рисунки (диаграммы и скриншоты)

Скриншоты dev-сборки (`docs/screenshots/dev/`, финальные — в фазе 6):

| Файл | Что на нём |
|---|---|
| `13-dashboard-demo-desktop.jpg` | дашборд демо-аккаунта: неделя, серия, ближайшая тренировка, рекорды, тепловая карта |
| `14-progress-demo-desktop.jpg` | «Прогресс»: объём по неделям, группы мышц, динамика 1ПМ |
| `12-summary-new-records.jpg` | сводка после завершения с новыми рекордами (ФТ-14, Federation) |
| `16-workout-demo-mobile-390.jpg`, `02-workout-mobile-390.jpg` | активная тренировка на 390 px, «Прошлый раз» |
| `04-rest-timer-mobile-390.jpg`, `03-rest-timer-finished-desktop.jpg` | таймер отдыха |
| `15-workout-launcher-mobile-390.jpg` | выбор плана для старта (390 px) |
| `07-history-mobile.jpg`, `08-calendar-day-sheet-mobile.jpg` | история, календарь (назначение плана) |
| `10-conflict-active-workout.jpg` | попытка начать вторую тренировку → «Продолжить» |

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

## 8. Ограничения и направления развития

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
