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

## 2. Структура репозитория и LOC

## 3. ФТ → реализация

## 4. Фрагменты кода

## 5. Результаты тестов и замеров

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
