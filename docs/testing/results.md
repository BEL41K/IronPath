# Итоговая таблица испытаний (SPEC §10.6)

Стенды: Docker Compose (`make dev`, gateway `:4000`, web `:3000`) и kind (`make k8s-up`, web/gateway через
NodePort `:8080`), 2026-12-08. e2e и smoke kind — на финальных образах `85ac69d`; k6 и resilience на kind — на
образах `b2f46de` с манифестами ресурсов `5db14e6` (с тех пор в сервисах изменились только опция `returnDocument`
mongoose и флаг интроспекции gateway). Все цифры взяты из файлов этой папки (последняя колонка).

Сокращения источников: **e2e** — `tests/e2e/federation.e2e.mjs` (49 проверок через gateway,
`phase6-federation-{compose,kind}.txt`); **events** — `tests/e2e/events.e2e.mjs` (`phase2-events.txt`,
`phase4-*-events.txt`); **int** — интеграционные тесты `tests/integration/*.int-spec.mts`
(`integration-tests.txt`, `junit/integration.xml`); **unit** — Jest (`unit-tests.txt`, `junit/*-service.xml`);
**smoke** — `scripts/smoke.sh` (`smoke-{compose,kind}.txt`); **рис.** — скриншоты `docs/screenshots/NN-*.png`.

## Функциональные требования

| ID | Сценарий | Ожидаемый | Фактический | Статус |
|---|---|---|---|---|
| ФТ-01 | Регистрация, вход, повторный email, неверный пароль, `me` | JWT выдан; дубль → `BAD_USER_INPUT`; неверный пароль → `UNAUTHENTICATED`; аноним → `me = null` | e2e: 8/8 проверок; int: 4/4 (bcrypt cost 10, HS256, TTL 24 ч); unit auth 4/4 | ✅ |
| ФТ-02 | `updateProfile` (рост, вес, цель), экран профиля | Поля сохранены и возвращены | e2e: `{"heightCm":180,"weightKg":78.5,"goal":"HYPERTROPHY"}`; рис. 13 | ✅ |
| ФТ-03 | Каталог без токена, фильтр CHEST + BARBELL, поиск «жим» | 57 упражнений; фильтр и регистронезависимый поиск | e2e: 57 упражнений; фильтр → 2 (жим лёжа, жим на наклонной); «жим» → 13; рис. 2 | ✅ |
| ФТ-04 | Своё упражнение: создание, видимость, удаление | Видно только автору; чужой не удаляет | e2e: B получает `null`; удаление пользователем B отклонено, автором — `true` | ✅ |
| ФТ-05 | Создание плана (имена упражнений через Federation), копия, удаление, чужой план | Упорядоченные упражнения; «(копия)»; чужой → `null`/`NOT_FOUND` | e2e: план из 2 упражнений, копия, `deletePlan` скрывает план; int: чужой план → `NOT_FOUND`; рис. 3, 4 | ✅ |
| ФТ-06 | Назначение плана на дату, расписание, отмена, статус после тренировки | `PLANNED` → `DONE`; отменённая запись исчезает | e2e: `schedulePlan` → `PLANNED`, после завершения → `DONE`, `unschedule` → запись удалена; рис. 5 | ✅ |
| ФТ-07 | Старт по записи расписания и пустой, добавление упражнения, `logSet`/`updateSet`/`deleteSet`, вторая активная | Подходы плана скопированы; вторая активная → `CONFLICT` | e2e: 2 упражнения / 3 пустых подхода из плана, `logSet` ×3 (объём 1 810 кг), правка и удаление подхода, `addSessionExercise`; int: `CONFLICT` только для того же пользователя; рис. 6, 8 | ✅ |
| ФТ-08 | «Прошлый раз» и таймер отдыха | Последние подходы упражнения; обратный отсчёт после ✓ | e2e: `lastPerformance` — 4 подхода (70×10 … 85×6); рис. 6 (таймер), рис. 8 (колонка «Прошлый раз») | ✅ |
| ФТ-09 | Завершение, отмена (discard), прошедшая тренировка, дата в будущем | `COMPLETED` + событие; discard без следа; будущее → `BAD_USER_INPUT` | e2e: `completeSession` (2 510 кг), `discardSession` → активной нет, `logPastWorkout` → `COMPLETED`, будущее → `BAD_USER_INPUT` | ✅ |
| ФТ-10 | История с пагинацией, детали, удаление | `total` и страница; удаление пересчитывает статистику | e2e: `mySessions(limit 1, offset 1)` → total 2, 1 элемент; events: `deleteSession` → MAX_WEIGHT 110 → 105 кг за 92 мс; рис. 10, 11 | ✅ |
| ФТ-11 | Автоопределение рекордов (макс. вес, 1ПМ, объём, повторы) | Рекорды по событию, без задвоений, пересчёт при удалении | unit stats 38/38 (`records.spec.ts`); int 4/4; demo: 46 рекордов по 25 тренировкам; smoke: `EST_1RM=128.5, MAX_WEIGHT=110, SESSION_VOLUME=1575` | ✅ |
| ФТ-12 | `exerciseProgress` (1ПМ, макс. вес по датам) | Точки по тренировкам за период | `phase2-stats.txt`: жим лёжа — 9 точек за 120 дней, присед — 8; k6-проверка `exerciseProgress: 200`; рис. 2, 12 | ✅ |
| ФТ-13 | Сводка: всего, неделя, серия, недели, мышцы, календарь активности | Значения по проекции демо-данных | `statsOverview`: 25 тренировок, 215 056 кг, серия 2 / лучшая 4 недели, неделя 1 тренировка / 6 486 кг; `weeklySummaries`, `muscleDistribution`, `activityCalendar` — `phase2-stats.txt`; рис. 1, 12 | ✅ |
| ФТ-14 | `WorkoutSession.newRecords` через Federation в сводке | Рекорды тренировки видны клиенту сразу после завершения | e2e: `session { exercises { exercise { name } } newRecords }` через 3 подграфа — через 167 мс; рис. 9 | ✅ |

