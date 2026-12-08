# ADR 0004. RabbitMQ, outbox в документе сессии и идемпотентный потребитель

**Статус:** принято, 2026-12-08.

## Контекст

Stats строит проекцию из событий training: НФТ-02 — статистика за ≤ 3 с (p95), НФТ-04 — без потерь при лежащем
stats, НФТ-05 — повтор не удваивает данные. Mongo без replica set: сессию и событие нельзя записать транзакцией.

## Решение

RabbitMQ 3.13: topic `ironpath.events` → durable-очередь `stats.workout-events` (DLX → `stats.dlq`); топологию
объявляют оба сервиса (`declareWorkoutEventsTopology`, `packages/shared/src/events.ts`). Outbox — поле `outbox`
в документе сессии, пишется тем же обновлением, что статус COMPLETED; удаление — tombstone в `outbox_tombstones`.
Relay (2 с + kick) берёт запись арендой 30 с, публикует persistent с publisher confirms, backoff 1 с…5 мин.
Consumer: zod → `processed_events` → upsert факта по `sessionId` → рекорды CAS-обновлением → ack; невалидное → DLQ.

## Альтернативы

- NATS core: at-most-once без хранения — события при остановленном stats теряются (нарушение НФТ-04).
- Kafka: лог с replay хорош для проекций, но отдельный кластер брокеров на JVM избыточен для одного потока событий
  на ноутбуке, а доставка всё равно at-least-once — идемпотентный потребитель нужен так же.

## Последствия

- (+) Проверено: p95 задержки проекции 96 мс (n = 20); повторная публикация ×2 — 21 → 21 тренировок, 9190 → 9190 кг;
  невалидное сообщение ушло в `stats.dlq`; при 2 репликах training событие публикует один relay (аренда).
- (−) At-least-once и eventual consistency: web поллит `newRecords`, удаление может обогнать завершение
  (коллекция `deleted_sessions`); relay, tombstone и брокер — заметный объём кода и ещё один stateful-под.
