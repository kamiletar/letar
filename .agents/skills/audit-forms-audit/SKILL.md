---
name: audit-forms-audit
description: Аудит форм @letar/forms в Letar, включая ошибки, сохранение, восстановление ввода и фильтры Form.UrlSync.
disable-model-invocation: true
---

# Forms Audit - Аудит интеграции форм

Проведи аудит соответствия форм проекта паттернам @letar/forms.

## Когда использовать

- При добавлении форм в новый проект
- После добавления новых enum'ов в schema.zmodel
- Перед релизом (проверка консистентности)
- При рефакторинге форм

## Проверка пользовательского пути

Начни с исхода операции. Дальше проверь конфигурацию по списку ниже.
Возьми синтетические данные с уникальным маркером в тестовой среде. Запиши исходные ID и значения.
Если есть только код или журнал, укажи источник каждого вывода и что ещё нужно воспроизвести.

### От ошибки к исправлению

- Сопоставь ключ `createForm({ extraFields })` с `AppForm.Field.<Имя>` и путём в схеме.
  Проверь невалидный ввод, затем допустимый ввод, который отклоняет сервер. Убедись, что ошибка
  относится к нужному полю, объясняет исправление текстом и доступна без различения цвета.
- Проверь программную связь (например, `aria-describedby` у реального контрола с ID текста ошибки)
  и объявление динамического сообщения. После отправки пройди с клавиатуры от сводки по ссылке
  до поля или проверь перевод фокуса сразу к первой ошибке. Исправь её и проверь снятие сообщения.
- В [FormActions](/libs/ui/src/lib/form-actions.tsx) основное действие идёт первым в DOM,
  на широком экране справа, на узком сверху. Проверь видимый фокус, Tab и Shift+Tab, Enter
  из однострочного поля и Space на кнопке. Убедись, что отправка не вызывает удаление,
  а вторичные кнопки не отправляют форму случайно. После отказа действия снова доступны.

### Отправка и восстановление

1. Сравни транспорт, результат действия, видимый ответ и состояние после независимого чтения.
   HTTP 200 с `{ success: false, error, field? }` означает бизнес-отказ. Тост «Сохранено»
   и сброс полей фиксируй как две проблемы — ложное подтверждение и потерю ввода.
   Проверь отсутствие новой записи или неизменность старой по исходному снимку.
2. Проследи ветки до reset, очистки черновика и перехода. В Letar проверь обработку
   `actionFailure` через `useFormServerAction.run` или `unwrapActionResult`, вывод ошибки поля
   или общей через `Form.Errors` и обработчик исключений (например, `middleware.onError`).
   В production текст неожиданного [исключения Server Action](/.claude/docs/nextjs-server-action-thrown-error-message-stripped.md)
   может скрываться. Покажи безопасное сообщение, сохрани ввод и не полагайся на текст исключения.
3. Проверь значения остальных полей до и после исправления. Если включён `persistence`,
   восстанови черновик после перезагрузки и повтори её до успеха. Сверь типы и значения,
   включая число `0` и логическое `false`. Отличай их от отсутствующего ключа.
   Проверь изоляцию по автору и записи, очистку после успеха или явного отказа от черновика.
4. Отдельно задержи ответ и дважды активируй отправку, затем смоделируй обрыв до получения ответа.
   Проверь блокировку повторной отправки и выход из ожидания. При обрыве итог неизвестен.
   До повтора сверь сервер по маркеру операции, при незавершённой записи дождись её исхода.
   Если итог нельзя узнать, не повторяй создание вслепую. Проверь защиту сервера от дублей.
5. После подтверждённого отказа исправь только ошибочное поле и повтори отправку.
   Снова прочитай данные с сервера без локального черновика и оптимистического состояния.
   Для создания нужна ровно одна новая запись с ожидаемыми значениями, для правки — тот же ID
   с изменениями без дубля. Отдельно укажи число запросов и число записей.

### Фильтры и история

Для `Form.UrlSync` выбери два фильтра с заведомо разными ID строк. После debounce сравни
значения полей, query и строки. Повтори чтение по прямой ссылке после загрузки и применения URL.
При `push` проверь возврат к предыдущему фильтру через «Назад», при `replace` текущая запись
истории заменяется. На фактическом адресе возврата снова сверь поля и данные.

Если Server Component читает `searchParams`, а новые строки видны лишь после перезагрузки,
проверь [передачу router](/.claude/docs/letar-forms-urlsync-missing-router-no-rsc-refetch.md).
Без него [UrlSync](/libs/forms/src/lib/declarative/use-form-url-sync.ts) пишет через History API.
Проверь навигацию через router или иной механизм повторного чтения и фактическую смену строк.
Один сетевой запрос или его отсутствие не доказывает результат. Для локального массива достаточно
корректного пересчёта на клиенте, требовать запрос к серверу незачем.

### Основания проверки

