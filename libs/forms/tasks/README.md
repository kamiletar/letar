# Очередь задач библиотеки форм

Проект `forms`, префикс `FM`. Пакеты `libs/forms` (Chakra), `forms-core`, `forms-react`,
`forms-shadcn`, `forms-vue`, `forms-vue-shadcn`, `forms-angular`, `forms-query`, плагин
`zenstack-form-plugin` и `form-mcp`. Координатор — `forms-coordinator-dev`, исполнитель — `forms-dev`.

[Матрица полей и применений](../docs/field-inventory.md) · FM-065–096 · `bun scripts/tasks.mjs list forms --area inventory`.

## Как пользоваться

Задача — один файл `tasks/FM-NNN-slug.md` со статусом в шапке; закрытые лежат в
`tasks/done/ГГГГ-ММ/`. Список собирает команда из корня монорепо:

```bash
bun scripts/tasks.mjs next forms
```

Дальше: `show FM-NNN`, `start FM-NNN --owner forms-dev`, `note`, `done --summary`. Формат и все
команды: [tasks-per-file](/.claude/docs/tasks-per-file.md).

## Передача после аудита статей

Из корня Letar (`C:\web\letar`) с навыком `forms-dev` проходи только
**FM-044 → FM-043 → FM-045 → FM-046**. Первые три независимы, порядок отражает риск.
FM-046 требует подтверждения всех трёх исправлений на одной сборке. FM-042 уже в архиве.

1. FM-044. В `libs/forms-core/src/lib/offline/offline-service.ts` проверь отбор до
   `processQueueItem`, в `libs/forms/src/lib/offline/use-offline-form.ts` — автосинхронизацию.
   Тесты рядом в `offline-service.spec.ts` и `use-sync-queue.spec.ts`. При обработке A
   оставь B без изменения attempts. Проверь обычную форму без offline и отсутствие цикла.
2. FM-043. В `libs/forms/src/lib/declarative/form-fields/specialized/field-city.tsx`
   проверь `useCityProvider` и соседний `field-city.spec.tsx`. Без process словарь работает,
   статическая подстановка ключа и приоритет явного провайдера сохраняются.
3. FM-045. В `libs/form-mcp/src/index.ts` сверь `generateFormCode` с ContactForm
   из статьи 11. В `src/server.spec.ts` того же пакета проверь реальный ответ MCP
   с withSchema и без него, компиляцию TSX и отправку значений.
4. FM-046. Сверь повторный прогон примеров с FM-042. Прими уже полученные доказательства
   на той же сборке и восполни пробелы. Не изменяй авторский стиль статей.

Перед каждым шагом выполни `bun scripts/tasks.mjs show <ID>`. Сверь владельца, резервы
Agent Mail, зависимости и рабочее дерево. Свой doing продолжай, чужой пропусти даже
при совпадении имени агента. Для свободной ready используй
`bun scripts/tasks.mjs start <ID> --owner forms-dev` со своим именем агента.
Начни исправление с падающего теста. Запусти `nx test <проект>` для затронутых пакетов
(`@letar/forms-core`, `@letar/forms`, `@letar/form-mcp`). Выполни проверки по правилам ниже.
Команды, сборку и результат запиши через `bun scripts/tasks.mjs note <ID> "<текст>"`.
После приёмки выполни `bun scripts/tasks.mjs done <ID> --summary "<итог>"` и продолжай.

При блокере запиши причину и условие возврата, оставь задачу открытой и переходи
к следующей независимой. Закрытые пропусти. Если зависимость снята через dropped,
перед FM-046 проверь наличие её результата. После FM-046 или при отсутствии свободных
шагов покажи остаток и `bun scripts/tasks.mjs next forms`, затем остановись.
Серия завершена. 14 декабря владелец отдельно согласовал локальные версии, Tiptap и lock.
Публикация, деплой и push корня в согласование не входят.

## Текущий фокус

- **Стабильный React/Chakra выпуск:** FM-030 завершена — `forms 3.1.1` и `form-mcp 2.7.0`
  опубликованы в latest/next с provenance. PlainText (FM-032) и DirtyGuard (FM-026) приняты.
  FM-029 закрыта после проверки Installation на русском и английском языках.
- **Аудит примеров.** FM-043–046 закрыты на локальной сборке. Опубликованная 3.1.1 по-прежнему
  требует осторожности с разными типами офлайн-действий и явного провайдера City без process.
  Для выпуска сначала нужен обновлённый forms-core. Порядок проверок приведён в FM-035.
- FM-035 ждёт согласования выпуска. Локальная последовательность — core 0.32.0, forms 3.1.2, MCP 3.0.0.
  По FM-033 подпуть plain-text добавлен у восьми потребителей, gitlinks закреплены на отдельной ветке.
- **Другие адаптеры:** [матрица полей](../docs/fields.md#combobox-parity) и
  [браузерная проверка Chakra](../../../apps/form-develop-app-e2e/FIELDS.md).
  Решение D2 из FM-003 исключает Vue/Angular/shadcn из первой публичной волны;
  их паритет не блокирует выпуск шести пакетов из npm-реестра.
- FM-003 завершена: первая волна уже опубликована. Новые теги по D5 ставит владелец.

## Справка (замороженные планы)

Перенесено только живое: открытые записи «Backlog (запросы от агентов)», `- [ ]` из фаз 7–8 и
отложенное по `EditIntent`. Остальное остаётся справкой и расти не может:

- `PLAN.md` (1 МБ) и `PLAN_COMPLETED.md` — журнал и архив. Целиком не читать: `grep -n '^## '` и
  `Read` с `offset`.
- `REFACTORING_PLAN.md`, `TESTING_PLAN.md`, `NEW_COMPONENTS.md`, `MASK_ENGINE.md` — спецификации и
  справочники, не заморожены. Задачу из них берёшь по `source`.
- `CHANGELOG.md` целиком не читать: нужная запись ищется `grep`.
- Веха стартовала, а задач по ней нет — режь её на задачи через `tasks new … --source`.

## Правила

1. Нет ответа в планах и решение не твоё — `tasks new … --status blocked --blocked-by "kami: …"`
   и бери следующую задачу.
2. Не делать без слова владельца: `git push`, `npm publish`, `nx release` и теги `forms-v*`,
   `form-mcp-v*`, `forms-query-v*`, `zenstack-form-plugin-v*`, `bun install` и `bun.lock`.
3. Запрос от приложения-потребителя приходит через Agent Mail (`form-feature-request`). Сразу
   заводи задачу; свой `createForm`-код вместо запроса приложение не пишет.
4. Фича не готова без полного цикла: 6 групп документации (`docs/`, демо, form-docs, form-mcp,
   версии, CHANGELOG), перед коммитом `format`, `lint`, `typecheck:tsgo`.
5. Файл публичный: в задачах нет названий приватных приложений, доменов и реквизитов.
