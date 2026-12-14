# API Reference

Хуки, контексты, типы и утилиты @letar/forms.

---

## Хуки форм

### useAppForm

Основной хук для создания формы (обёртка над TanStack Form):

```tsx
import { useAppForm } from '@letar/forms'
import { z } from 'zod/v4'

const Schema = z.object({
  email: z.email(),
  name: z.string().min(2),
})

const form = useAppForm({
  defaultValues: { email: '', name: '' },
  validators: { onChange: Schema },
  onSubmit: async ({ value }) => {
    await saveUser(value)
  },
})
```

### useFieldActions (v0.32.0+)

Императивные действия с полями:

```tsx
import { useFieldActions } from '@letar/forms'

const { value, onChange, setError, clearError } = useFieldActions('city')

const handleDetect = async () => {
  const location = await detectLocation()
  if (location.error) {
    setError(location.error)
  } else {
    onChange(location.city)
  }
}
```

---

## Хуки контекстов

```typescript
// Доступ к field API внутри кастомных компонентов
const field = useFieldContext<string>()

// Доступ к form API
const form = useFormContext()

// Контекст именования группы
const group = useFormGroup() // { originalName, name }

// Контекст именования поля
const field = useFormField() // { originalName, name }

// TanStack Form field с именованием
const ctx = useTanStackFormField() // { originalName, name, field }

// Операции с массивом
const list = useFormGroupList() // { pushValue, removeValue, ... }

// Контекст элемента массива
const item = useFormGroupListItem() // { index, remove, moveUp, moveDown, ... }
```

---

## Хуки Steps (v0.32.0+)

### useFormStepsContext

Программное управление шагами:

```tsx
import { useFormStepsContext } from '@letar/forms'

function CustomNavigation() {
  const { goToNext, goToPrev, skipToEnd, triggerSubmit, clearStepPersistence } = useFormStepsContext()

  return <Button onClick={() => skipToEnd()}>Пропустить всё</Button>
}
```

---

## i18n (v0.52.0+)

### FormI18nProvider

Провайдер для интернационализации форм:

```tsx
import { FormI18nProvider } from '@letar/forms'
import { useLocale, useTranslations } from 'next-intl'

function App({ children }) {
  const t = useTranslations('forms')
  const locale = useLocale()

  return (
    <FormI18nProvider t={t} locale={locale}>
      {children}
    </FormI18nProvider>
  )
}
```

### useFormI18n

Доступ к i18n контексту:

```tsx
import { useFormI18n } from '@letar/forms'

function CustomField() {
  const i18n = useFormI18n()

  if (i18n) {
    const label = i18n.t('Product.name.title')
    const locale = i18n.locale
  }
}
```

### getLocalizedValue

Утилита для получения локализованного значения:

```tsx
import { getLocalizedValue, useFormI18n } from '@letar/forms'

function CustomField({ label, i18nKey }) {
  const i18n = useFormI18n()
  const resolvedLabel = getLocalizedValue(i18n, i18nKey, 'title', label)
  // resolvedLabel = перевод или fallback
}
```

**Приоритет значений:**

1. Props компонента (высший)
2. i18n перевод (если FormI18nProvider есть)
3. Значение из schema meta (fallback)

---

## Хуки оффлайн

```typescript
import { useOfflineStatus, useSyncQueue } from '@letar/forms/offline'

// Проверка статуса сети
const isOffline = useOfflineStatus()

// Работа с очередью синхронизации
const { pendingCount, isProcessing } = useSyncQueue()
```

### useOfflineForm

Высокоуровневый хук для форм с оффлайн поддержкой:

```tsx
import { useOfflineForm } from '@letar/forms/offline'

const { submit, isOffline, pendingCount, isProcessing } = useOfflineForm({
  actionType: 'UPDATE_PROFILE',
  onlineSubmit: async (value) => await updateProfile(value),
  onSuccess: () => toast.success('Сохранено'),
  onQueued: () => toast.info('Сохранено локально'),
})
```

---

## Хуки relation полей

```tsx
import { useRelationFieldContext, useRelationOptions } from '@letar/forms'

function CustomCategorySelect() {
  // Получить options для конкретной модели
  const { options, isLoading, error } = useRelationOptions('Category')

  // Или полный контекст
  const context = useRelationFieldContext()
  const categoryState = context?.getState('Category')

  return <Select options={options} isLoading={isLoading} />
}
```

---

## Типы

### BaseFieldProps

Базовые пропсы для field компонентов:

```typescript
interface BaseFieldProps {
  label?: string
  placeholder?: string
  helperText?: string
  required?: boolean
  disabled?: boolean
  readOnly?: boolean
}
```

### Реэкспорты из TanStack Form

```typescript
type { FieldApi, FormApi, DeepKeys, DeepValue }
```

### ValidateOn

Режимы валидации:

```typescript
type ValidateOn = 'change' | 'blur' | 'submit' | 'mount'
```

### FormMiddleware

Перехватчики событий формы:

```typescript
interface FormMiddleware<TData> {
  beforeSubmit?: (data: TData) => TData | undefined | Promise<TData | undefined>
  afterSuccess?: (data: TData) => void
  onError?: (error: Error) => void
}
```

### FormPersistenceConfig

Конфигурация localStorage persistence:

