# Changelog

## 0.4.2

- Исправлена команда установки в README. Удалён несуществующий тег `@beta`.

## 0.4.1

- Подготовка к публикации в npm: `publishConfig.tag` — `next`. Код пакета не менялся.

## 0.4.0

- `useZenStackRelations(schema, formSchema, { overrides?, exclude?, clientOptions? })` в `@letar/forms-query/zenstack` —
  `relations` для `RelationFieldProvider` из самой form-схемы: поля с `fieldProps.relation` → `useFindMany` модели из
  схемы ZenStack. Вместо ручного адаптера на каждую модель. Один справочник у нескольких полей грузится один раз, поля с
  ключом реестра `createForm` пропускаются, отсутствующая в схеме модель — исключение со списком моделей.
- `collectRelations(formSchema)` — сбор справочников из form-схемы без ZenStack и TanStack Query.
- Типы `ZenStackSchema`, `ZenStackClientOptions`, `ZenStackRelationConfig`, `ZenStackRelationOverride`,
  `ZenStackRelationQueryResult`, `UseZenStackRelationsOptions`.
- Собранный пакет теперь несёт код обхода схемы из `@letar/forms-core/schema` (вбандливается, ~15 КБ общего чанка).

## 0.3.0

- `fromSearchQuery` и `fromSelectedQuery` вызывают хук третьим аргументом `deps` — значения родителей зависимого поля.
- `useLoaderQuery` кладёт `deps` в ключ запроса: `[...key, deps, search]`. ⚠️ Ключ запроса изменился — кэш прежних
  ключей не используется.
- `useInvalidateAfter` принимает функцию `(ctx) => keys` — инвалидировать только список нужного родителя.
- Готовность зависимого поля (`depsReady`) совпадает с готовностью адаптера: запрос при пустом родителе не уходит.

## 0.2.0

- `useZenStackOptions(result, map)` в `@letar/forms-query/zenstack` — `useQueryOptions` для чтений ZenStack: строки
  `$optimistic` (временные записи `optimisticUpdate: true`, с чужим id) получают `pending` — видны, но не выбираются.
- `useQueryOptions(result, map, { isPending })` — общий способ пометить неподтверждённые строки.
- `QueryOption.pending`.

## 0.1.0

Первый выпуск. Адаптеры TanStack Query для `Field.Select` и `Field.Combobox` из `@letar/forms` и
`@letar/forms-shadcn`:

- `fromSearchQuery` — готовый `useQuery` для Combobox (`enabled` по `minChars`, `placeholderData: keepPreviousData`);
- `fromSelectedQuery` — готовый `useSelected` (`enabled` по непустому значению);
- `useQueryOptions` — результат запроса → `options` и `loading` для Select/Combobox со статичными опциями;
- `useLoaderQuery` — промис-загрузчик (`loadOptions`) с кэшем и ключом запроса;
- `useInvalidateAfter` — обёртка `onCreate`/`onUpdate`: инвалидация и рефетч до возврата опции полю;
- `@letar/forms-query/zenstack` — `useInvalidateModels` для мутаций мимо хуков ZenStack.
