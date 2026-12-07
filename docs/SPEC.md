# IronPath — спецификация проекта

> Онлайн-сервис для планирования и отслеживания силовых тренировок (по мотивам Hevy / Strong).
> Документ — единый источник правды для реализации. Разделы 1–3 — «что», 4–10 — «как», 11 — что
> нужно для отчёта, 12 — план по фазам с критериями готовности.

---

## 0. Ограничения из задания (обязательны)

| Требование задания | Чем закрываем |
|---|---|
| Микросервисная архитектура | 4 доменных сервиса + gateway, у каждого своя БД (database-per-service) |
| API Gateway | Apollo Gateway (GraphQL Federation v2) на NestJS |
| MVC | NestJS: Resolver/Controller (C) → Service + Repository + Mongoose Model (M); React — View |
| JavaScript/TypeScript | весь код на TS (NestJS 11, React 19) |
| GraphQL Schema Language | contract-first: SDL-файлы каждого подграфа, композиция в supergraph |
| MongoDB | один инстанс Mongo, отдельная БД на сервис |
| UML, DFD, ER | PlantUML (C4 + UML), DFD в draw.io, ER (IE-нотация) — §11 |
| IntelliJ IDEA, draw.io, git | IDE разработчика; `.drawio` файлы DFD; git + GitHub |
| Jenkins | Jenkins в Docker (JCasC), Jenkinsfile: lint → test → build → deploy в kind → smoke |
| Docker, Kubernetes | Dockerfile на сервис, docker-compose для dev, kind-кластер + kustomize-манифесты |
| «развернуть MVP в инфраструктуре» | реальный деплой в kind через Jenkins-пайплайн |

---

## 1. Предметная область и роли

Пользователь (атлет) планирует силовые тренировки, выполняет их, логируя подходы, и отслеживает
прогресс. MVP — одна роль `USER` (плюс системный seed-каталог упражнений). Роль тренера — вне MVP
(указать как направление развития).

Основные сценарии:
1. Регистрация → профиль (рост, вес, цель).
2. Каталог упражнений → создание своих упражнений.
3. Создание плана (шаблона) тренировки: упорядоченный список упражнений с целевыми подходами/повторами/весом/отдыхом.
4. Назначение плана на даты (календарь).
5. Активная тренировка: старт по плану/по расписанию/пустая → логирование подходов с подсказкой
   «в прошлый раз» → таймер отдыха → завершение → сводка с новыми рекордами.
6. История тренировок, добавление тренировки задним числом.
7. Прогресс: личные рекорды, график по упражнению, недельная сводка, серия недель,
   распределение нагрузки по группам мышц, календарь активности.

---

## 2. Функциональные требования (ID используются в коде тестов и в отчёте)

| ID | Требование | Сервис |
|---|---|---|
| ФТ-01 | Регистрация и вход по email/паролю, выдача JWT | auth |
| ФТ-02 | Просмотр и редактирование профиля (имя, рост, вес, цель) | auth |
| ФТ-03 | Каталог упражнений: поиск по названию, фильтр по группе мышц и оборудованию | catalog |
| ФТ-04 | Создание и удаление собственных упражнений (видны только автору) | catalog |
| ФТ-05 | CRUD планов тренировок + дублирование плана; упражнения упорядочены, у каждого целевые подходы/повторы/вес/отдых | training |
| ФТ-06 | Назначение плана на дату, просмотр расписания за период, отмена | training |
| ФТ-07 | Старт тренировки (по плану / по записи расписания / пустой), добавление упражнений, логирование, редактирование и удаление подходов | training |
| ФТ-08 | Подсказка «в прошлый раз» для каждого упражнения в активной тренировке; таймер отдыха | training + web |
| ФТ-09 | Завершение тренировки; отмена (discard); добавление прошедшей тренировки задним числом | training |
| ФТ-10 | История тренировок с пагинацией и детальным просмотром; удаление тренировки | training |
| ФТ-11 | Автоматическое определение личных рекордов (макс. вес, расчётный 1ПМ, объём за тренировку, макс. повторы) | stats |
| ФТ-12 | График прогресса по упражнению (макс. вес, расчётный 1ПМ, объём по датам) | stats |
| ФТ-13 | Сводка: всего тренировок/объём, текущая неделя, серия недель подряд, недельная динамика, распределение по группам мышц, календарь активности | stats |
| ФТ-14 | Сводка после завершения тренировки показывает новые рекорды этой тренировки (поле через Federation) | stats + web |

## 3. Нефункциональные требования (измеримые, все проверяются в §10)

| ID | Категория | Требование | Как проверяем |
|---|---|---|---|
| НФТ-01 | Производительность | p95 времени ответа read-запросов через gateway ≤ 300 мс при 50 VU в течение 60 с, ошибок < 1 % | k6, сценарий §10.4 |
| НФТ-02 | Согласованность | Статистика и рекорды обновляются ≤ 3 с (p95) после завершения тренировки (eventual consistency) | smoke-скрипт замеряет |
| НФТ-03 | Безопасность | Пароли — bcrypt (cost 10); JWT HS256, TTL 24 ч; все операции кроме register/login/каталога требуют токен; пользователь не видит чужие данные; глубина запроса ≤ 8 | e2e-тесты |
| НФТ-04 | Надёжность | При недоступности stats-service завершение тренировок работает; после восстановления статистика догоняет без потерь (durable очередь) | resilience-скрипт §10.5 |
| НФТ-05 | Целостность | Повторная доставка события не удваивает статистику (идемпотентный потребитель); у пользователя ≤ 1 активной тренировки (уникальный частичный индекс) | unit/e2e |
| НФТ-06 | Масштабируемость | Сервисы stateless, горизонтально масштабируются; gateway и training — по 2 реплики; HPA для gateway (CPU 70 %) | манифесты, `kubectl get hpa` |
| НФТ-07 | Отказоустойчивость | Удалённый pod восстанавливается и становится Ready ≤ 30 с (liveness/readiness probes) | resilience-скрипт |
| НФТ-08 | Развёртываемость | Полный деплой из Jenkins ≤ 10 мин; локальный запуск одной командой `make dev` | время сборки Jenkins |
| НФТ-09 | Удобство | Адаптивный UI от 375 px (тренировка ведётся с телефона в зале) | скриншот mobile |
| НФТ-10 | Сопровождаемость | Покрытие unit-тестами доменной логики stats (расчёты 1ПМ, рекордов, серий) ≥ 70 %; ESLint без ошибок | jest --coverage |

