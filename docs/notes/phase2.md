# Фаза 2 — события и статистика

Заметки фазы 2 (outbox → RabbitMQ → проекция stats, аналитические запросы §5.4, demo-seed, unit-тесты).
При слиянии строки раздела «Решения» переносятся в `docs/decisions-log.md`, раздел «Для отчёта» — в
`docs/report-notes.md`.

## Решения

| Дата | Решение | Почему |
|---|---|---|
| 2026-12-07 | AMQP — `amqplib` 2.4 + `amqp-connection-manager` 5.0 напрямую, без транспорта NestJS RMQ. | Нужны topic-exchange, DLX, publisher confirms и ручной ack; менеджер соединений даёт автопереподключение и повторный `setup` канала. |
| 2026-12-07 | Топологию (`ironpath.events` topic, `ironpath.dlx` fanout, `stats.workout-events` с `x-dead-letter-exchange`, `stats.dlq`) объявляют **оба** сервиса одной функцией `declareWorkoutEventsTopology` из `packages/shared`. | Если training опубликует событие раньше первого старта stats, очередь уже существует и сообщение не теряется (НФТ-04). Объявление идемпотентно. |
| 2026-12-07 | Outbox-запись лежит в документе сессии (`outbox: {eventId, type, published, attempts, nextAttemptAt, publishedAt, lastError}`), пишется тем же `findOneAndUpdate`/`create`, что и статус COMPLETED. Индекс `{'outbox.published': 1}`. | SPEC §6: атомарность без транзакций (одна запись в один документ). |
| 2026-12-07 | Relay захватывает запись условным обновлением `nextAttemptAt` (аренда 30 с); доставка at-least-once. | У training 2 реплики (НФТ-06): два relay не публикуют одно событие одновременно; дубли после сбоя гасит идемпотентный consumer. |
| 2026-12-07 | Backoff `1 с · 2^(n−1)`, потолок 5 мин; после 10 неудач каждая следующая — лог ERROR; попытки не прекращаются. | SPEC §6; событие отправителя нельзя терять, DLQ на стороне отправителя не нужен. |
| 2026-12-07 | `deleteSession`: tombstone в `outbox_tombstones` пишется **до** удаления сессии с отложенным стартом 60 с, после удаления «освобождается» (`nextAttemptAt = now`), при ошибке удаления — удаляется. Опубликованные tombstone удаляет TTL-индекс через 7 дней. | Mongo без replica set → нет транзакций; так удаление сессии не может «потеряться», а tombstone для неудалённой сессии не уходит в брокер. |
| 2026-12-07 | `CatalogClient` — один батч-запрос `_entities(representations: [{__typename:"Exercise", id}])` к подграфу catalog (URL из `CATALOG_SERVICE_URL`), LRU-кэш на `Map` (1000 записей, TTL 5 мин), таймаут 5 с. | Без фильтра видимости находит и пользовательские упражнения; без новой зависимости; кэш покрыт unit-тестом. |
| 2026-12-07 | Упражнение, которого нет в каталоге (удалённое пользовательское), исключается из события с WARN; ошибка сети/GraphQL — повтор с backoff. | «Не найдено» не исправится повтором: иначе событие застряло бы навсегда. |
| 2026-12-07 | Consumer обрабатывает сообщения строго последовательно (цепочка промисов), prefetch 10 — только для пропускной способности. Рекорд обновляется атомарным compare-and-set: `updateOne({value < new} OR {sessionId = этот, value = new}, upsert)`, «duplicate key» = не рекорд. | Детекция рекордов сравнивает с текущими — последовательность исключает гонки в инстансе, CAS — между репликами; повтор той же сессии после сбоя дописывает недостающее. |
| 2026-12-07 | Коллекция `deleted_sessions` (TTL 30 дней): WorkoutCompleted для уже удалённой сессии игнорируется. | Удаление может обогнать завершение (две реплики relay, ретраи) — факт не должен «воскреснуть». |
| 2026-12-07 | Ошибка обработки (БД) → пауза 1 с → `nack(requeue)`; невалидное сообщение (JSON/zod) → `nack(requeue=false)` → `stats.dlq`. | SPEC §6; пауза убирает горячий цикл при недоступной Mongo. |
| 2026-12-07 | Типы рекордов: WEIGHT_REPS → MAX_WEIGHT, EST_1RM, SESSION_VOLUME; BODYWEIGHT_REPS → MAX_REPS (+ MAX_WEIGHT при доп. весе). Нулевые значения не рекорд, первый результат упражнения — рекорд, равный — нет; при пересчёте на равных побеждает более ранний. | SPEC §5.4 («строго больше»); вес 0 / 0 повторов ничего не доказывают. |
| 2026-12-07 | `performedAt` факта = `startedAt` сессии; календарные периоды — по локальному дню/неделе `APP_TZ` (`$dateTrunc` week/monday + `$dateToString` с `timezone`), отсечка по строке дня, грубый фильтр по `performedAt` (−1 сутки) — для индекса. | Тренировка относится к дню, когда началась; точная граница периода в часовом поясе пользователя. |
| 2026-12-07 | `weeklySummaries` — ровно N недель, `activityCalendar` — ровно N дней (нули для пустых); `exerciseProgress` — только дни с упражнением; `muscleDistribution` — по основной группе мышц. Аргументы: weeks 1..104, days 1..3660, иначе `BAD_USER_INPUT`. | Графикам нужны непрерывные ряды, линии прогресса — нет; вторичные мышцы в событие не входят (SPEC §6). |
| 2026-12-07 | Индекс `record_events` — уникальный `{userId, sessionId, exerciseId, type}` вместо `{userId, sessionId}`. | Запись истории рекорда — upsert, повтор не создаёт дублей `newRecords`. Старый индекс в существующей БД остаётся (безвреден). |
| 2026-12-07 | Jest 30 + ts-jest 29.4 + jest-junit 17; в тестах — явный импорт из `@jest/globals` вместо `@types/jest`; ts-jest использует `tsconfig.spec.json` (`isolatedModules: true`). Покрытие `stats/domain` — порог 70 % в конфиге jest (`coverageThreshold`). JUnit → `docs/testing/junit/` (в `.gitignore`, публикует Jenkins). | Без глобальных типов; `module: nodenext` в ts-jest без `isolatedModules` даёт предупреждение TS151002; порог ломает CI при падении покрытия. |
| 2026-12-07 | `@types/amqplib` не ставим. | amqplib 2.x содержит свои типы, `@types/amqplib` 2.2.1 — устаревшая заглушка. |
| 2026-12-07 | Seed: детерминированный PRNG (mulberry32), Пн/Ср/Пт 18:00–19:00 МСК, пропущены недели «6 и 2 недели назад» (текущая серия 2, лучшая 4), лёгкие упражнения прогрессируют вдвое медленнее (+1 кг раз в 2 уровня). Перед созданием новой истории скрипт ждёт пустую статистику (удаления тоже идут через брокер). | Воспроизводимые данные и скриншоты; рекорды новых тренировок не сравниваются со старыми, ещё не удалёнными. |
| 2026-12-07 | e2e фазы 1: порты `/health` вычисляются от `GATEWAY_URL` (+1..+4), `newRecords` и `statsOverview` опрашиваются до 3 с. Новый e2e фазы 2 — `tests/e2e/events.e2e.mjs` (`npm run test:e2e:events`). | Тест работает и на :4000, и на :5000; проекция eventually consistent (НФТ-02). |

