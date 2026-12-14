---
id: LT-173
title: "Letar Starter: пакетная приёмка и выпуск 0.5.1"
status: done
size: S
area: starter
priority: 3
blocked_by: []
owner: codex
stage: ""
source: LT-172
created: 2026-12-11
updated: 2026-12-11
closed: 2026-12-11
---

## Что и зачем

Проверить 0.5.1 из npm-архивов, устранить тайм-аут первого HTTP-ответа и выпустить Nx-плагин и CLI.

## Приёмка

- [x] Полный пакетный прогон с PostgreSQL, Chromium и миграциями.
- [x] Оба пакета доступны под `next`, контрольные суммы совпадают с архивами CI.
- [x] Чистый workspace создаётся из npm, инструкции тестирования входят в результат.

## План

## Журнал

- На холодном запуске первый ответ включает граф Nx и компиляцию Next.js. Лимит smoke увеличен до 120 секунд, поток логов и причина тайм-аута отображаются сразу. Проверка ссылок отделяет путь файла от якоря.
- [Пакетная проверка](https://github.com/kamiletar/letar/actions/runs/48866331568) прошла на Linux с PostgreSQL, миграциями и Chromium. Windows CI прошёл HTTP smoke. Дополнительный локальный Windows-прогон получил HTTP 200, но позже упёрся в 30-секундное подключение воркеров Nx. Целевой повтор с `NX_ISOLATE_PLUGINS=false` вернул ожидаемую диагностику миграции.
- Теги соответствуют `28e752005a0e92c8ec481a154abc2d131e24b97a`. Для [@letar/nx](https://github.com/kamiletar/letar/actions/runs/48869125318) и [create-letar](https://github.com/kamiletar/letar/actions/runs/48870932233) сверены `next`, provenance и SHA-512 архива CI.

## Итог

Пакеты @letar/nx и create-letar 0.5.1 опубликованы под next с одного SHA. Пакетный CI, сверка SHA-512, чистая установка с bun run check и публичное обновление 0.5.0 → 0.5.1 прошли.