---

## 4. Архитектура

### 4.1 Обзор

```
Browser (React SPA)
   │  HTTP /graphql  (JWT в Authorization)
   ▼
web (nginx: статика SPA + reverse proxy /graphql)
   ▼
gateway (NestJS + Apollo Gateway, Federation v2)   ← проверяет JWT, depth limit,
   │  GraphQL (_entities, query plan)                  пробрасывает x-user-id
   ├── auth-service      (subgraph)  → Mongo db ironpath_auth
   ├── catalog-service   (subgraph)  → Mongo db ironpath_catalog
   ├── training-service  (subgraph)  → Mongo db ironpath_training
   │        │  outbox-relay → RabbitMQ (exchange ironpath.events, durable)
   │        │  sync HTTP → catalog-service (обогащение события данными упражнения, с кэшем)
   └── stats-service     (subgraph + AMQP consumer) → Mongo db ironpath_stats
```

Ключевые архитектурные решения (оформить ADR в `docs/adr/`, §11):
1. **Микросервисы по доменам** (bounded contexts): Identity, Catalog, Training, Analytics.
2. **API Gateway = GraphQL Federation v2**: клиент видит единую схему; каждый сервис владеет своей частью SDL.
3. **Database per service**: один физический Mongo, логически разные БД; сервисы не читают чужие БД.
4. **Синхронное взаимодействие** — только через Federation (gateway → subgraph) и один внутренний
   вызов training → catalog (обогащение события). **Асинхронное** — доменные события через RabbitMQ.
5. **CQRS-lite**: training — write-модель тренировок; stats — read-модель (проекция), построенная из событий.
6. **Outbox (упрощённый)**: факт «событие не опубликовано» хранится в самом документе сессии
   (`outbox.published=false`), фоновой relay публикует с publisher confirms и помечает. Транзакции
   Mongo не нужны (одна запись в один документ атомарна).
7. **Идемпотентный потребитель**: stats делает upsert факта по `sessionId` и хранит `processedEventIds`.
8. **Аутентификация на краю**: JWT проверяет только gateway; в подграфы идут заголовки
   `x-user-id`, `x-user-email`. Gateway **удаляет** такие заголовки из входящего запроса клиента,
   прежде чем выставить свои. Подграфы недоступны снаружи кластера (ClusterIP).

### 4.2 Сервисы и порты

| Сервис | Порт | Ответственность | Хранилище |
|---|---|---|---|
| gateway | 4000 | композиция схемы, JWT, depth limit, health | — |
| auth-service | 4001 | пользователи, пароли, профиль, выдача JWT | ironpath_auth |
| catalog-service | 4002 | упражнения (seed ~50 шт. + пользовательские) | ironpath_catalog |
| training-service | 4003 | планы, расписание, сессии, подходы, outbox | ironpath_training |
| stats-service | 4004 | проекции, рекорды, агрегаты; AMQP consumer | ironpath_stats |
| web | 80 в контейнере (compose: 3000, kind: 8080) | SPA + proxy `/graphql` → gateway | — |
| mongo | 27017 | MongoDB 7 | volume/PVC |
| rabbitmq | 5672 / 15672 | брокер + management UI | volume/PVC |
| jenkins | 8081 | CI/CD | volume |

Хост-имена сервисов одинаковые в compose и в K8s (`gateway`, `auth-service`, `mongo`, `rabbitmq`…),
чтобы конфиги не различались. Все URL — через env (`.env.example`).

### 4.3 Внутренняя структура сервиса (MVC + слои) — одинакова у всех

```
apps/<svc>/src/
  main.ts                 # bootstrap, /health, graceful shutdown
  app.module.ts
  graphql/*.graphql       # SDL подграфа (контракт)
  <feature>/
    <feature>.resolver.ts # Controller (GraphQL) — только маппинг запрос↔сервис, guard'ы
    <feature>.service.ts  # бизнес-логика (Model: domain)
    <feature>.repository.ts  # доступ к данным (Repository pattern поверх Mongoose)
    schemas/*.schema.ts   # Mongoose схемы (Model: persistence)
    dto/ / validation     # валидация входа (zod или class-validator — выбрать одно на весь проект)
    domain/*.ts           # чистые функции (расчёты) — покрываются unit-тестами
  common/                 # auth-контекст из заголовков, guard, ошибки, health
```
Общий код — `packages/shared` (типы событий, enum'ы MuscleGroup/Equipment, guard/декоратор
`@CurrentUserId()`, хелперы ошибок, логгер). Сервисы импортируют его как workspace-пакет.

### 4.4 Структура репозитория

```
ironpath/
  apps/{gateway,auth-service,catalog-service,training-service,stats-service,web}/
  packages/shared/
  infra/
    docker-compose.yml            # всё целиком для dev
    k8s/base/                     # namespace, mongo, rabbitmq, сервисы, configmap, secret, hpa
    k8s/overlays/kind/            # kustomization с тегами образов
    kind/kind-config.yaml
    jenkins/{Dockerfile,plugins.txt,casc.yaml,docker-compose.yml}
  Jenkinsfile
  Makefile
  scripts/                        # env-check, seed-demo, smoke, resilience, dump-schema, screenshots
  tests/load/k6-read.js
  docs/
    SPEC.md  report-notes.md  decisions-log.md  adr/
    schema/{auth,catalog,training,stats,supergraph}.graphql
    diagrams/{*.puml,*.drawio,png/}
    screenshots/
    testing/
  README.md  .env.example  .gitignore  .editorconfig
```

