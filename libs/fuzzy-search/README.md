# @letar/fuzzy-search

Оркестрация «дружелюбного к опечаткам» поиска. Библиотека не выполняет запросы к БД сама и не завязана на
конкретную ZenStack-модель — она решает, какой из выполненных вызывающей стороной запросов
показать. Устойчивость к опечаткам внутри одной раскладки и морфология словоформ уже закрыты
ZenStack `@fuzzy`/`@fullText` (pg_trgm + tsvector, Postgres-only, v3.7+) на стороне модели —
для серверного поиска библиотека добавляет коррекцию раскладки клавиатуры (RU⇄EN).

## Локальный поиск

`searchText(rows, query, row => row.title)` возвращает исходные объекты по релевантности.
Для повторных запросов к одному снимку создайте `const find = createTextSearch(rows, row => row.title)`
и вызывайте `find(query)`. При изменении данных или языка пересоберите индекс.

Каждое слово должно встретиться в тексте, порядок свободный. Регистр и различие е/ё игнорируются.
Точное название, целые слова, начала слов и подстроки получают приоритет перед исправлениями.
Раскладка исправляется по каждому слову. Для слов длиной 4–6 допускается одна операция
Дамерау — Левенштейна, 7–48 допускают две. Числа и короткие фрагменты ищутся без опечаток.
Пустой запрос сохраняет порядок. Поиск работает без сети и морфологического словаря.

## Установка

Пакет пока не опубликован в npm, в монорепо подключается через `workspace:*` (см. `.claude/rules/libs.md`).

Peer-зависимости: `react` (>=19), `@chakra-ui/react` (>=3), `@letar/forms-core` (>=0.28.0 <1) — последний нужен для `correctKeyboardLayout`/`detectLayout`.

```typescript
import { correctKeyboardLayout, orchestrateSearch } from '@letar/fuzzy-search'
import { FuzzySearchBanner } from '@letar/fuzzy-search/client'
```

## API

### `orchestrateSearch(params)`

Гоняет `runSearch(query)`; если результатов меньше `threshold.minResults` — пробует раскладку
(`correctKeyboardLayout`) и переключается на неё, только если результатов в
`threshold.correctedMultiplier` раз больше буквальных. Ноль результатов по обоим вариантам —
зовёт `suggestFallback` (подбор близких/популярных вариантов остаётся на вызывающей стороне,
это DB-специфичная логика).

```typescript
const outcome = await orchestrateSearch({
  query: userInput,
  runSearch: async (q) => {
    const items = await db.material.findMany({ where: { name: { search: q } }, take: 20 })
    const total = await db.material.count({ where: { name: { search: q } } })
    return { items, total }
  },
  suggestFallback: async () => db.material.findMany({ where: { isPopular: true }, take: 5 }),
})
```

### `correctKeyboardLayout(text)` / `detectLayout(text)`

Чистые функции без побочных эффектов — используются `orchestrateSearch` внутри, но экспортированы
отдельно на случай, если нужна только коррекция раскладки без полного оркестратора.

### `FuzzySearchBanner` (`@letar/fuzzy-search/client`)

Chakra-компонент прозрачного уведомления о подмене запроса («Показаны результаты по: X. Искать
вместо этого: Y») — тексты
принимаются пропом `labels` (уведомление должно быть человекочитаемым и локализованным), дефолт на русском — только запасной вариант.
