# IronPath

Онлайн-сервис для планирования и отслеживания силовых тренировок: планы и расписание, ведение тренировки
с телефона (подходы, «прошлый раз», таймер отдыха), история, автоматические личные рекорды и графики
прогресса.

Курсовая работа «Разработка архитектуры и прототипа онлайн-сервиса для планирования и отслеживания
фитнес-тренировок», дисциплина «Архитектура клиент-серверных приложений».

![Дашборд демо-аккаунта](docs/screenshots/01-dashboard.png)

## Архитектура

Микросервисы за API Gateway на GraphQL Federation v2, у каждого сервиса своя база MongoDB, доменные
события идут через RabbitMQ (outbox на стороне training, идемпотентный потребитель в stats). Внутри
сервиса — MVC: GraphQL-резолвер (Controller) → сервис с доменной логикой → Repository/Model (mongoose).
Веб-клиент — React SPA, тот же MVC: страницы → хуки → нормализованный кэш Apollo.

![C4: контейнеры](docs/diagrams/png/c4-container.png)

| Сервис | Порт | Отвечает за |
|---|---|---|
| `gateway` | 4000 | композиция supergraph, проверка JWT, лимит глубины запроса, проброс `x-user-id` |
| `auth-service` | 4001 | регистрация, вход, профиль (`ironpath_auth`) |
| `catalog-service` | 4002 | каталог упражнений и собственные упражнения (`ironpath_catalog`) |
| `training-service` | 4003 | планы, расписание, тренировки, outbox → RabbitMQ (`ironpath_training`) |
| `stats-service` | 4004 | проекция событий: рекорды, прогресс, сводки, `WorkoutSession.newRecords` (`ironpath_stats`) |
| `web` | 3000 / 8080 | React SPA за nginx, проксирует `/graphql` на gateway |

Остальные диаграммы (C4, компоненты, последовательности, ER, модель данных Mongo, развёртывание, CI/CD) —
в [docs/diagrams/png](docs/diagrams/png), исходники PlantUML рядом. DFD (`dfd-level0.drawio`,
`dfd-level1.drawio`) редактируются в draw.io, их PNG лежат там же, в `png/`; после правки в draw.io
PNG нужно экспортировать заново. Решения — в
[docs/adr](docs/adr).

## Стек

TypeScript 6 (strict), Node.js 22, NestJS 12, Apollo Gateway / Subgraph 2 (Federation v2.3), MongoDB 7,
RabbitMQ 3.13, React 19 + Vite 8 + Apollo Client 4 + Tailwind CSS 4 + Recharts, Docker, Kubernetes (kind),
Jenkins LTS, k6, Playwright. Точные версии — [docs/report-notes.md](docs/report-notes.md#1-стек-и-версии).

## Быстрый старт (Docker Compose)

Нужны Docker, Node.js 22, GNU make и bash (на Windows — Git Bash, `make` из `winget install ezwinports.make`).
`make env-check` покажет, чего не хватает.

```bash
make env       # .env из .env.example (поменяйте секреты)
make install   # npm-зависимости всех workspace
make dev       # собрать образы и поднять весь стек
make seed      # демо-данные через gateway
```

- Приложение: http://localhost:3000, демо-вход — кнопка «Войти как демо» или `demo@ironpath.ru` / `Demo12345!`.
- Apollo Sandbox: http://localhost:4000/graphql (интроспекция включена только на Compose-стенде).
- RabbitMQ UI: http://localhost:15673 (логин и пароль из `.env`).

Для разработки без контейнеров сервисов: `make infra-up` (только MongoDB и RabbitMQ), затем
`npm run build` и `npm run start:services`; web — `npm run dev -w apps/web` (http://localhost:5173).

## Kubernetes (kind)

```bash
make k8s-up        # кластер из 2 узлов, загрузка образов, Secret из .env, metrics-server, деплой
make k8s-deploy    # повторный деплой образов с тегом TAG (по умолчанию — короткий sha HEAD)
make k8s-down      # удалить кластер
```

Приложение — http://localhost:8080, RabbitMQ UI — http://localhost:15672. Манифесты — `infra/k8s`
(kustomize: base + overlay `kind`). gateway и training работают в 2 репликах, у gateway HPA 2..5 по CPU 70 %.

## Jenkins

```bash
make jenkins-up    # Jenkins на http://localhost:8081, нужен поднятый kind
```

Контроллер настраивается JCasC, джоба `ironpath` создаётся из кода и опрашивает репозиторий раз в 2 минуты.
Стадии [Jenkinsfile](Jenkinsfile): Checkout → Install → Lint → Unit tests → Integration tests → Build images →
Load into kind → Deploy → Smoke → Load test (по параметру `RUN_LOAD_TEST`).

## Тесты

| Команда | Что проверяет |
|---|---|
| `make lint` | ESLint и Prettier |
| `make test` | unit-тесты (Jest): домен stats, training, auth |
| `make test-integration` | подграфы по HTTP на MongoDB в памяти: владение данными, активная тренировка, идемпотентность |
| `npm run test:e2e`, `npm run test:e2e:events` | приёмочные сценарии через gateway и события RabbitMQ |
| `make smoke STAND=kind\|compose` | сквозной сценарий и задержка обновления статистики |
| `make load-test STAND=kind\|compose` | k6: 50 VU × 60 с, p95 ≤ 300 мс |
| `make resilience` | kind: отключение stats-service и удаление пода gateway |
| `make diagrams`, `make screenshots` | PNG диаграмм (PlantUML) и скриншоты для отчёта (Playwright) |

Итоговая таблица по всем требованиям с фактическими цифрами — [docs/testing/results.md](docs/testing/results.md).

## Структура репозитория

```
apps/
  gateway/            Apollo Gateway: JWT, depth limit, композиция supergraph
  auth-service/       подграф пользователей
  catalog-service/    подграф упражнений
  training-service/   подграф планов, расписания и тренировок, outbox-relay
  stats-service/      подграф статистики, потребитель событий
  web/                React SPA
packages/shared/      общие enum'ы, контракты событий (zod), утилиты Nest
infra/                Dockerfile сервисов, docker-compose, kind, k8s (kustomize), Jenkins
scripts/              запуск kind, деплой, seed, smoke, k6, resilience, скриншоты
tests/                e2e, integration, load (k6), screenshots (Playwright)
docs/                 спецификация, ADR, диаграммы, SDL, результаты тестов, скриншоты
```

## Документация

- [docs/SPEC.md](docs/SPEC.md) — спецификация: требования, контракты, план работ.
- [docs/schema](docs/schema) — SDL подграфов и собранный supergraph.
- [docs/adr](docs/adr) — архитектурные решения.
- [docs/testing](docs/testing) — результаты тестов, нагрузочного тестирования и проверки устойчивости.
- [docs/report-notes.md](docs/report-notes.md) — материалы для пояснительной записки.
- [docs/decisions-log.md](docs/decisions-log.md) — журнал решений по ходу работы.

## Автор

Белоусов Т.Д., группа ИКБО-12-24, РТУ МИРЭА, 2026.
