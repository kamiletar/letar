---
name: zenstack-helper
description: |
  Схема БД на ZenStack v3: правка schema.zmodel, relations, политики @@allow/@@deny и полевые @allow/@deny,
  @meta("form.*") для форм, custom procedures, миграции. Загружай ДО первой правки *.zmodel и когда
  меняется версия ORM, переполняется Int, политика отказывает на записи, поле relation тихо приходит null,
  падает zenstack:generate или TS2321.
paths:
  - "**/*.zmodel"
---

# ZenStack Helper

Помощник по ZenStack schema.zmodel (v3.3.0+). Используй при работе с моделями БД, @meta("form.\*", value) директивами (единственный синтаксис с plugin v4.0.0; legacy @form.\* убран), access control policies (model-level @@allow/@@deny и field-level @allow/@deny), отношениями между моделями, custom procedures.

## Когда использовать

- Редактирование `schema.zmodel`
- Добавление @meta("form.\*", value) директив для генерации форм
- Настройка access control policies:
  - Model-level: `@@allow`/`@@deny`
  - Field-level: `@allow`/`@deny` (v3.3.0+)
- Работа с отношениями между моделями
- Custom Procedures для бизнес-логики (v3.3.0+)
- Миграции базы данных

## Воркфлоу

1. **До запуска** сравни пины и overrides в package.json, bun.lock и фактические версии
   CLI, ORM, plugin-policy и Prisma в проекте. Сверка 13.12.2026 в корне Letar дала
   ZenStack 3.10.4 и Prisma 7.10.1. Проверь провайдер и версию БД отдельно.
2. Разбери команды Nx, cwd, транзитивные dependsOn и скрипты до конца, включая
   `^build` и `db:template`. [Даже исключённый проект](/.claude/docs/nx-build-transitive-dev-db-reset.md)
   может попасть в граф. Сверь prisma.config.ts, источники env, фактические сервер, БД,
   схему, отдельную shadow DB или абсолютный путь SQLite без вывода секретов.
   **Стоп при неизвестной цели, риске reset, удаления или перезаписи данных.**
   Изолируй все пути записи на одноразовых копиях, включая shadow. Локальная БД может быть ценной.
3. Правь schema.zmodel и подключённые модели. После проверки целей выполни
   `nx zenstack:generate <app>`, изучи diff схемы Prisma, типов и форм.
   Для подписи используй `@meta("form.title", "Сумма")`, ключ `form.label` плагин Letar
   для неё не читает. При одной правке подписи и подтверждённом отсутствии DDL
   проверь сгенерированную форму без миграции. Диапазон суммы выясни отдельно.
4. Для DDL сравни исходную и новую схемы через [Prisma 7 migrate diff](https://www.prisma.io/docs/cli/v7/migrate/diff)
   с `--from-schema old.prisma --to-schema new.prisma --script`. Проверь сам SQL, включая
   потери колонок и блокировки. Если ожидалось изменение, а вывода нет, проверь config
   и логи движка. Сравнение схем не проверяет данные и drift реальной базы.
   По [правилам Letar](/.claude/rules/database.md) подготовь файл миграции, примени
   на изолированной копии со старыми строками, проверь чтение, запись и восстановление.
   [Пример Int → BigInt](reference/zenstack-v3-orm.md#целые-суммы-в-postgresql).
5. При смене ORM или прав выполни [сравнение политик](reference/access-policies.md#проверка-смены-orm)
   даже при пустом SQL diff. Применение к целевой БД — отдельный этап после проверок
   и готовности отката. В production только проверенные миграции через штатный deploy.
   `db:push` оставь для одноразового локального прототипа. Если `db:migrate` вызывает
   [migrate dev](https://www.prisma.io/docs/cli/v7/migrate/dev), он использует shadow,
   может запросить reset и применяет миграции в dev. Не подтверждай сброс.

## Критичные правила

- **НИКОГДА** не редактируй `src/generated/schema.prisma` напрямую
- **ВСЕГДА** редактируй `schema.zmodel` вместо этого
- Проверь наличие отдельного шага `prisma generate` в конкретной Nx-цели.

## Reference файлы

- `reference/form-directives.md` — @meta("form.\*", value) директивы (@letar/zenstack-form-plugin, v4.0.0+)
- `reference/access-policies.md` — @@allow/@@deny (model) + @allow/@deny (field) паттерны
- `reference/custom-procedures.md` — Custom Procedures для бизнес-логики (v3.3.0+)
- `reference/zenstack-better-auth.md` — интеграция с Better Auth Organizations (мультитенантность)
- `reference/relations.md` — паттерны связей
- `reference/generated-files.md` — структура src/generated/form-schemas/
- `reference/zenstack-v3-orm.md` — особенности ZenStack v3 ORM (включая exists API)
- `reference/advanced-modeling.md` — Mixin, Typed JSON, View, Multi-file, Polymorphism
- `reference/computed-fields.md` — вычисляемые поля на уровне БД
- `reference/tanstack-query.md` — TanStack Query хуки + zenstack-trpc

## Важно

- Используется собственный плагин `@letar/zenstack-form-plugin`, НЕ `@core/zod`
- Генерируется только `form-schemas/`, папки `zod/` нет
- При пересборке плагина: `nx build zenstack-form-plugin --skip-nx-cache`

## Чеклист перед коммитом схемы

- [ ] Model-level `@@allow` настроены; сужение прав — только `@deny` (полевой `@allow` права **добавляет**)
- [ ] Роли в `requireRole` не шире `@@allow` модели; политика по relation учитывает переставленный FK —
      три ловушки: [security.md](/.claude/rules/security.md)
- [ ] Relations и индексы на часто фильтруемых полях; нет N+1 (`include`/`select`)
- [ ] `@meta("form.*", value)` для полей форм
- [ ] Проверены генерация и diff, при изменении структуры БД — SQL, данные на копии и откат
- [ ] Zod-схемы входа — с `.strip()`