## Для отчёта

### Новые пакеты (установленные версии)

| Пакет | Версия | Где | Роль |
|---|---|---|---|
| amqplib | 2.4.3 | training, stats | AMQP 0-9-1 клиент (свои TS-типы) |
| amqp-connection-manager | 5.0.1 | training, stats | переподключение, ConfirmChannel, consume с prefetch |
| jest / @jest/globals | 30.5.2 | root (dev) | unit-тесты |
| ts-jest | 29.4.15 | root (dev) | TS-трансформер (peer: typescript <7) |
| jest-junit | 17.0.0 | root (dev) | JUnit XML для Jenkins |

`package-lock.json`: добавлено 388 пакетов, ни один существующий не изменён и не удалён.

### Unit-тесты (`npm test`, вывод — `docs/testing/phase2-unit-tests.txt`)

- stats-service: **38 тестов / 5 наборов**, покрытие `src/stats/domain` — **100 %** statements (137/137),
  branches (56/56), functions (40/40), lines (118/118); порог 70 % (НФТ-10).
  Пограничные случаи: reps > 12 → нет 1ПМ, reps = 1, вес 0, 0 повторов, «строго больше», неделя через Новый
  год (`2026-12-28 → 2027-01-04`, `mondayOf('2027-01-01') = '2026-12-28'`), локальный день Москвы
  (`2026-12-31T21:30Z → 2027-01-01`), серия не рвётся на текущей неделе без тренировки.
- training-service: **17 тестов / 3 набора**: объём и число подходов только по `completed`, payload события
  (только выполненные подходы, неизвестные упражнения), backoff, LRU-кэш (вытеснение, TTL).
  Покрытие `outbox/domain` и `catalog/lru-cache.ts` — 100 %.

### Приёмка (стек на :5000–5004, общий Mongo/RabbitMQ)

- `tests/e2e/federation.e2e.mjs` — **45/45** (`docs/testing/phase2-federation.txt`); `newRecords` завершённой
  тренировки появились через ~200 мс (`EST_1RM=104.5, MAX_WEIGHT=85, SESSION_VOLUME=2510`).
- `tests/e2e/events.e2e.mjs` — **9/9** (`docs/testing/phase2-events.txt`):
  - НФТ-02: `completeSession` → обновлённый `statsOverview`, n = 20: **p50 = 93 мс, p95 = 103 мс, max = 103 мс**
    (включая сам HTTP-вызов `completeSession`); `newRecords` видны максимум через +22 мс.
  - НФТ-05: то же сообщение (перехвачено копией очереди) опубликовано повторно 2 раза через management API →
    в логе stats `duplicate in 2 ms`, `duplicate in 1 ms`; `totalWorkouts 21 → 21`, `totalVolumeKg 9190 → 9190`,
    рекордов `6 → 6`.
  - Невалидное сообщение → `stats.dlq` (1 сообщение).
  - `deleteSession` более тяжёлой тренировки → `MAX_WEIGHT 110 → 105` кг (рекорд вернулся к предыдущей сессии)
    за 95 мс.