Сверено 13.12.2026 с `@letar/forms` 3.1.1. API, раскладка кнопок и проверка записи выше — практика Letar.
[W3C WAI User Notification](https://www.w3.org/WAI/tutorials/forms/notifications/) рекомендует
ясную обратную связь и помощь в исправлении.
[GOV.UK Error summary](https://design-system.service.gov.uk/components/error-summary/) задаёт для своей
сводки фокус, ссылки на поля и совпадающие тексты ошибок. Это пример реализации, обязательность
такой сводки для каждой формы из него не следует.

## Эталон

Начни с [README форм](/libs/forms/README.md). Если доступен приватный подмодуль, сравни с
`apps/driving-school/src/driving-school-form/`.

## Чеклист аудита

### 1. createForm конфигурация

**Проверить:** `src/<project>-form/<project>-form.tsx`

```typescript
// Правильно
export const ProjectForm = createForm({
  extraFields: { ... },      // Кастомные Field
  extraSelects: { ... },     // Select для enum'ов
  extraComboboxes: { ... },  // Async search
  extraListboxes: { ... },   // Multi-select
})
```

- [ ] Файл существует
- [ ] Используется `createForm` из `@letar/forms`
- [ ] Экспортируется через `index.ts`
- [ ] Имя формы = `<ProjectName>Form` (PascalCase)

### 2. Select компоненты для enum'ов

**Проверить:** `src/<project>-form/selects/`

Для каждого enum в `schema.zmodel`:

```typescript
// Паттерн Select компонента
import { FieldSelect, type SelectOption } from '@letar/forms'
import { enumLabels } from '../labels'

export function SelectMyEnum({ name, ...props }: Props) {
  const options: SelectOption<MyEnum>[] = allValues.map((value) => ({
    label: enumLabels[value] ?? value,
    value,
  }))
  return <FieldSelect name={name} options={options} {...props} />
}
```

- [ ] Есть Select для каждого enum используемого в формах
- [ ] Используют `FieldSelect` из `@letar/forms`
- [ ] Labels берутся из `labels.ts` (generated)
- [ ] Типизированы через `SelectOption<T>`

### 3. Labels система

**Проверить:** `src/<project>-form/labels.ts`

```typescript
// Реэкспорт generated labels
export { MyEnumLabels as myEnumLabels } from '@/generated/form-schemas/enums/MyEnum.form'
```

- [ ] Файл `labels.ts` существует
- [ ] Реэкспортирует все enum labels из generated
- [ ] В `schema.zmodel` есть doc-комментарии `/// Метка` для enum значений

### 4. Структура файлов

```
src/<project>-form/
├── <project>-form.tsx    # createForm (обязательно)
├── index.ts              # экспорт (обязательно)
├── labels.ts             # реэкспорт labels (обязательно)
├── README.md             # документация (рекомендуется)
├── selects/              # Select компоненты
│   ├── index.ts
│   └── select-*.tsx
├── comboboxes/           # Async поиск (опционально)
├── listboxes/            # Multi-select (опционально)
└── fields/               # Кастомные поля (опционально)
```

- [ ] Базовая структура соблюдена
- [ ] Все компоненты экспортируются через index.ts
- [ ] Нейминг файлов консистентен

### 5. Zod схемы

**Проверить:** `app/**/_schemas/*.schema.ts`

```typescript
// Правильно
import { MyEnumFormSchema } from '@/generated/form-schemas/enums/MyEnum.form'
import { z } from 'zod/v4'

export const FormSchema = z
  .object({
    name: z
      .string()
      .min(1)
      .meta({ ui: { title: 'Название' } }),
    type: MyEnumFormSchema, // Генерируемый enum
  })
  .strip()
```

- [ ] Импорт из `zod/v4` (не `zod`)
- [ ] `.strip()` на всех схемах форм
- [ ] UI метаданные через `.meta({ ui: {...} })`
- [ ] Enum схемы из generated

### 6. Использование в компонентах

**Проверить:** `app/**/*-form.tsx`

```typescript
// Правильно
import { ProjectForm } from '@/<project>-form'

<ProjectForm initialValue={...} onSubmit={...}>
  <ProjectForm.Field.String name="name" />
  <ProjectForm.Select.MyEnum name="type" />
  <ProjectForm.Button.Submit>Сохранить</ProjectForm.Button.Submit>
</ProjectForm>
```

- [ ] Используется проектная форма (не базовый useAppForm)
- [ ] Импорт из `@/<project>-form`
- [ ] Декларативный API через подкомпоненты

### 7. ZenStack plugin

**Проверить:** `schema.zmodel`

```zmodel
plugin formSchemas {
  provider = '@letar/zenstack-form-plugin'
  output = 'src/generated/form-schemas'
}

enum MyEnum {
  /// Значение 1
  VALUE_1
  /// Значение 2
  VALUE_2
}
```

- [ ] Plugin подключен
- [ ] Doc-комментарии `///` на значениях enum
- [ ] `nx zenstack:generate` выполнен

### 8. i18n (мультиязычные приложения)

**Проверить:** `schema.zmodel`, `messages/form-schemas/`

```zmodel
// Конфигурация плагина с i18n
plugin formSchemas {
  provider = '@letar/zenstack-form-plugin'
  output = 'src/generated/form-schemas'

  // i18n
  i18n = true
  i18nOutput = './messages/form-schemas'
  defaultLocale = 'ru'
  locales = 'ru,en'
}
```

**Генерируемые файлы:**

```
messages/form-schemas/
├── ru.json    # Переводы (defaultLocale — перезаписывается)
├── en.json    # Переводы (merge-стратегия)
└── keys.ts    # TypeScript типы
```

**Структура переводов (v2.1.0+):**

```json
{
  "Product": {
    "name": { "title": "Название", "placeholder": "Введите..." }
  },
  "validation": {
    "too_small": {
      "string": "Минимум {minimum} символов",
      "number": "Минимум {minimum}"
    },
    "invalid_format": {
      "email": "Некорректный email",
      "url": "Некорректный URL"
    }
  }
}
```

**Использование FormI18nProvider:**

```tsx
import { FormI18nProvider } from '@letar/forms'
import { useLocale, useTranslations } from 'next-intl' // setupZodErrorMap — глобальный перевод ошибок валидации
<FormI18nProvider t={useTranslations('formSchemas')} locale={useLocale()} setupZodErrorMap>
  <Form schema={Schema} initialValue={data} onSubmit={save}>
    ...
  </Form>
</FormI18nProvider>
```

- [ ] i18n включён в plugin (если приложение мультиязычное)
- [ ] Файлы переводов сгенерированы в `i18nOutput`
- [ ] `FormI18nProvider` обёртывает формы
- [ ] `setupZodErrorMap` включён для перевода ошибок валидации
- [ ] Секция `validation.*` в JSON содержит переводы ошибок
- [ ] Переводы для non-default локалей заполнены
- [ ] TypeScript keys импортируются при необходимости

## Предложение выноса паттернов

Если при аудите обнаружены повторяющиеся паттерны, которые можно вынести в `@letar/forms`:

1. **Остановись перед рефакторингом**
2. **Опиши найденный паттерн** пользователю:
   - Где встречается (файлы, компоненты)
   - Сколько раз повторяется
   - Как можно обобщить (новый Field, хелпер, HOC)
3. **Предложи варианты:**
   - Вынести в `@letar/forms` как новый компонент
   - Создать локальный shared компонент в проекте
   - Оставить как есть (если паттерн специфичен)
4. **Дождись подтверждения** перед началом работы

### Примеры выносимых паттернов

| Паттерн                                 | Куда выносить                                    |
| --------------------------------------- | ------------------------------------------------ |
| Повторяющийся Field с кастомной логикой | `Form.Field.*` или `createForm({ extraFields })` |
| Общий Select для нескольких проектов    | `@letar/forms` напрямую                          |
| Валидатор с UI feedback                 | Утилита в `form-components/utils`                |
| Layout wrapper для полей                | `Form.Group.*` или `fieldWrapper`                |

## Результат аудита

Сначала перечисли риски потери данных и ложного успеха. Для каждого замечания укажи
шаги, ожидание, наблюдение, доказательство и контроль после исправления.
Отметь непроверенное ⚠️ и неприменимое N/A.

| Проверка               | Статус      | Комментарий                  |
| ---------------------- | ----------- | ---------------------------- |
| Ошибки и клавиатура    | ✅/❌/⚠️/N/A | Поле, фокус, кнопки          |
| Отказ и восстановление | ✅/❌/⚠️/N/A | Ввод и черновик              |
| Обрыв и повтор         | ✅/❌/⚠️/N/A | ID, значения и число записей |
| UrlSync                | ✅/❌/⚠️/N/A | Адрес, строки и история      |
| createForm             | ✅/❌/⚠️     | Путь или проблема            |
| Select'ы               | ✅/❌/⚠️     | N из M enum'ов               |
| Labels                 | ✅/❌/⚠️     | ...                          |
| Структура              | ✅/❌/⚠️     | ...                          |
| Zod схемы              | ✅/❌/⚠️     | ...                          |
| Использование          | ✅/❌/⚠️     | ...                          |
| ZenStack               | ✅/❌/⚠️     | ...                          |
| i18n                   | ✅/❌/⚠️/N/A | (если мультиязычное)         |

И список действий для исправления:

1. Создать/обновить файлы
2. Добавить недостающие компоненты
3. Исправить импорты

## Документация

- [forms.md](/.claude/docs/forms.md) — паттерны форм
- [libs/forms/README.md](/libs/forms/README.md) — API библиотеки
- [driving-school-form](/apps/driving-school/src/driving-school-form/) — эталон
