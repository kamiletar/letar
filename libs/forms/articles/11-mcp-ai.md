# MCP: как дать AI контекст для работы с формами

> **Уровень сложности:** Средний

**TL;DR:**

- MCP-сервер `@letar/form-mcp` даёт AI полный контекст о 50+ полях, паттернах и директивах — одна строка конфига
- 6 инструментов: list_fields, get_field_props, get_field_example, get_form_pattern, get_directives, generate_form
- Ассистент видит каталог полей, например Phone, Combobox и Currency, и получает примеры `.meta()`

**Кому полезно:**

- Junior: понять что такое MCP и как AI-ассистент может знать про вашу библиотеку
- Middle: подключить MCP к Claude Code или Cursor и запрашивать шаблоны форм
- Senior: оценить архитектуру MCP-сервера как живой документации и стратегию AI-first DX

---

> Одиннадцатая статья из цикла «@letar/forms — от боли к декларативным формам». Как мы дали AI-ассистентам полный контекст о библиотеке через Model Context Protocol — и как ассистент получает справку о полях.

---

## Проблема: AI не знает вашу библиотеку

Вы спрашиваете Claude Code: «Создай форму для продукта с ценой, рейтингом и загрузкой фото».

Без контекста ассистент может выбрать другую библиотеку и вручную собрать поля и валидацию. Он не знает, что у вас есть `Form.Field.Currency`, `Form.Field.Rating`, `Form.Field.FileUpload` и что всё можно описать в Zod `.meta()`.

---

## Решение: MCP-сервер @letar/form-mcp

