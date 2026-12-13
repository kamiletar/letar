# Где пользователи прерывают заполнение формы

> **Уровень сложности:** Простой

**TL;DR:**

- `useFormAnalytics` слушает фокус, потерю фокуса и уход со страницы. Приложение отмечает ошибку и успешное завершение явно
- Четыре готовых адаптера (Umami, Яндекс Метрика, GA4, PostHog) и возможность написать свой — получатель данных зависит от выбранного адаптера
- Dev-only `AnalyticsPanel` показывает live-метрики прямо в углу экрана во время разработки

**Кому полезно:**

- Junior: понять какие события формы важно трекать и как подключить аналитику одним хуком
- Middle: настроить воронку мультистеп-формы через адаптеры Umami/Метрика и найти проблемные поля
- Senior: оценить архитектуру адаптеров, field-level corrections tracking и сравнение с SaaS-решениями ($200+/мес)

---

> Тринадцатая статья из цикла «@letar/forms — от боли к декларативным формам». Встроенная аналитика форм — field-level трекинг, drop-off, completion rate — без коммерческих SaaS.

---

## Где искать причину

Сравните число начатых и завершённых форм за один период. Затем посмотрите, на каком поле чаще всего заканчивается ввод и какие ошибки возникают перед уходом. Последнее активное поле даёт гипотезу, которую стоит проверить с пользователями.

## Аналитика регистрации

Сохраните пример в `RegistrationForm.tsx` и выведите `<RegistrationForm showPanel />` для локальной проверки. Хук слушает события на всём документе, поэтому пример рассчитан на страницу с одной активной формой. Если подключите сохранение, вызывайте `trackComplete()` после успешного ответа.

```tsx
'use client'

import { ChakraProvider, defaultSystem, Stack } from '@chakra-ui/react'
import { Form, FormI18nProvider } from '@letar/forms'
import { AnalyticsPanel, createUmamiAdapter, useFormAnalytics } from '@letar/forms/analytics'
import { useState } from 'react'
import { z } from 'zod/v4'

const schema = z.object({
  name: z.string().min(2, 'Введите хотя бы два символа'),
  email: z.email('Проверьте адрес электронной почты'),
  password: z.string().min(8, 'Введите хотя бы восемь символов'),
  phone: z.string().min(1, 'Введите телефон'),
})
const adapters = [createUmamiAdapter()]

export function RegistrationForm({ showPanel = false }: { showPanel?: boolean }) {
  const [submitted, setSubmitted] = useState(false)
  const analytics = useFormAnalytics({ enabled: !submitted, formId: 'registration', adapters })

  return (
    <ChakraProvider value={defaultSystem}>
      <FormI18nProvider locale="ru">
        <Form
          schema={schema}
          initialValue={{ name: '', email: '', password: '', phone: '' }}
          onSubmit={async () => {
            analytics.trackComplete()
            setSubmitted(true)
          }}
          readOnly={submitted}
        >
          <Stack gap="4">
            <Form.Field.String name="name" label="Имя" />
            <Form.Field.String name="email" label="Email" />
            <Form.Field.Password name="password" label="Пароль" />
            <Form.Field.Phone name="phone" label="Телефон" />
            <Form.Button.Submit disabled={submitted}>Зарегистрироваться</Form.Button.Submit>
            <output>{submitted ? 'Форма прошла проверку' : ''}</output>
          </Stack>
        </Form>
        {showPanel && <AnalyticsPanel analytics={analytics} position="bottom-right" />}
      </FormI18nProvider>
    </ChakraProvider>
  )
}
```

---

## Что трекается

| Событие            | Данные                                       | Зачем                            |
| ------------------ | -------------------------------------------- | -------------------------------- |
| `field_focus`      | Поле, таймстамп                              | Порядок заполнения               |
| `field_blur`       | Поле, время на поле (мс)                     | Какие поля сложные               |
| `field_error`      | Поле, текст ошибки                           | Где валидация раздражает         |
| `field_correction` | Поле, счётчик возвратов                      | Какие поля приходится исправлять |
| `form_abandon`     | Последнее поле, заполнено/всего, общее время | Воронка                          |
| `form_complete`    | Общее время, время по полям                  | Успешное завершение              |