---

## 5. GraphQL-контракты (SDL, Federation v2)

Каждый SDL начинается с:
```graphql
extend schema @link(url: "https://specs.apollo.dev/federation/v2.3", import: ["@key", "@shareable"])
scalar DateTime   # graphql-scalars
scalar Date
```
Enum'ы `MuscleGroup`, `Equipment` должны быть **идентичны** во всех подграфах, где встречаются
(иначе композиция упадёт). Источник значений — `packages/shared`.

```graphql
enum MuscleGroup { CHEST BACK SHOULDERS BICEPS TRICEPS FOREARMS QUADS HAMSTRINGS GLUTES CALVES CORE FULL_BODY CARDIO }
enum Equipment  { BARBELL DUMBBELL MACHINE CABLE BODYWEIGHT KETTLEBELL BAND OTHER }
```

### 5.1 auth-service
```graphql
enum FitnessGoal { STRENGTH HYPERTROPHY ENDURANCE WEIGHT_LOSS GENERAL }

type User @key(fields: "id") {
  id: ID!
  email: String!
  displayName: String!
  heightCm: Int
  weightKg: Float
  goal: FitnessGoal
  createdAt: DateTime!
}
type AuthPayload { accessToken: String!  user: User! }

input RegisterInput { email: String!  password: String!  displayName: String! }
input LoginInput { email: String!  password: String! }
input UpdateProfileInput { displayName: String  heightCm: Int  weightKg: Float  goal: FitnessGoal }

type Query { me: User }
type Mutation {
  register(input: RegisterInput!): AuthPayload!
  login(input: LoginInput!): AuthPayload!
  updateProfile(input: UpdateProfileInput!): User!
}
```
Пароль ≥ 8 символов, email уникален (unique index, lowercase). Ошибки: `BAD_USER_INPUT`, `UNAUTHENTICATED`.

### 5.2 catalog-service
```graphql
enum ExerciseType { WEIGHT_REPS BODYWEIGHT_REPS }   # кардио/время — вне MVP

type Exercise @key(fields: "id") {
  id: ID!
  name: String!
  muscleGroup: MuscleGroup!
  secondaryMuscles: [MuscleGroup!]!
  equipment: Equipment!
  type: ExerciseType!
  instructions: String
  isCustom: Boolean!
}
input ExerciseFilter { search: String  muscleGroup: MuscleGroup  equipment: Equipment }
input CreateExerciseInput {
  name: String!  muscleGroup: MuscleGroup!  secondaryMuscles: [MuscleGroup!]
  equipment: Equipment!  type: ExerciseType!  instructions: String
}
type Query {
  exercises(filter: ExerciseFilter): [Exercise!]!   # системные + свои (если есть x-user-id)
  exercise(id: ID!): Exercise
}
type Mutation {
  createCustomExercise(input: CreateExerciseInput!): Exercise!
  deleteCustomExercise(id: ID!): Boolean!
}
```
`@ResolveReference` — через **DataLoader** (батч `_entities` → один `$in`-запрос), иначе N+1 при
развёртке планов/сессий. Seed ~50 упражнений с русскими названиями при старте (idempotent upsert по
`slug`). Текстовый поиск — регистронезависимый regex по `name` (индекс по `name`, `muscleGroup`).

### 5.3 training-service
```graphql
type Exercise @key(fields: "id", resolvable: false) { id: ID! }

type PlanExercise {
  exercise: Exercise!
  order: Int!
  targetSets: Int!
  targetReps: Int!
  targetWeightKg: Float
  restSeconds: Int!
  notes: String
}
type WorkoutPlan @key(fields: "id") {
  id: ID!  name: String!  description: String  color: String
  exercises: [PlanExercise!]!
  createdAt: DateTime!  updatedAt: DateTime!
}
enum ScheduleStatus { PLANNED DONE MISSED }   # MISSED вычисляется на чтении
type ScheduledWorkout { id: ID!  date: Date!  plan: WorkoutPlan!  status: ScheduleStatus!  sessionId: ID }

enum SessionStatus { IN_PROGRESS COMPLETED }
type WorkoutSet { id: ID!  reps: Int!  weightKg: Float!  completed: Boolean!  rpe: Float }
type SessionExercise { exercise: Exercise!  order: Int!  restSeconds: Int!  sets: [WorkoutSet!]! }
type WorkoutSession @key(fields: "id") {
  id: ID!
  name: String!
  plan: WorkoutPlan
  status: SessionStatus!
  startedAt: DateTime!
  finishedAt: DateTime
  durationSec: Int
  notes: String
  exercises: [SessionExercise!]!
  totalVolumeKg: Float!
  totalSets: Int!
}
type LastPerformance { sessionId: ID!  performedAt: DateTime!  sets: [WorkoutSet!]! }
type SessionPage { items: [WorkoutSession!]!  total: Int! }

input PlanExerciseInput { exerciseId: ID!  targetSets: Int!  targetReps: Int!  targetWeightKg: Float  restSeconds: Int  notes: String }
input PlanInput { name: String!  description: String  color: String  exercises: [PlanExerciseInput!]! }
input StartSessionInput { planId: ID  scheduledWorkoutId: ID  name: String }
input SetInput { reps: Int!  weightKg: Float!  completed: Boolean  rpe: Float }
input PastWorkoutInput {
  name: String!  planId: ID  startedAt: DateTime!  durationMin: Int!  notes: String
  exercises: [PastExerciseInput!]!
}
input PastExerciseInput { exerciseId: ID!  sets: [SetInput!]! }

type Query {
  myPlans: [WorkoutPlan!]!
  plan(id: ID!): WorkoutPlan
  mySchedule(from: Date!, to: Date!): [ScheduledWorkout!]!
  activeSession: WorkoutSession
  mySessions(limit: Int = 20, offset: Int = 0): SessionPage!
  session(id: ID!): WorkoutSession
  lastPerformance(exerciseId: ID!): LastPerformance
}
type Mutation {
  createPlan(input: PlanInput!): WorkoutPlan!
  updatePlan(id: ID!, input: PlanInput!): WorkoutPlan!
  deletePlan(id: ID!): Boolean!
  duplicatePlan(id: ID!): WorkoutPlan!
  schedulePlan(planId: ID!, date: Date!): ScheduledWorkout!
  unschedule(id: ID!): Boolean!

  startSession(input: StartSessionInput!): WorkoutSession!     # при плане — копирует упражнения и targetSets пустых подходов
  addSessionExercise(sessionId: ID!, exerciseId: ID!): WorkoutSession!
  removeSessionExercise(sessionId: ID!, exerciseId: ID!): WorkoutSession!
  logSet(sessionId: ID!, exerciseId: ID!, input: SetInput!): WorkoutSession!
  updateSet(sessionId: ID!, setId: ID!, input: SetInput!): WorkoutSession!
  deleteSet(sessionId: ID!, setId: ID!): WorkoutSession!
  completeSession(id: ID!, notes: String): WorkoutSession!     # → outbox → WorkoutCompleted
  discardSession(id: ID!): Boolean!
  logPastWorkout(input: PastWorkoutInput!): WorkoutSession!    # сразу COMPLETED → outbox
  deleteSession(id: ID!): Boolean!                             # → WorkoutDeleted
}
```
Правила:
- Всё фильтруется по `userId` из контекста; чужой id → `NOT_FOUND` (не раскрываем существование).
- Уникальный частичный индекс `{userId:1}` с `partialFilterExpression: {status:'IN_PROGRESS'}` (НФТ-05).
- В объём и рекорды идут только `completed: true` подходы. `totalVolumeKg = Σ reps × weightKg`.
- `startedAt` в `logPastWorkout` не в будущем; `durationMin` 1..600.
- Индексы: sessions `{userId:1, startedAt:-1}`, `{'outbox.published':1}`; schedule `{userId:1, date:1}`.

