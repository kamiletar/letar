---
id: LT-008
title: "SEO-фундамент: общий гейт индексации, `robots.ts`"
status: blocked
size: M
area: seo
priority: 3
blocked_by:
  - "deploy: нужна согласованная выкладка Starter Docs и живая проверка robots, sitemap и оставшихся публичных приложений"
owner: repo-dev
stage: ""
source: PLAN-INFRA-2.md §33
created: 2026-10-12
updated: 2026-12-28
---

## Что и зачем

Решение «прод или нет» не должно опираться на `NODE_ENV`; у части приложений нет `robots.ts`, `sitemap.ts`, `metadataBase`. Вынести `isProductionDomain()` в `libs/`, раскатить на публичные приложения.

## Приёмка

- [ ] Ни одно приложение не решает «прод или нет» через `NODE_ENV`
- [ ] У каждого приложения с публичными страницами есть `robots.ts`, `sitemap.ts`, `metadataBase`
- [ ] Staging-домены не индексируются (живая проверка `robots.txt`)
- [ ] `nx build` прогнан по переведённым приложениям

## План

## Журнал

- 2026-12-13: Проверка 13.12.2026: у starter.letar.best /robots.txt и /sitemap.xml вернули 404. При проверке публичных маршрутов сверить также canonical и metadataBase. Для сравнения — apps/kami-key-the-landing/scripts/check-seo.mjs. Не переносить список трёх URL лендинга на другие сайты.
- 2026-12-28: Starter Docs: публичные robots.txt и sitemap.xml вернули 404. Подготовлен патч с общим isProductionDomain, проверкой хоста запроса, картой по реестру docs и canonical страниц. Изолированный тест production и staging прошёл 7 проверок. git apply --check подтвердил применимость. Патч лежит в .claude/artifacts/ai-tooling/lt-008-1798408382258/starter-docs-seo.patch. Для интеграции нужны добавление workspace-зависимости и версия приложения в bun.lock. Файл зарезервирован другой сессией. Живая приёмка обновлённых маршрутов возможна после согласованной выкладки.
- 2026-12-28: После освобождения bun.lock патч Starter Docs перенесён в приложение. TypeScript и production-сборка прошли. Локальный самостоятельный сервер подтвердил HTTP 200 для robots, sitemap из 12 канонических URL и canonical статьи. Для тестового staging-хоста robots запрещает обход, sitemap пуста. Добавлены два регрессионных теста по хосту и окружению.

## Итог
