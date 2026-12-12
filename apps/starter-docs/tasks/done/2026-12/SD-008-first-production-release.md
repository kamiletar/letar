---
id: SD-008
title: Первый production-выпуск сайта стартера
status: done
size: S
area: infra
priority: 3
blocked_by: []
owner: codex
stage: ""
source: ""
created: 2026-12-09
updated: 2026-12-09
closed: 2026-12-09
---

## Что и зачем

Развернуть сайт стартера и дать пользователям публичные инструкции по установке из npm.

## Приёмка

- [x] Обе страницы доступны по HTTPS и показывают команды `npx create-letar@next`.
- [x] Сайт зарегистрирован для штатного деплоя и проверяется по HTTP из контейнера.

## План

Собрать standalone-образ, подключить Traefik и проверить быстрый старт и игровой пример.

## Итог

Первый выпуск 0.1.8 выполнен по [PR #7](https://github.com/kamiletar/letar/pull/7).
Ревизия `9e7eebc28`, контейнер на s2 прошёл проверку здоровья.

- [Быстрый старт](https://starter.letar.best/docs/quickstart) вернул HTTP 200 и
  показал `npx create-letar@next my-app`.
- [Игровой пример](https://starter.letar.best/docs/game-example) вернул HTTP 200 и
  показал `npx create-letar@next my-games --example games`.

## Журнал

- 2026-12-09: Standalone-образ запущен локально. Обе страницы и CSS ответили HTTP 200, проверены команды из npm и healthcheck.
- 2026-12-09: Версия 0.1.8 на s2, ревизия 9e7eebc28. Штатный скрипт завершился с кодом 0, контейнер healthy, обе публичные страницы вернули HTTP 200 с ожидаемыми командами.