### 5.4 stats-service
```graphql
type Exercise @key(fields: "id", resolvable: false) { id: ID! }

enum RecordType { MAX_WEIGHT EST_1RM SESSION_VOLUME MAX_REPS }
type PersonalRecord { exercise: Exercise!  type: RecordType!  value: Float!  reps: Int  achievedAt: DateTime!  sessionId: ID! }
type ExerciseProgressPoint { date: Date!  maxWeightKg: Float!  estimated1RmKg: Float!  volumeKg: Float! }
type WeeklySummary { weekStart: Date!  workouts: Int!  totalVolumeKg: Float!  totalSets: Int!  durationMin: Int! }
type MuscleVolume { muscleGroup: MuscleGroup!  volumeKg: Float!  sets: Int! }
type ActivityDay { date: Date!  workouts: Int!  volumeKg: Float! }
type StatsOverview {
  totalWorkouts: Int!  totalVolumeKg: Float!
  currentStreakWeeks: Int!  longestStreakWeeks: Int!
  thisWeek: WeeklySummary!
}

# Federation: stats добавляет поле к сущности, которой владеет training
type WorkoutSession @key(fields: "id") {
  id: ID!
  newRecords: [PersonalRecord!]!
}

type Query {
  statsOverview: StatsOverview!
  personalRecords: [PersonalRecord!]!
  exerciseProgress(exerciseId: ID!, days: Int = 120): [ExerciseProgressPoint!]!
  weeklySummaries(weeks: Int = 8): [WeeklySummary!]!
  muscleDistribution(days: Int = 30): [MuscleVolume!]!
  activityCalendar(days: Int = 182): [ActivityDay!]!
}
```
Доменная логика (чистые функции в `domain/`, unit-тесты ≥ 70 %):
- `estimate1RM(weight, reps)` — формула Эпли: `reps === 1 ? weight : weight * (1 + reps / 30)`;
  для reps > 12 — не считаем (возврат `null`). Округление до 0.5 кг.
- Детекция рекордов по каждому упражнению факта: `MAX_WEIGHT` (макс. вес подхода), `EST_1RM`,
  `SESSION_VOLUME`, `MAX_REPS` (для BODYWEIGHT_REPS). Новый рекорд — строго больше текущего.
- Серия недель: недели (понедельник, TZ `Europe/Moscow`) подряд с ≥ 1 тренировкой; текущая серия не
  обрывается, если на текущей неделе ещё не тренировался, но была прошлая.
- Агрегаты — Mongo aggregation по коллекции фактов (`$dateTrunc` unit `week`, `startOfWeek: monday`,
  `timezone` из env `APP_TZ=Europe/Moscow`).

Хранилище stats:
- `workout_facts` — один документ на сессию: `{sessionId (unique), userId, performedAt, durationSec,
  exercises:[{exerciseId, exerciseName, muscleGroup, type, sets:[{reps, weightKg}]}], totalVolumeKg, totalSets}`.
- `personal_records` — текущие рекорды, unique `{userId, exerciseId, type}`.
- `record_events` — история достижений `{userId, exerciseId, type, value, reps, sessionId, achievedAt}`
  (по ней резолвится `WorkoutSession.newRecords`).
- `processed_events` — unique `eventId` (TTL 30 дней).
- При `WorkoutDeleted`: удалить факт и `record_events` этой сессии, пересчитать `personal_records`
  затронутых упражнений по оставшимся фактам.

---

## 6. События (асинхронный контракт)

Брокер: RabbitMQ 3.13 (management). Exchange `ironpath.events` (topic, durable). Очередь
`stats.workout-events` (durable, `x-dead-letter-exchange: ironpath.dlx` → очередь `stats.dlq`),
binding `training.workout.*`. Сообщения persistent, publisher confirms, consumer — manual ack,
prefetch 10. Реализация: `amqplib` + `amqp-connection-manager` напрямую (транспорт NestJS RMQ
не умеет exchange/DLX так прозрачно — допустимо и через него, если получится чище; записать в decisions-log).

