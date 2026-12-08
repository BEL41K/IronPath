# Architecture Decision Records

Архитектурные решения IronPath (SPEC.md §11.5). Формат: статус, контекст, решение, альтернативы, последствия.

| Номер                                               | Решение                                                        | Статус              |
| --------------------------------------------------- | -------------------------------------------------------------- | ------------------- |
| [0001](0001-microservices-vs-modular-monolith.md)   | Микросервисы по доменам вместо модульного монолита             | Принято, 2026-12-08 |
| [0002](0002-graphql-federation-gateway.md)          | API Gateway на GraphQL Federation v2 (Apollo Gateway)          | Принято, 2026-12-08 |
| [0003](0003-mongodb-database-per-service.md)        | MongoDB, отдельная база данных на сервис                       | Принято, 2026-12-08 |
| [0004](0004-rabbitmq-outbox-idempotent-consumer.md) | RabbitMQ, outbox в документе сессии, идемпотентный потребитель | Принято, 2026-12-08 |
| [0005](0005-jwt-at-gateway.md)                      | Проверка JWT только на gateway, `x-user-*` в подграфы          | Принято, 2026-12-08 |
| [0006](0006-kind-and-jenkins.md)                    | Kubernetes в kind и CI/CD в Jenkins                            | Принято, 2026-12-08 |