```typescript
interface FormPersistenceConfig {
  key: string
  debounceMs?: number
  showStatus?: boolean
  ttl?: number
  dialogTitle?: string
  dialogDescription?: string
  restoreButtonText?: string
  discardButtonText?: string
  clearDraftButtonText?: string
  excludeFields?: string[]
}
```

В Chakra Form `showStatus` включает встроенное сообщение с временем подтверждённой записи
и кнопкой «Повторить». Интерфейс использует `FormI18nProvider` с ключами
`formPersistence.status.pending`, `saved`, `error`, `serialization` и `retry` под общим
префиксом. В сообщении `saved` можно использовать `{time}`.

Для собственного интерфейса импортируйте `useFormPersistence` из `@letar/forms`.
`status` принимает `idle`, `pending`, `saved` или `error`. `savedAt` может хранить время
предыдущей успешной записи. Показывайте его как подтверждение только при `saved`.
При `failure === 'storage'` вызывайте `retry()` с кнопки `type="button"`. Действие записывает
последний отфильтрованный снимок текущего ключа без вызова `onSubmit`. При
`failure === 'serialization'` требуется исправить значения, прежняя отложенная версия снята.

Очистка, смена ключа и успешная отправка снимают повтор. Обычная запись из debounce
сохраняется при `pagehide` и при размонтировании, а при `pagehide` возможна повторная
попытка после сбоя хранилища. API относится к локальному черновику Chakra. Состояние отправки
на сервер и очередь offline имеют отдельные интерфейсы.

### FormOfflineConfig

Конфигурация оффлайн режима:

```typescript
interface FormOfflineConfig {
  actionType: SyncActionType
  storageKey?: string
  onQueued?: () => void
  onSynced?: () => void
  onSyncError?: (error: string, code?: 'sensitive-fields-offline') => void
}
```

### RelationConfig

Конфигурация relation поля:

```typescript
interface RelationConfig {
  model: string
  useQuery: () => { data: any[]; isLoading: boolean; error?: Error }
  labelField: string
  valueField?: string // default: 'id'
  descriptionField?: string // вторая строка опции; или @meta("form.relation.descriptionField", "...") в схеме
  queryArgs?: { where?: object; orderBy?: object }
}
```

---

## DX хуки (v0.80.0+)

### useFormHistory

Undo/Redo для форм с keyboard shortcuts:

```typescript
import { useFormHistory } from '@letar/forms'

const { undo, redo, canUndo, canRedo, historyLength } = useFormHistory(form, {
  maxHistory: 50,
  debounceMs: 500,
  persist: false,
  sensitivePaths: ['rows[0].password'],
})
```

`comparePath(target, savedValues)` сравнивает выбранное поле с последним сохранением.
`restorePath(target, entry, { revalidate })` восстанавливает только это поле из записи истории.
Для строки массива укажите стабильный ключ. Защищённые группы исключаются из сравнения и восстановления.
См. [описание истории](./history.md#сравнить-с-последним-сохранением-и-восстановить-поле).

### useFormAnalytics

Field-level аналитика:

```typescript
import { useFormAnalytics } from '@letar/forms/analytics'

const analytics = useFormAnalytics({
  formId?: string
  adapters?: AnalyticsAdapter[]
  enabled?: boolean
  trackCorrections?: boolean
})
// → { fieldAnalytics, completionRate, totalTimeMs, totalErrors, trackError, trackAbandon, trackComplete, reset }
```

Подробнее: [analytics.md](./analytics.md)

### useFormAutosave

Автосохранение формы при изменениях:

```typescript
import { useFormAutosave } from '@letar/forms'

useFormAutosave(form, {
  onSave: async (values) => { ... }
  debounceMs?: number     // default: 1000
  enabled?: boolean       // default: true
})
```

---

## Утилиты обработки ошибок (v0.80.0+)

### mapServerErrors

Автодетект формата серверных ошибок:

```typescript
import { applyServerErrors, mapServerErrors } from '@letar/forms/server-errors'

const mapped = mapServerErrors(error) // Prisma, ZenStack, Zod flatten, custom
applyServerErrors(form, mapped) // Применяет ошибки к полям формы
```

Поддерживаемые форматы: Prisma (P2002/P2003), ZenStack policy errors, Zod flatten, `{ fieldErrors: Record<string, string> }`.

Подробнее: [server-errors.md](./server-errors.md)

---

## Утилиты сравнения

```typescript
import { deepEqual, safeStringify } from '@letar/forms'

deepEqual(a, b) // Глубокое сравнение значений
safeStringify(value) // JSON.stringify с обработкой circular refs
```

---

## Утилиты withUIMeta

```tsx
import {
  booleanMeta,
  commonMeta,
  dateMeta,
  enumMeta,
  numberMeta,
  relationMeta,
  textMeta,
  withUIMeta,
  withUIMetaDeep,
} from '@letar/forms'
```

Подробнее: [zenstack.md](./zenstack.md#withUIMeta)

---

## Команды сборки

```bash
# Сборка
nx build @letar/forms

# Линтинг
nx lint @letar/forms

# Тесты
nx test @letar/forms
```

---

## Связанные документы

- [README.md](../README.md) — обзор библиотеки
- [fields.md](./fields.md) — Field компоненты
- [form-level.md](./form-level.md) — Form-level компоненты
- [zenstack.md](./zenstack.md) — ZenStack интеграция
- [offline.md](./offline.md) — Offline Support