```ts
// packages/shared/src/events.ts
interface EventEnvelope<T> { eventId: string; type: string; version: 1; occurredAt: string; payload: T }

// routing key: training.workout.completed
interface WorkoutCompletedV1 {
  sessionId: string; userId: string; name: string;
  startedAt: string; finishedAt: string; durationSec: number;
  exercises: { exerciseId: string; exerciseName: string; muscleGroup: MuscleGroup;
               type: ExerciseType; sets: { reps: number; weightKg: number }[] }[]; // только completed
}
// routing key: training.workout.deleted
interface WorkoutDeletedV1 { sessionId: string; userId: string }
```

Outbox-relay в training: при `completeSession` / `logPastWorkout` / `deleteSession` в документ
пишется `outbox: { eventId, type, published: false, attempts: 0 }` (для удаления — tombstone-документ
в коллекции `outbox_tombstones`). Relay (`setInterval` 2 с + немедленный «пинок» после записи)
берёт неопубликованные, обогащает данными упражнений через `CatalogClient` (HTTP GraphQL к
catalog-service, LRU-кэш 5 мин), публикует с confirm, ставит `published: true`. Ошибка → `attempts++`,
экспоненциальный backoff, после 10 попыток — лог ERROR (в DLQ не нужно — это отправитель).

Потребитель в stats: валидация (zod) → если `eventId` уже в `processed_events` — ack и выход →
применить (upsert факта по `sessionId`, рекорды) → записать `eventId` → ack. Невалидное сообщение →
nack без requeue (уйдёт в DLQ). Ошибка БД → nack с requeue.

---

## 7. Gateway

- NestJS + `@nestjs/graphql` + `@nestjs/apollo` (`ApolloGatewayDriver`), `@apollo/gateway`
  с `IntrospectAndCompose` (список подграфов из env). Версии подбери совместимые: сначала
  `npm view @nestjs/apollo peerDependencies`, не воюй с peer deps через `--force`.
- Старт: подграфы могут ещё не подняться → обёртка с ретраями (backoff до ~60 с), в compose —
  `depends_on: condition: service_healthy`, в K8s — readiness probe gateway становится Ready только
  после успешной композиции.
- Контекст: из `Authorization: Bearer` проверить JWT (`JWT_SECRET`); `AuthenticatedDataSource`
  (`RemoteGraphQLDataSource.willSendRequest`) **удаляет** входящие `x-user-*` и выставляет
  `x-user-id`/`x-user-email` из валидного токена. Невалидный токен → `UNAUTHENTICATED`
  (отсутствующий — просто анонимный контекст; подграфы сами решают, что публично).
- Validation rule: глубина запроса ≤ 8 (`graphql-depth-limit`).
- Landing page: Apollo Sandbox (`ApolloServerPluginLandingPageLocalDefault`) — нужен скриншот.
- `GET /health` (готовность = схема скомпонована), `GET /health/live`.
- `scripts/dump-schema.ts`: интроспекция gateway → `docs/schema/supergraph.graphql`;
  SDL каждого подграфа копируется в `docs/schema/<svc>.graphql` (npm-скрипт `schema:dump`).
- Лицензию `@apollo/gateway` проверь в его package.json и запиши в report-notes (в ADR упомянуть
  альтернативу — Hive Gateway, MIT).

---

## 8. Web (React SPA)

Стек: React 19 + Vite + TypeScript, Apollo Client (если v4 — хуки из `@apollo/client/react`),
React Router, Tailwind CSS (v4 через `@tailwindcss/vite`) + shadcn/ui, lucide-react, Recharts,
graphql-codegen (client preset) по `docs/schema/supergraph.graphql`. Dev: Vite proxy `/graphql` →
`http://localhost:4000`. Прод: nginx (`/etc/nginx/templates/default.conf.template`, upstream через
env `GATEWAY_URL`), SPA fallback на `index.html`.

Архитектура клиента (для раздела про паттерны): страницы (View) → хуки-контроллеры
`useActiveWorkout`, `usePlanEditor`… (ViewModel/Controller: состояние формы, мутации, оптимистичные
обновления) → Apollo cache (Model). Компоненты — презентационные, без запросов внутри.

Дизайн: тёмная тема по умолчанию, акцент — насыщенный лаймовый/оранжевый, крупные тач-таргеты,
mobile-first. Десктоп — боковая навигация, мобильный — нижний таб-бар. Весь UI на русском.
Даты — `date-fns` с локалью `ru`. Пустые состояния и скелетоны загрузки на всех экранах.
JWT в `localStorage` (ограничение MVP — отметить в limitations).

Экраны:
1. `/login`, `/register` — с кнопкой «Войти как демо».
2. `/` Дашборд — приветствие, карточки «эта неделя» (тренировки/объём/время), «серия недель 🔥»,
   ближайшая запланированная тренировка с кнопкой «Начать», последние рекорды, календарь
   активности (тепловая карта в стиле GitHub за полгода), CTA «Начать тренировку».
3. `/exercises` — поиск, фильтры-чипы по группам мышц и оборудованию, сетка карточек; карточка →
   боковая панель: описание, рекорды по упражнению, мини-график прогресса; «Создать своё упражнение».
4. `/plans` — список планов (цветные карточки), `/plans/new`, `/plans/:id` — редактор: добавление
   упражнений через picker с поиском, порядок ↑↓, целевые подходы/повторы/вес/отдых, дублирование, удаление.
5. `/calendar` — месяц/неделя, запланированные (PLANNED/DONE/MISSED разными цветами), клик по дню →
   назначить план; старт тренировки из записи.
