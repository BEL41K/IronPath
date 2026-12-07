# Журнал решений

| Дата | Решение | Почему |
|---|---|---|
| 2026-12-07 | Фактический хост — Windows 11 + Docker Desktop (WSL2), а не Arch Linux, как планировалось изначально. Скрипты пишем на bash и запускаем через Git Bash; `env-check.sh` определяет ОС и подсказывает `winget` вместо `pacman`/`yay`. | Работаем на той машине, что есть; bash-скрипты остаются переносимыми на Linux (Jenkins-контейнер). |
| 2026-12-07 | `.gitattributes` с `* text=auto eol=lf` — первым коммитом. | У git на хосте `core.autocrlf=true`: CRLF ломает shell-скрипты и entrypoint'ы внутри Linux-контейнеров. |
| 2026-12-07 | Недостающие инструменты ставим через winget: Node.js 22, kind, jq, GNU make (`ezwinports.make`). | Штатный пакетный менеджер Windows; kubectl уже есть в составе Docker Desktop. |
| 2026-12-07 | WSL2: `%USERPROFILE%\.wslconfig` — memory=10GB, processors=8, swap=4GB. | По умолчанию WSL2 берёт 50 % RAM (~7,6 ГБ) — мало для kind + Jenkins + сервисов. |
| 2026-12-07 | kind-кластер: 1 control-plane + 1 worker вместо 1 + 2 (SPEC §9.2, §11.1 обновлены). | Экономия RAM на хосте с 15 ГБ; для демонстрации планирования подов по нодам достаточно двух нод. |
| 2026-12-07 | TypeScript `~6.0.3`, а не 7.0 (latest). Модули — `nodenext`, вывод CommonJS. | typescript-eslint требует `<6.1`, ts-jest `<7`, @nestjs/cli `~6.0`; NestJS по умолчанию — CommonJS. |
| 2026-12-07 | Валидация во всём проекте — zod 4 (не class-validator). Схемы событий — в `packages/shared/src/events.ts`. | SPEC §6 уже требует zod для consumer; одна библиотека на проект (SPEC §4.3). |
| 2026-12-07 | Makefile задаёт `SHELL` = Git Bash по короткому пути `C:/PROGRA~1/Git/bin/bash.exe` на Windows и `bash` на Linux. | GNU make на Windows иначе использует cmd; путь с пробелом make не принимает. |
| 2026-12-07 | В compose фазы 0 порты mongo (27017) и rabbitmq (5672, 15672) публикуются на хост. | В фазах 1–3 сервисы запускаются с хоста (`npm run start:dev`); в полном compose фазы 4 подграфы наружу не публикуются. |
| 2026-12-07 | k6 и Playwright в Docker обращаются к приложению через `host.docker.internal`, без `--network host` (SPEC §10.4, §11.2 обновлены). | В Docker Desktop host networking выключен по умолчанию; `host.docker.internal` работает из коробки. |
