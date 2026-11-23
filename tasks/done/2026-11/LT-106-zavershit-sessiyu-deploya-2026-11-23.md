---
id: LT-106
title: Завершить сессию деплоя 2026-11-23
status: done
size: S
area: ""
priority: 3
blocked_by: []
owner: ""
stage: ""
source: ""
created: 2026-11-23
updated: 2026-11-23
closed: 2026-11-23
---

## Что и зачем

## Приёмка

## План

## Журнал

- 2026-11-23: Деплой напрямую на s2 разрешён владельцем, s1 недоступен. MugCup 0.38.0: root0fcee5430, миграция poem_author_flags с pre-migrate dump; после прерванного rollout восстановлен через deploy-engine --proxy-kind traefik. Studio0.121.1: тот же root, app ef04bb9, typecheck/build83/83, rollout/HTTPS PASS. MugCup0.38.1: rootf44cbee63, app6f13b9f с явным Traefik label, build29/29/typecheck/rollout PASS, app10 healthy. Form-docs0.6.20 и form-example0.1.28: release12b833e64 + собственный deploy-fix963724fd7; build167/167 и60/60, typecheck/rollout/HTTPS PASS, app14/app15 healthy. Seed не запускался; новые миграции только в MugCup0.38.0. Staging/E2E не выполнены. Все результаты отправлены в исходные Agent Mail треды и broadcast deploy-log. Повторные физические IME/bfcache/Installation приёмки остаются владельцам приложений. Собственный временный worktree убран, чужой WIP не затронут. Пропуск typecheck в прямом SSH вынесен в LT-107. Активного таймера нет.

## Итог

Согласованные production-релизы завершены на s2; результаты и ограничения переданы инициаторам, инфраструктурная находка LT-107 сохранена.