6. `/workout` — **главный экран**: таймер длительности, список упражнений, у каждого таблица
   подходов: № | «в прошлый раз» (серым, из `lastPerformance`) | вес | повторы | ✓. Отметка ✓ →
   плавающий таймер отдыха (restSeconds, ±15 с, пропустить, вибрация/звук по окончании). Добавить
   упражнение / подход, удалить подход свайпом или кнопкой. «Завершить» → модалка-сводка:
   длительность, объём, подходы, **новые рекорды** (`session { newRecords }`, poll 3 × 1 с, т.к.
   eventual consistency — показать «считаем рекорды…»). «Отменить тренировку».
   Прогресс сохраняется на сервере после каждого подхода (перезагрузка страницы не теряет данные).
7. `/history` — лента тренировок (дата, план, длительность, объём, бейдж «🏆 N рекордов»),
   `/history/:id` — детали; «Добавить прошедшую тренировку».
8. `/progress` — недельный объём (bar), распределение по группам мышц (radar или горизонтальный bar),
   выбор упражнения → линия расч. 1ПМ и макс. веса, таблица личных рекордов.
9. `/profile` — данные профиля, выход.

---

## 9. Инфраструктура

### 9.1 Docker
- Multi-stage Dockerfile на каждый app (контекст сборки — корень репо, `npm ci` с
  `--workspace=apps/<svc> --include-workspace-root`), рантайм `node:22-alpine`, non-root user,
  `HEALTHCHECK`. Для schema-first — `.graphql` должны попасть в `dist` (`nest-cli.json` → `assets`).
- `infra/docker-compose.yml`: mongo (root user из env), rabbitmq (management, user/pass из env),
  4 сервиса, gateway, web (порт 3000). Healthchecks + `depends_on: service_healthy`. Порты подграфов
  наружу не публиковать (кроме dev-оверрайда при необходимости).

### 9.2 Kubernetes (kind)
- `infra/kind/kind-config.yaml`: кластер `ironpath`, 1 control-plane + 1 worker (экономия RAM на хосте),
  `extraPortMappings`: 30080 → host 8080 (web), 31672 → host 15672 (RabbitMQ UI).
- `infra/k8s/base` (kustomize): Namespace `ironpath`; ConfigMap (URL'ы, TZ); Secret (JWT_SECRET,
  Mongo/Rabbit creds — в git только шаблон, реальный создаётся скриптом/Make из `.env`);
  Mongo — StatefulSet + headless Service + PVC 1Gi; RabbitMQ — StatefulSet + PVC;
  Deployment + Service (ClusterIP) на каждый сервис; web — Service NodePort 30080; rabbit UI — NodePort 31672.
- Реплики: gateway 2, training 2, остальные 1. Ресурсы: requests 50m/128Mi, limits 500m/384Mi.
  readiness/liveness probes на `/health` и `/health/live`. `imagePullPolicy: IfNotPresent`, теги
  образов — короткий git sha (никогда не `latest`).
- HPA для gateway (CPU 70 %, 2..5) + установка metrics-server (`--kubelet-insecure-tls`) в
  `make k8s-up`. Если metrics-server в kind не завёлся за 10 минут — оставить манифест HPA, записать в decisions-log.
- Ingress не используем: внешний вход — nginx в web-поде через NodePort (проще и надёжнее в kind;
  обосновать в отчёте, Ingress — направление развития).

### 9.3 Jenkins
- `infra/jenkins/Dockerfile`: `jenkins/jenkins:lts-jdk21` + docker CLI + kubectl + kind + Node 22;
  плагины из `plugins.txt` (`configuration-as-code`, `job-dsl`, `workflow-aggregator`, `git`,
  `junit`, `pipeline-stage-view`, `timestamper`, `ansicolor`) через `jenkins-plugin-cli`.
- `casc.yaml`: админ из env, отключён setup wizard (`-Djenkins.install.runSetupWizard=false`),
  job-dsl создаёт pipeline-job `ironpath` из `REPO_URL` (GitHub, ветка main, scm polling раз в 2 мин).
- `infra/jenkins/docker-compose.yml`: порт 8081, volume `jenkins_home`, сокет
  `/var/run/docker.sock`, `user: root` (локальный стенд — отметить как компромисс безопасности),
  сеть `kind` (external) — чтобы видеть API-сервер кластера. kubeconfig: `kind get kubeconfig
  --internal --name ironpath > infra/jenkins/kubeconfig` (в .gitignore), монтируется в контейнер.
- `Jenkinsfile` (declarative): Checkout → Install (`npm ci`) → Lint → Unit tests (jest-junit →
  `junit` publish) → Build images (parallel, тег = `GIT_COMMIT[0..6]`) → Load into kind
  (`kind load docker-image … --name ironpath`) → Deploy (`kubectl apply -k infra/k8s/overlays/kind`,
  `kubectl set image …`, `kubectl rollout status --timeout=180s` для всех) → Smoke
  (`scripts/smoke.sh` против `http://ironpath-control-plane:30080`) → post: junit, archiveArtifacts
  (`docs/testing/*`). Параметр `RUN_LOAD_TEST` (bool) — стадия k6.

### 9.4 Makefile (цели, которые будут в README и отчёте)
`env-check`, `dev` (compose up --build), `dev-down`, `seed`, `test`, `lint`, `k8s-up` (kind create +
build + load + apply + metrics-server), `k8s-deploy`, `k8s-down`, `jenkins-up`, `jenkins-down`,
`smoke`, `load-test`, `resilience`, `schema`, `diagrams`, `screenshots`.

---

## 10. Тестирование

### 10.1 Unit (Jest)
stats/domain (1ПМ, детекция рекордов, серии, агрегация недель — пограничные случаи: неделя через
Новый год, reps > 12, нулевой вес), training/domain (объём, только completed), auth (хеш/проверка
пароля, выдача/проверка JWT). Покрытие `stats/domain` ≥ 70 %. `jest-junit` для Jenkins.