## Нефункциональные требования

| ID | Сценарий | Ожидаемый | Фактический | Статус |
|---|---|---|---|---|
| НФТ-01 | k6, 50 VU × 60 с, `exercises`/`statsOverview`/`mySessions`/`exerciseProgress`/`personalRecords` | p95 ≤ 300 мс, ошибок < 1 % | Compose (gateway `:4000`): p50 120 / **p95 225** / p99 528 мс, 359 RPS, 0 % ошибок (21 646 запросов). kind (nginx `:8080`): p50 155 / **p95 284** / p99 471 мс, 344 RPS, 0 % (20 721) — `k6-*.txt/json` | ✅ |
| НФТ-02 | Задержка обновления статистики после `completeSession` | ≤ 3 с (p95) | events, n = 20: p50 89 / **p95 96** мс; smoke: Compose 632 мс, kind 659 мс; Jenkins-smoke 317 мс | ✅ |
| НФТ-03 | bcrypt, JWT, доступ без токена, чужие данные, глубина | cost 10, HS256 24 ч; подделка `x-user-id` → отказ; глубина > 8 → отказ | int: cost 10, HS256, `exp − iat = 86 400`; e2e: подделанный `x-user-id` без токена → `UNAUTHENTICATED`, с токеном B → данные B; неверный токен → HTTP 401; глубина 10 → ошибка depth-limit; чужие план/сессия → `null`/`NOT_FOUND` | ✅ |
| НФТ-04 | stats-service = 0 реплик, 3 тренировки, восстановление (kind) | Завершение работает, статистика догоняет без потерь | `resilience.txt`: 3 тренировки завершены, в durable-очереди 3 сообщения / 0 consumers; после `scale 1` догнала за **7,9 с** (под Ready 6 с), тренировок 0 → 3, очередь 0 | ✅ |
| НФТ-05 | Повторная доставка события; вторая активная тренировка | Статистика не удваивается; ≤ 1 активной | events: событие ×2 → 21 → 21 тренировок, 9 190 → 9 190 кг; int: дубль события без изменений, событие после удаления игнорируется; e2e/int: вторая активная → `CONFLICT` | ✅ |
| НФТ-06 | Реплики и HPA в kind | gateway и training по 2 реплики, HPA gateway CPU 70 % | `k8s-state.txt`: gateway 2/2, training 2/2; HPA `gateway` 2..5, `cpu: 11%/70%`; в фазе 4 под нагрузкой — `64%/70%`, `ScalingActive=True` | ✅ |
| НФТ-07 | Удаление одного пода gateway | Новый под Ready ≤ 30 с | `resilience.txt`: Ready через **6,9 с**, во время замены 8 успешных запросов, 0 ошибок | ✅ |
| НФТ-08 | Полный деплой из Jenkins; локальный запуск | ≤ 10 мин; `make dev` одной командой | Jenkins `#2`: **6 мин 24 с** (checkout → smoke, `phase5-jenkins-build-2.txt`), `#3` по опросу SCM — 1 мин 49 с, `#6` (`074a8e1`, пустой кэш сборки) — 4 мин 37 с, JUnit 72/72; `make dev` — все 8 контейнеров healthy за 42 с | ✅ |
| НФТ-09 | UI на 390 px | Без горизонтальной прокрутки, тренировка с телефона | `scrollWidth = 390` на 10 маршрутах (фаза 3); рис. 7, 8 (390×844) | ✅ |
| НФТ-10 | Покрытие домена stats; ESLint | ≥ 70 %; 0 ошибок | `stats/domain` — **100 %** statements/branches/functions/lines, порог 70 % в `coverageThreshold`; `make lint` — 0 ошибок | ✅ |

## Сводка прогонов

| Набор | Результат | Файл |
|---|---|---|
| Unit (Jest) | 59/59: stats 38, training 17, auth 4 | `unit-tests.txt`, `junit/*-service.xml` |
| Интеграционные (node:test + mongodb-memory-server 7.0.14) | 13/13 за 13,1 с (в контейнере Jenkins — 19,5 с, стадия конвейера `#6` — 22 с) | `integration-tests.txt`, `junit/integration.xml` |
| e2e через gateway | 49/49 на Compose и на kind | `phase6-federation-{compose,kind}.txt` |
| События | 9/9 (Compose и kind) | `phase2-events.txt`, `phase4-{compose,kind}-events.txt` |
| Smoke | PASS: Compose 4,7 с, kind 5,1 с | `smoke-{compose,kind}.txt` |
| Нагрузка (k6) | p95 225 мс (Compose), 284 мс (kind), 0 % ошибок | `k6-{compose,kind}.{txt,json}` |
| Устойчивость | PASS: догоняние 7,9 с, восстановление пода 6,9 с | `resilience.txt` |
| Состояние кластера | 10 подов Running, 0 рестартов, HPA | `k8s-state.txt` |
