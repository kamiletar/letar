---
id: LT-004
title: "`.env.staging.enc`: тираж на остальные приложения"
status: blocked
size: M
area: infra
priority: 2
blocked_by:
  - "kami: предоставить штатный локальный доступ SOPS к production-оболочкам для проверки имён двух staging-переменных"
owner: repo-dev
stage: ""
source: PLAN-INFRA-1.md §18.8
created: 2026-10-12
updated: 2026-12-28
---

## Что и зачем

Staging-секреты хранятся зашифрованными, пилот сделан. Тиражировать на остальные приложения со staging.

## Приёмка

- [x] Список приложений со staging сверен
- [x] У каждого есть `.env.staging.enc`
- [ ] `ALLOW_DEV_SESSION` только в staging-файлах

## План

## Журнал

- 2026-12-28: Исторический тираж подтверждён §18.8. В текущих checkout у всех 23 приложений со staging Compose есть отслеживаемый .env.staging.enc. В 23 production Compose staging-флаги не передаются. В четырёх production dotenv-оболочках имена ключей видимы и флагов нет. Для остальных 19 SOPS-оболочек имена закодированы; штатный локальный SOPS не нашёл доступного ключа расшифровки. Значения не выводились.

## Итог