### 10.2 Интеграционные (Jest + mongodb-memory-server)
На Windows mongodb-memory-server скачивает бинарь сам; в Linux-контейнере Jenkins (если дистрибутив не
распознан) — задать `MONGOMS_DISTRO=ubuntu-22.04` в jest-конфиге/скрипте.
Резолверы подграфов через supertest: регистрация/логин, ownership (пользователь B не видит план A →
NOT_FOUND), единственная активная тренировка, идемпотентность потребителя (одно событие дважды →
1 факт, рекорды не задвоены), удаление тренировки пересчитывает рекорды.

### 10.3 Smoke (`scripts/smoke.sh`, curl + jq, через gateway)
register → login → exercises → createPlan → startSession → logSet ×3 → completeSession → опрос
`statsOverview` каждые 200 мс до изменения (замер задержки → НФТ-02) → проверка `newRecords` →
запрос с подделанным `x-user-id` без токена не даёт доступа (НФТ-03). Выход ≠ 0 при любой ошибке.
Результат дописывается в `docs/testing/smoke-<env>.txt`.

### 10.4 Нагрузочное (k6 через `docker run grafana/k6`, цель — `host.docker.internal`)
`tests/load/k6-read.js`: setup — логин демо-пользователя; 50 VU, 60 с; смесь запросов: `exercises`
(с фильтром), `statsOverview`, `mySessions(limit:10)`, `exerciseProgress`. Thresholds:
`http_req_duration p(95)<300`, `http_req_failed rate<0.01`. Прогнать на compose (`:4000`) и kind
(`:8080/graphql`), сохранить `--summary-export docs/testing/k6-<env>.json` + текстовый вывод.

### 10.5 Устойчивость (`scripts/resilience.sh`, kind)
1) `kubectl scale deploy/stats-service --replicas=0` → завершить 3 тренировки через API → показать
глубину очереди (RabbitMQ management API) → scale 1 → замерить время до появления статистики (НФТ-04).
2) `kubectl delete pod -l app=gateway` (один) → замер времени до Ready (НФТ-07).
Вывод → `docs/testing/resilience.txt`.

### 10.6 Итоговая таблица
`docs/testing/results.md`: таблица «ID требования | Сценарий | Ожидаемый | Фактический | Статус»
для всех ФТ-01..14 и НФТ-01..10, с реальными цифрами. Это напрямую уйдёт в таблицу 3.1 отчёта.

---

## 11. Артефакты для отчёта (обязательно)

### 11.1 Диаграммы (`docs/diagrams/`, PNG рендерить `make diagrams`:
`docker run --rm -v $PWD/docs/diagrams:/data plantuml/plantuml -tpng -o png /data/*.puml`;
C4 — через встроенную stdlib `!include <C4/C4_Container>`)
1. `c4-context.puml` — C4 L1.
2. `c4-container.puml` — C4 L2 (все сервисы, БД, брокер, протоколы на связях).
3. `component-training.puml` — UML компонентов training-service (Resolver/Service/Repository/
   OutboxRelay/CatalogClient/Mongo/RabbitMQ).
4. `component-gateway.puml` — gateway: JWT-контекст, depth limit, AuthenticatedDataSource, композиция.
5. `component-web.puml` — клиент: страницы → хуки → Apollo Client → gateway.
6. `seq-auth.puml` — логин и аутентифицированный запрос (проброс x-user-id, ошибка токена — alt).
7. `seq-federated-query.puml` — запрос `session { exercises { exercise { name } } newRecords }`:
   query plan gateway → training → catalog `_entities` → stats `_entities`.
8. `seq-complete-workout.puml` — завершение: training → Mongo (outbox) → relay → catalog (обогащение)
   → RabbitMQ → stats (идемпотентность, рекорды) → клиент poll `newRecords`; alt: stats недоступен.
9. `er-logical.puml` — логическая ER-модель (IE-нотация, сущности всех доменов со связями).
10. `data-model-mongo.puml` — физическая документная модель по БД/коллекциям (embedded vs reference, индексы).
11. `deployment.puml` — UML deployment: хост → Docker → kind (control-plane, worker) → поды/сервисы/
    PVC/NodePort; Jenkins-контейнер в сети kind; браузер.
12. `cicd-pipeline.puml` — activity-диаграмма стадий Jenkinsfile.
13. `dfd-level0.drawio`, `dfd-level1.drawio` — DFD (нотация Гейна–Сарсона: внешние сущности,
    процессы, хранилища, потоки). PNG экспортирует человек из draw.io — оставь в README пометку.

### 11.2 Скриншоты (`make screenshots`, Playwright в `mcr.microsoft.com/playwright`, приложение — через `host.docker.internal`)
Логин демо → 1440×900: дашборд, каталог + панель упражнения, редактор плана, календарь,
активная тренировка (с таймером отдыха), модалка сводки с рекордами, история, детали тренировки,
прогресс, профиль; 390×844: активная тренировка, дашборд. Плюс Apollo Sandbox на gateway (с
выполненным запросом), RabbitMQ management (очередь), Jenkins (stage view успешного билда — логин
админом из env). Файлы `docs/screenshots/NN-name.png`, список с подписями — в report-notes.
Терминальные скрины (`kubectl get pods -o wide`, `kubectl get hpa`) — сохранить вывод в
`docs/testing/k8s-state.txt`, человек заскриншотит сам.

### 11.3 Demo-данные (`make seed`, `scripts/seed-demo.ts`, только через GraphQL API gateway)
Пользователь `demo@ironpath.ru` / `Demo12345!` (Тимофей, 180 см, 78 кг, HYPERTROPHY).
3 плана: «Push — грудь/плечи/трицепс», «Pull — спина/бицепс», «Legs — ноги». 10 недель истории через
`logPastWorkout`, 3 тренировки в неделю, прогрессия +2.5 кг каждые 1–2 недели с шумом, пара
пропущенных недель (чтобы серия была интересной), расписание на 2 недели вперёд. Статистика строится
**через реальный пайплайн событий**. Скрипт идемпотентен (если демо есть — пересоздать его данные).

