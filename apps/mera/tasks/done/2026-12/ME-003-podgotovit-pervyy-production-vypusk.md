---
id: ME-003
title: Подготовить первый production-выпуск
status: done
size: M
area: infra
priority: 3
blocked_by: []
owner: ""
stage: ""
source: ""
created: 2026-12-09
updated: 2026-12-09
closed: 2026-12-09
---

## Что и зачем

## Приёмка

## План

## Журнал

- 2026-12-09: Выпущена версия 0.2.2, SHA 3cd55e44d20f79e15573408d11504bd63e2ed265. Из-за недоступности s1 выпуск проведён напрямую на s2. Первый запуск создаёт один контейнер и ждёт healthcheck. Запись DeployedApp проверена. Контейнер healthy, публичные главная, проект, CSS и WebP вернули 200 по HTTPS. Staging и E2E не выполнялись.

## Итог

Добавлены Dockerfile, Compose и SOPS-конфигурация домена, синхронизированы реестры s1/s2 и Dashboard. Локальный контейнер прошёл healthcheck и отдаёт страницы, CSS и изображения.