[Model Context Protocol](https://modelcontextprotocol.io/) — стандарт Anthropic для подключения AI-ассистентов к внешним инструментам. Мы создали MCP-сервер, который даёт ассистенту справку о полях и примеры. Для Claude Code сохраните этот JSON в проектном `.mcp.json`.

```json
{
  "mcpServers": {
    "form-mcp": {
      "command": "npx",
      "args": [
        "-y",
        "@letar/form-mcp"
      ]
    }
  }
}
```

Одна строка конфига — и AI знает про все 50+ полей, паттерны форм, `@meta("form.*", value)` директивы.

---

## 6 инструментов MCP

Ниже сокращённые записи вызовов MCP и ответов сервера. Примеры ответов содержат заготовки, которые нужно адаптировать к приложению.

### 1. list_fields — каталог полей

AI запрашивает список всех доступных полей, фильтруя по категории:

```text
AI → list_fields({ category: "select" })
← Select, Combobox, RadioGroup, SegmentedGroup и другие поля категории
```

### 2. get_field_props — детали конкретного поля

```text
AI → get_field_props({ fieldType: "Currency" })
← name: Currency, fullName: Form.Field.Currency, category: number
```

### 3. get_field_example — готовый код

```text
AI → get_field_example({ fieldType: "FileUpload", variant: "in-form" })
← фрагмент с Form.Field.FileUpload
```

### 4. get_form_pattern — паттерны форм

```text
AI → get_form_pattern({ pattern: "crud-create" })
← шаблон CRUD-формы
```

Доступные паттерны: `crud-create`, `crud-edit`, `multi-step`, `offline`, `i18n`, `from-schema`, `declarative`, `server-action`.

### 5. get_directives — `@meta("form.*", value)` директивы

```text
AI → get_directives({ directive: "@form.fieldType" })
← фрагмент справки: @meta("form.fieldType", "tags")
```

Поле `example` — единственный синтаксис директивы (`@meta`, с Фазы 4 zenstack-form-plugin
v4.0.0 legacy doc-комментарий `/// @form.*` убран из парсера полностью). Параметр `directive`
принимает как короткое имя (`fieldType`), так и полное (`@form.fieldType`) — это lookup-ключ
инструмента, не сама директива в schema.zmodel.

### 6. generate_form — генерация кода

```text
AI → generate_form({ fields: [{ name: "email", type: "String", label: "Email" }] })
← заготовка React-компонента и Zod-схемы
```

---

> **Совместимость версий.** Ответ `generate_form` в `@letar/form-mcp@2.7.0` для запроса выше не компилируется с `@letar/forms@3.1.1`. В нём отсутствует импорт `Form`, а `useAppForm` не принимает параметр `schema`. Для публикации используйте проверенный вариант ниже. Он передаёт схему компоненту `Form`.

## Демо: от описания до формы

**Вы:** «Создай форму для контакта: имя, телефон, email, город с автоподсказками, сообщение до 1000 символов»

После проверки и доработки получился компонент `ContactForm.tsx` для локальной проверки. Чтобы отправлять данные, подключите свой обработчик `onSubmit`.

```tsx
'use client'

import { ChakraProvider, defaultSystem, Stack } from '@chakra-ui/react'
import { Form, FormI18nProvider } from '@letar/forms'
import { useState } from 'react'
import { z } from 'zod/v4'

const ContactSchema = z.object({
  name: z.string().min(2, 'Введите хотя бы два символа').meta({ ui: { title: 'Имя' } }),
  phone: z.string().meta({ ui: { title: 'Телефон' } }),
  email: z.email('Проверьте адрес электронной почты').meta({ ui: { title: 'Электронная почта' } }),
  city: z.string().meta({ ui: { title: 'Город' } }),
  message: z.string().min(1, 'Введите сообщение').max(1000, 'Максимум 1000 символов').meta({
    ui: { title: 'Сообщение' },
  }),
})

const cities = [
  { value: 'kazan', label: 'Казань' },
  { value: 'moscow', label: 'Москва' },
  { value: 'spb', label: 'Санкт-Петербург' },
]

export function ContactForm() {
  const [submitted, setSubmitted] = useState(false)
  return (
    <ChakraProvider value={defaultSystem}>
      <FormI18nProvider locale="ru">
        <Form
          schema={ContactSchema}
          initialValue={{ name: '', phone: '', email: '', city: '', message: '' }}
          onSubmit={async () => setSubmitted(true)}
        >
          <Stack gap="4">
            <Form.Field.String name="name" />
            <Form.Field.Phone name="phone" />
            <Form.Field.String name="email" />
            <Form.Field.Combobox name="city" options={cities} />
            <Form.Field.Textarea name="message" />
            <Form.Button.Submit>Отправить</Form.Button.Submit>
            <output>{submitted ? 'Форма прошла проверку' : ''}</output>
          </Stack>
        </Form>
      </FormI18nProvider>
    </ChakraProvider>
  )
}
```

AI знал:

- `Form.Field.Phone` — для телефона (не `<input type="tel">`)
- `Form.Field.Combobox` — поиск города по локальному списку
- `.max(1000)` ограничивает длину сообщения. `Form.Field.Textarea` задаёт многострочный ввод
- Правильный паттерн `.meta({ ui })` для метаданных

Без MCP он бы написал 50+ строк с ручными `<FormControl>`, `<FormLabel>`, `<Input>`.

---

## Зачем библиотеке нужен AI-интерфейс

### 1. Developer Productivity

Ассистент может запросить каталог полей и подобрать пример под задачу.

### 2. Onboarding

Новый разработчик в команде: «Как создать мультистеп форму?» → AI показывает готовый паттерн из `get_form_pattern("multi-step")`.

### 3. Консистентность

Команда может использовать один набор примеров для ревью сгенерированных форм.

### 4. Документация как код

MCP-сервер — это живая документация. Обновили библиотеку → обновили MCP → AI сразу знает про новые поля и паттерны.

---

## Как это устроено

```text
libs/form-mcp/
├── src/
│   ├── cli.ts       # запуск MCP-сервера через stdio
│   ├── index.ts     # регистрация инструментов, ресурсов и промптов
│   └── data/       # загрузка документации и реестры
├── package.json
└── README.md
```

Выше сокращённое дерево исходников. Сервер читает документацию по полям и возвращает сведения о них в ответах MCP.

---

## Подключение

### Claude Code

Добавьте конфигурацию в `.mcp.json` в корне проекта. [Настройка MCP в Claude Code](https://code.claude.com/docs/en/mcp).

```json
{
  "mcpServers": {
    "form-mcp": {
      "command": "npx",
      "args": [
        "-y",
        "@letar/form-mcp"
      ]
    }
  }
}
```

### Cursor / VS Code

Сохраните конфигурацию для своего редактора. [Настройка MCP в Cursor](https://cursor.com/docs/context/mcp), [настройка MCP в VS Code](https://code.visualstudio.com/docs/agents/reference/mcp-configuration).

`.cursor/mcp.json`

```json
{
  "mcpServers": {
    "form-mcp": {
      "command": "npx",
      "args": [
        "-y",
        "@letar/form-mcp"
      ]
    }
  }
}
```

`.vscode/mcp.json`

```json
{
  "servers": {
    "form-mcp": {
      "type": "stdio",
      "command": "npx",
      "args": [
        "-y",
        "@letar/form-mcp"
      ]
    }
  }
}
```

Работает с любым MCP-совместимым AI-ассистентом.

---

## Итоги

| Инструмент          | Что делает                                      |
| ------------------- | ----------------------------------------------- |
| `list_fields`       | Каталог всех полей (с фильтрами)                |
| `get_field_props`   | Детали и пропсы конкретного поля                |
| `get_field_example` | Готовый код с примером                          |
| `get_form_pattern`  | Шаблоны: CRUD, мультистеп, offline, i18n        |
| `get_directives`    | `@meta("form.*", value)` директивы для ZenStack |
| `generate_form`     | Генерация кода формы по описанию                |

MCP позволяет ассистенту сверять предложенный код со справкой библиотеки.

---

## Ссылки

- **Документация:** [forms.letar.best](https://forms.letar.best)
- **Примеры:** [forms-example.letar.best](https://forms-example.letar.best)
- **GitHub:** [github.com/kamiletar/letar/tree/main/libs/forms](https://github.com/kamiletar/letar/tree/main/libs/forms)
- **npm MCP:** `npx @letar/form-mcp`

---

_Это одиннадцатая статья из цикла «@letar/forms — от боли к декларативным формам». [Предыдущая: i18n](10-i18n.md) | [Следующая: Analytics](13-analytics.md)._

---

**Используете ли вы AI для генерации форм?**