---

Хук слушает `focusin` и `focusout` на элементах с атрибутом `name`. `trackError(field, error)` вызывается вашим кодом. Передавайте в аналитику стабильный код ошибки без введённого значения. Автоматический `form_abandon` срабатывает на `beforeunload`. Его счётчики приблизительны и основаны на полях, которые получили фокус.

## Адаптеры: куда отправлять данные

Каждый пример ниже — альтернативная реализация хука. Вызовите её внутри компонента. Подключите клиентский скрипт выбранной системы, чтобы события доходили до получателя.

### Umami (наш стек)

```tsx
'use client'

import { createUmamiAdapter, useFormAnalytics } from '@letar/forms/analytics'

const adapters = [createUmamiAdapter()]

export function useRegistrationAnalytics() {
  return useFormAnalytics({ formId: 'registration', adapters })
}
```

Umami — open-source аналитика. Данные формы отправляются как custom events через `umami.track()`.

### Яндекс Метрика

```tsx
'use client'

import { createYandexMetrikaAdapter, useFormAnalytics } from '@letar/forms/analytics'

const adapters = [createYandexMetrikaAdapter(12345678)]

export function useRegistrationAnalytics() {
  return useFormAnalytics({ formId: 'registration', adapters })
}
```

Отправляет goals: `form_{formId}_field_focus`, `form_{formId}_abandon`, `form_{formId}_complete`. С параметрами визитов (lastField, filledFields, totalTimeMs).

### Google Analytics 4

```tsx
'use client'

import { createGtagAdapter, useFormAnalytics } from '@letar/forms/analytics'

const adapters = [createGtagAdapter()]

export function useRegistrationAnalytics() {
  return useFormAnalytics({ formId: 'registration', adapters })
}
```

Отправляет events: `form_field_interaction`, `form_field_error`, `form_abandon`, `form_complete`.

### PostHog

```tsx
'use client'

import { createPostHogAdapter, useFormAnalytics } from '@letar/forms/analytics'

const adapters = [createPostHogAdapter()]

export function useRegistrationAnalytics() {
  return useFormAnalytics({ formId: 'registration', adapters })
}
```

Отправляет через `posthog.capture()` с полными свойствами.

### Кастомный адаптер

Пример для браузера. Добавьте адаптер в `adapters` и реализуйте серверный маршрут `/api/form-analytics`.

```tsx
import type { AnalyticsAdapter } from '@letar/forms/analytics'

export const myAdapter: AnalyticsAdapter = {
  name: 'my-backend',
  track(event, formId) {
    const payload = event.type === 'form_complete'
      ? { ...event, fieldTimes: Object.fromEntries(event.fieldTimes) }
      : event
    navigator.sendBeacon('/api/form-analytics', JSON.stringify({ event: payload, formId }))
  },
}
```

---

## AnalyticsPanel — dev-only панель

Плавающая панель в углу экрана с live-метриками:

- **Completion** — доля отслеживаемых полей с потерей фокуса
- **Errors** — общее количество ошибок
- **Time** — время с начала заполнения
- **Top fields** — 5 полей с наибольшим временем

```tsx
import { AnalyticsPanel, useFormAnalytics } from '@letar/forms/analytics'

export function PanelExample() {
  const analytics = useFormAnalytics()
  return <AnalyticsPanel analytics={analytics} position="bottom-right" />
}
```

---

## API

В результате хука доступны `fieldAnalytics`, `completionRate`, `lastFocusedField`, `totalTimeMs`, `totalErrors` и методы `trackError()`, `trackAbandon()`, `trackComplete()`, `reset()`. Ниже конфигурация с колбэками.

```tsx
'use client'

import { useFormAnalytics } from '@letar/forms/analytics'

export function useRegistrationAnalytics() {
  return useFormAnalytics({
    enabled: true,
    formId: 'registration',
    trackCorrections: true,
    onFieldFocus: (field, timestamp) => console.debug(field, timestamp),
    onFieldBlur: (field, timestamp, durationMs) => console.debug(field, timestamp, durationMs),
    onFieldError: (field, error) => console.debug(field, error),
    onAbandon: (lastField, filled, total) => console.debug(lastField, filled, total),
    onComplete: (totalMs, fieldTimes) => console.debug(totalMs, fieldTimes),
  })
}
```