- Seed (`GATEWAY_URL=http://localhost:5000/graphql npm run seed`, ≈3 с): 25 тренировок за 10 недель + текущая,
  6 записей расписания; статистика догнала через 0,84 с после последнего `logPastWorkout`.
  `statsOverview`: 25 тренировок, 215 056 кг, серия 2 / лучшая 4 недели; 46 личных рекордов;
  `exerciseProgress(Жим штанги лёжа)`: макс. вес 70 → 85 кг, расч. 1ПМ 91 → 110,5 кг.
  Полный вывод всех запросов §5.4 — `docs/testing/phase2-stats.txt`. Повторный запуск seed удаляет 25
  тренировок/6 записей/3 плана и создаёт данные заново (идемпотентность проверена 3 запусками).
- Состояние БД после прогонов: 71 сессия с outbox — 0 неопубликованных, 53 tombstone — 0 неопубликованных,
  максимум попыток — 0; `workout_facts` = 71.
- Ретраи relay: training запущен отдельно с недоступным `CATALOG_SERVICE_URL` (`logPastWorkout` в 00:11:04) →
  WARN «failed (attempt 1…5), retry in 1000/2000/4000/8000/16000 ms: fetch failed». Процесс убит во время
  аренды записи; новый экземпляр в полном стеке подхватил запись после истечения аренды (30 с) и опубликовал:
  stats — `training.workout.completed f8a2b813…: applied in 69 ms` в 00:12:12. Тестовая тренировка затем
  удалена (tombstone опубликован).

### Фрагменты кода (файл:строки)

| Фрагмент | Файл:строки | Зачем |
|---|---|---|
| Запись outbox атомарно со сменой статуса | `apps/training-service/src/sessions/sessions.service.ts:120-129`, `sessions.repository.ts:21-40, 74-100` | событие не теряется и не публикуется без факта |
| Tombstone при удалении | `apps/training-service/src/sessions/sessions.service.ts:170-189` | WorkoutDeleted без транзакций |
| Outbox-relay (интервал 2 с + kick, аренда, backoff) | `apps/training-service/src/outbox/outbox.relay.ts:39-130` | at-least-once публикация с confirm |
| Захват записи relay (аренда) | `apps/training-service/src/outbox/outbox.repository.ts:51-100` | безопасно при 2 репликах |
| Publisher confirms | `apps/training-service/src/outbox/event-publisher.ts:45-55` | persistent + ConfirmChannel |
| Payload события (только completed) | `apps/training-service/src/outbox/domain/outbox.ts:63-102` | контракт §6 |
| CatalogClient + LRU | `apps/training-service/src/catalog/catalog.client.ts:43-73`, `lru-cache.ts` | обогащение события |
| Топология RabbitMQ | `packages/shared/src/events.ts:26-36` | exchange, DLX, очереди, binding |
| Идемпотентный consumer (ack/nack/DLQ) | `apps/stats-service/src/stats/projection/workout-events.consumer.ts:45-104` | manual ack, prefetch 10 |
| Применение событий | `apps/stats-service/src/stats/projection/projection.service.ts:22-72` | processed_events, upsert факта, пересчёт |
| CAS рекорда | `apps/stats-service/src/stats/projection/projection.repository.ts:96-117` | рекорд нельзя понизить гонкой |
| Детекция рекордов | `apps/stats-service/src/stats/domain/records.ts:27-128` | ФТ-11 |
| 1ПМ (Эпли) | `apps/stats-service/src/stats/domain/one-rep-max.ts:13-17` | ФТ-12 |
| Серии недель | `apps/stats-service/src/stats/domain/streaks.ts:16-38` | ФТ-13 |
| Агрегация по неделям (`$dateTrunc`) | `apps/stats-service/src/stats/stats.repository.ts:29-36, 74-102` | ФТ-13 |

### Проблемы и решения

- Ветка worktree была создана от коммита фазы 0 → перед работой fast-forward на `main` (фаза 1).
- ts-jest с `module: nodenext` выдавал TS151002 → отдельный `tsconfig.spec.json` с `isolatedModules: true`.
- `@types/amqplib` оказался заглушкой (amqplib 2.x с собственными типами) → убран.
- Нативный type stripping Node 22 не поддерживает parameter properties (`constructor(readonly code)`) → явное
  поле в `scripts/seed-demo.mts`.
- RabbitMQ management API на `PUT /api/queues/...` отвечает 201 с пустым телом → в e2e разбираем тело только
  если оно непустое.
- Git Bash подменял аргумент `/api/...` на путь Windows во вспомогательной утилите → `MSYS_NO_PATHCONV=1`
  (в коммит не входит).