### 11.4 `docs/report-notes.md` (вести по ходу, финализировать в конце)
1. Итоговый стек с точными версиями (таблица: компонент | технология | версия | роль).
2. Структура репо + LOC по сервисам (`npx cloc apps packages --exclude-dir=node_modules,dist`).
3. Таблица ФТ → где реализовано (сервис, файл, экран).
4. Фрагменты кода для отчёта (путь + диапазон строк + 1 фраза зачем): JWT-контекст и
   AuthenticatedDataSource; `@ResolveReference` + DataLoader; outbox-relay; идемпотентный
   consumer; детекция рекордов; Repository; хук `useActiveWorkout`; Jenkinsfile deploy-стадия;
   Deployment gateway с probes; HPA.
5. Результаты: jest (кол-во тестов, покрытие), smoke (задержка проекции), k6 (p50/p95/p99, RPS,
   ошибки — compose и kind), resilience (время догоняния, время восстановления пода), длительность
   Jenkins-билда.
6. Список скриншотов и диаграмм с готовыми подписями «Рисунок X – … (разработано автором)».
7. Команды запуска.
8. Известные ограничения и направления развития.
9. Возникшие проблемы и как решены (кратко, честно).

### 11.5 ADR (`docs/adr/000N-*.md`, по 10–20 строк: контекст, решение, альтернативы, последствия)
0001 микросервисы vs модульный монолит; 0002 GraphQL Federation как API Gateway (альт.: REST-gateway,
schema stitching, Hive Gateway); 0003 MongoDB + database-per-service; 0004 RabbitMQ + outbox +
идемпотентный consumer (альт.: NATS core, Kafka); 0005 JWT на gateway; 0006 kind + Jenkins (альт.:
minikube, GitHub Actions, k3s).

### 11.6 README.md (на русском)
Описание, скриншот дашборда, C4-container PNG, стек, быстрый старт (`make dev`, `make seed`, демо-логин),
запуск в kind, Jenkins, тесты, структура репо, ссылки на docs/, автор: Белоусов Т.Д., ИКБО-12-24,
РТУ МИРЭА, 2026.

---

## 12. План работ по фазам

> Время ориентировочное. Порядок важен: после каждой фазы есть что показать.

**Фаза 0 — окружение и каркас (~15 мин)**
`scripts/env-check.sh` (docker, kind, kubectl, node ≥ 22, npm, jq; печатает чего нет и команду
pacman/yay). Монорепо (npm workspaces), `packages/shared`, базовые tsconfig/eslint/prettier,
`.gitignore`, `.env.example`, compose только с mongo + rabbitmq, Makefile-заготовка, `git init`.
✅ `make env-check` зелёный, `docker compose up mongo rabbitmq` — оба healthy.

**Фаза 1 — подграфы и gateway (~50 мин)**
SDL всех 4 подграфов (§5) → auth, catalog (с seed), training (без outbox), stats (резолверы на пустых
данных) → gateway с JWT и пробросом заголовков → `schema:dump`.
✅ В Apollo Sandbox: register/login, `me`, `exercises`, создать план, начать/залогировать/завершить
тренировку, запрос `session { exercises { exercise { name } } }` резолвится через Federation.
Чужой план недоступен. Коммит SDL до начала параллельной работы.

**Фаза 2 — события и статистика (~35 мин)** *(можно параллельно с фазой 3)*
Outbox + relay + CatalogClient, RabbitMQ topology, consumer со стороны stats, все проекции и запросы
§5.4, `newRecords` через Federation, `deleteSession` → пересчёт. Seed-скрипт демо (§11.3). Unit-тесты domain.
✅ После `make seed` — `statsOverview`, `personalRecords`, `exerciseProgress` возвращают
осмысленные данные; повторная отправка события не меняет цифры.

**Фаза 3 — web (~50 мин)** *(параллельно с фазой 2)*
Все экраны §8, codegen, адаптив. Начать с login → дашборд → `/workout` (главный экран), затем остальное.
✅ Полный сценарий руками в браузере на демо-аккаунте: план → старт → подходы с таймером → завершение
→ рекорды в сводке → прогресс. Мобильная ширина 390 px без горизонтального скролла.

**Фаза 4 — контейнеры и Kubernetes (~30 мин)**
Dockerfile'ы, полный compose, kind-config, kustomize base/overlay, Secret из `.env`, metrics-server +
HPA, цели Makefile.
✅ `make dev` поднимает всё (web на :3000). `make k8s-up` → все поды Ready, приложение на
`http://localhost:8080`, RabbitMQ UI на `:15672`, `kubectl get hpa` показывает метрики.

**Фаза 5 — Jenkins (~25 мин)**
Образ, JCasC, job-dsl, Jenkinsfile, `make jenkins-up`. Попросить человека запушить репо на GitHub
и вписать `REPO_URL` в `.env`, если ещё не сделано.
✅ Билд в Jenkins зелёный от checkout до smoke; в кластере крутятся образы с тегом этого коммита.

**Фаза 6 — тесты, замеры, документация (~35 мин)**
Интеграционные тесты, smoke на compose и kind, k6 на обоих, resilience, `results.md`, все диаграммы
§11.1 + PNG, скриншоты §11.2, ADR, README, финальный `report-notes.md`.
✅ Все файлы §11 существуют, PNG открываются, цифры в report-notes реальные, `git status` чистый.

**Если поджимает время** — порядок отказа (сверху — режем первым): HPA/metrics-server → resilience
pod-delete → календарь месяцем (оставить неделю) → интеграционные тесты (оставить unit + smoke) →
mobile-скриншоты. **Нельзя резать:** Federation, события через брокер, kind-деплой, Jenkins-пайплайн,
диаграммы, скриншоты, report-notes.