---

## Мультистеп-регистрация и воронка

Сохраните `RegistrationSteps.tsx`. В версии 3.1.1 переходы нужно отправлять из `Form.Steps.onStepChange`. Готовый адаптер Umami версии 3.1.1 не включает номера шагов в событие. Пример отправляет их напрямую через `umami.track` и использует готовый адаптер для завершения формы.

```tsx
'use client'

import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { Form, FormI18nProvider } from '@letar/forms'
import { createUmamiAdapter, useFormAnalytics } from '@letar/forms/analytics'
import { useRef, useState } from 'react'
import { z } from 'zod/v4'

const schema = z.object({
  name: z.string().min(2, 'Введите хотя бы два символа'),
  email: z.email('Проверьте адрес электронной почты'),
})
const adapter = createUmamiAdapter()
const adapters = [adapter]
const formId = 'multi-step-registration'

function trackStep(from: number, to: number) {
  const { umami } = globalThis as {
    umami?: { track: (event: string, data: Record<string, string | number>) => void }
  }
  umami?.track('form_step_change', { formId, from: from + 1, to: to + 1 })
}

export function RegistrationSteps() {
  const previousStep = useRef(0)
  const [submitted, setSubmitted] = useState(false)
  const analytics = useFormAnalytics({ enabled: !submitted, formId, adapters })

  return (
    <ChakraProvider value={defaultSystem}>
      <FormI18nProvider locale="ru">
        <Form
          schema={schema}
          initialValue={{ name: '', email: '' }}
          onSubmit={async () => {
            analytics.trackComplete()
            setSubmitted(true)
          }}
        >
          {submitted ? <output>Форма прошла проверку</output> : (
            <Form.Steps
              validateOnNext
              onStepChange={(to) => {
                const from = previousStep.current
                previousStep.current = to
                if (from !== to) {
                  trackStep(from, to)
                }
              }}
            >
              <Form.Steps.Step title="Имя">
                <Form.Field.String name="name" label="Имя" />
              </Form.Steps.Step>
              <Form.Steps.Step title="Контакты">
                <Form.Field.String name="email" label="Email" />
              </Form.Steps.Step>
              <Form.Steps.Navigation prevLabel="Назад" nextLabel="Далее" submitLabel="Отправить" />
            </Form.Steps>
          )}
        </Form>
      </FormI18nProvider>
    </ChakraProvider>
  )
}
```

Для отчёта в Umami используйте `form_step_change` и `form_form_complete`. Посчитайте долю пользователей, перешедших на следующий шаг, и долю завершивших форму.

---

## Почему встроенная аналитика лучше SaaS

| Критерий     | SaaS (Zuko, Hotjar)      | @letar/forms |
| ------------ | ------------------------ | ------------ |
| Цена         | $200+/мес                | Бесплатно    |
| Приватность  | Данные на чужих серверах | Ваши серверы |
| Интеграция   | JavaScript сниппет       | React hook   |
| Кастомизация | Ограничена               | Полная       |
| Field-level  | Да                       | Да           |
| Corrections  | Нет                      | Да           |

---

## Ссылки

- **Документация:** [forms.letar.best](https://forms.letar.best)
- **Примеры:** [forms-example.letar.best](https://forms-example.letar.best)
- **GitHub:** [github.com/kamiletar/letar/tree/main/libs/forms](https://github.com/kamiletar/letar/tree/main/libs/forms)
- **npm MCP:** `npx @letar/form-mcp`
- **Analytics:** [forms-example.letar.best/examples/analytics](https://forms-example.letar.best/examples/analytics)

---

_Это тринадцатая статья из цикла «@letar/forms — от боли к декларативным формам». [Предыдущая: MCP](11-mcp-ai.md) | [Следующая: Релиз](12-open-source.md)._

---

**Отслеживаете ли вы abandon rate форм?**
