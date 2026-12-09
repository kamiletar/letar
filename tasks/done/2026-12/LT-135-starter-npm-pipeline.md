---
id: LT-135
title: "Стартер: подготовить публикацию двух пакетов в npm"
status: done
size: M
area: tooling
priority: 2
blocked_by:
  - LT-122
owner: codex
stage: ""
source: LT-091
created: 2026-12-04
updated: 2026-12-05
closed: 2026-12-05
---

## Что и зачем

Без публикации кнопка быстрого старта для внешнего разработчика останется ссылкой на сборку tarball. В текущем репозитории есть starter CI, а npm-publish ещё не принимает эти два пакета.

## Приёмка

- [x] Реестр и workflow включают `@letar/nx` и `create-letar` в этом порядке, с синхронной версией и тегами `nx-starter-v<V>` и `create-letar-v<V>`. Цепочка форм сохраняется.
- [x] Preflight проверяет точное имя из реестра, а не произвольное unscoped имя, сборку, содержимое архива, публичные зависимости и lock. Есть dry run обоих пакетов и актуальный smoke двух профилей из tarball.
- [x] Выделены требования owner к scoped/unscoped package, npm trusted publishing/OIDC и dist-tag `next`. Инструкция разделяет dry run, первое право на публикацию и последующее продвижение в `latest`.
- [x] Результат — reviewable коммит и артефакты dry run. Ни тег на origin, ни фактическая публикация из этой задачи не требуются.

## План

1. Изучи `scripts/data/npm-published-packages.json`, `scripts/npm-release-preflight.mjs`, `.github/workflows/{publish-npm,starter-ci}.yml` и `.claude/docs/npm-publish-from-monorepo.md`. Проверь все проверки, где сейчас подразумевается `@letar/*`.
2. Подключи ограниченный allowlist и готовые package targets вместо отдельного пайплайна. Проверь ordering в тестах и состав npm tarballs на обоих пакетах.
3. Передай dry-run результаты в LT-102. Область изменений — release metadata/CI и проверки. Владелец согласует фактический push/теги/npm-выпуск в LT-102.

## Журнал

## Итог

Подготовлен выпуск `@letar/nx` и `create-letar` 0.3.0. Preflight собирает и проверяет точные архивы. CI использует эти же архивы для установки и сверяет SHA-256 перед публикацией по тегу. Dry run обоих архивов подтвердил канал next. На Windows из проверенных архивов пройдены создание, сборка, HTTP для двух профилей, миграции и обновление с сохранением данных. Дополнительно пройдены 47 тестов скриптов выпуска и проверки Nx обоих пакетов.

Локальные доказательства в .claude/artifacts/lt135. Первую публикацию, OIDC и перевод в стабильный канал отслеживает LT-102.
Архивы обоих пакетов 0.3.0 прошли preflight, npm dry run и внешний smoke с PostgreSQL
