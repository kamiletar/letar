# Стиль кода

Этот документ описывает стандарты кодирования для всех проектов в монорепозитории.

## dprint настройки (форматирование)

- **Кавычки:** Одинарные (`'`) вместо двойных
- **Точки с запятой:** БЕЗ точек с запятой в конце строк
- **Отступ:** 2 пробела (не табы)
- **Макс. длина строки:** 120 символов
- **Trailing comma:** только в ES5 (массивы, объекты)
- **Скобки в стрелочных функциях:** всегда `(x) =>` не `x =>`
- **Конец строки:** LF (Unix-style)

### ⚠️ dprint не приводит JSON к одному виду — он сохраняет тот, что был

Плагин JSON решает судьбу массива по исходнику: массив, записанный в одну строку, останется
однострочным (пока влезает в 120 символов), а развёрнутый на несколько строк — останется
многострочным. Оба варианта для `dprint check` одинаково валидны.

Отсюда ловушка при **скриптовой правке JSON**. Правка вида
`JSON.parse` → изменить → `JSON.stringify(obj, null, 2)` переписывает файл целиком: все
однострочные массивы разворачиваются. Файл остаётся валидным, `dprint fmt` его не трогает,
`nx typecheck` зелёный — но diff вместо двух строк показывает сотню и зашумляет `git blame`.

Прецедент: добавление одной записи в `compilerOptions.paths` шести приложений дало diff
54–120 строк на файл (2026-08-04, коммиты `e7a4f8cc` и `525ef26c`).

**Правило:** правишь JSON скриптом — вставляй строки в текст (по якорю-соседу), а не
пересобирай файл через `JSON.stringify`. Если всё же пересобрал — сверь `git diff --stat`
с ожидаемым размером правки до коммита.

## ESLint правила

- **`@typescript-eslint/consistent-type-imports`**: использовать `import type` для типов
- **`@typescript-eslint/no-unused-vars`**: неиспользуемые переменные с `_` в начале игнорируются
- **`no-console`**: разрешены только `console.warn` и `console.error`
- **`curly`**: всегда использовать фигурные скобки в if/else/for/while
- **`eqeqeq`**: всегда `===` вместо `==` (кроме сравнения с null)
- **`prefer-const`**: использовать const где возможно
- **`no-var`**: не использовать var

### ✅ `curly` + dprint — закрыто, скобки ставит форматтер сам

`curly: ['error', 'all']` требует скобки всегда. До 2026-08-09 это конфликтовало с dprint
(`useBraces: "whenNotSingleLine"` по умолчанию снимал скобки у однострочных `if`, `eslint --fix`
ставил их обратно — инструменты гоняли код по кругу). Раньше это выглядело так:

<!-- dprint-ignore -->
```ts
if (!header) return undefined // ← curly: error

// eslint --fix даёт:
if (!header) {
  return undefined
} // но в одну строку: `if (!header) {return undefined}`

// bunx dprint fmt возвращает обратно:
if (!header) return undefined // ← снова curly: error
```

**Фикс:** `"useBraces": "always"` в корневом `dprint.json` (2026-08-09), пропагирован во все 12
приватных submodule со своим `dprint.json` (2026-08-12, §20 `PLAN-INFRA.md`). Писать скобки
руками больше не нужно — `bunx dprint fmt` расставляет их сам и больше не снимает:

```ts
if (!header) {
  return undefined
}
```

Прецедент: `libs/image-upload/src/server/serve-uploads.ts` приехал в монорепо (коммит `e7a4f8cc`)
с восемью однострочными `if`/`for-of` — `nx lint image-upload` был красный, а `--fix` +
`nx dprint image-upload` его не чинили.

## Язык комментариев

- Все комментарии в коде пишутся на **русском языке**

## Пример правильного кода

```typescript
import type { User } from '@/types'
import { useState } from 'react'

const MyComponent = ({ user }: { user: User }) => {
  const [count, setCount] = useState(0)

  if (count > 0) {
    console.error('Count is positive')
  }

  return <div>{user.name}</div>
}
```

## Автоформатирование

Для автоматического форматирования используй команду:

```bash
nx run-many -t format --projects=<app-name>
```

## Проверка стиля

Линтинг и проверка типов:

```bash
# Линтинг
nx lint <app-name>

# Проверка типов (используй tsgo - быстрее!)
nx typecheck:tsgo <app-name>
```

⚠️ **`typecheck:tsgo` не эквивалентен полному `tsc`**, который реально гоняет `next build` (прод-сборка
на сервере при деплое). Расхождение подтверждено на практике (2026-07-18, driving-school): `tsgo` не
поймал ошибку в exhaustive `Record<AuditAction, string>` (не все значения enum покрыты) и в
ZenStack-типизации `payload` Json-поля — обе ошибки прошли `typecheck:tsgo` зелёным, но уронили
`next build` при деплое (даунтайма не было — деплой упал до сборки Docker-образа, но потратил цикл
BlackCove). **Перед деплой-запросом**, если менялся код рядом с exhaustive union-типами
(`Record<SomeEnum, X>`) или Json-полями ZenStack-моделей — дополнительно прогони полный `nx typecheck
<app-name>` (без `:tsgo`), не полагайся только на `tsgo`.

## Обработка варнингов

Если варнинг линта нельзя исправить - подави его комментарием:

```typescript
// eslint-disable-next-line <rule-name>
const problematicCode = ...
```

⚠️ **ВАЖНО:** Подавляй варнинги только когда это действительно необходимо, чтобы не засорять вывод линта.
