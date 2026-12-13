# Offline Support

Компоненты и хуки для работы с формами в оффлайн режиме с очередью синхронизации.

## Маршрутизация очереди

Назначайте разным операциям отдельные `actionType`. В сборке с FM-044 форма отчёта пропускает заказы
без изменения счётчика попыток. Для отправки заказа откройте форму с его типом при доступной сети.
Формы без `offline` не обрабатывают очередь. `useOfflineForm().pendingCount` относится к своему типу,
а `useSyncQueue().pendingCount` и `queueLength` охватывают общую очередь. Вызов
`processQueue(handler)` без второго аргумента по-прежнему передаёт обработчику все ожидающие типы.
Для выборочной отправки используйте `processQueue(handler, 'CREATE_ORDER')`.

В npm 3.1.1 не смешивайте операции на одном origin. Другая форма может удалить запись без отправки.
Защита от параллельной отправки в исправленной сборке действует в пределах экземпляра очереди.
Для нескольких вкладок и повторов сетевых запросов предусмотрите идемпотентность на сервере.

## Обзор

```tsx
import { Form } from '@letar/forms'
<Form initialValue={data} onSubmit={handleSubmit}>
  {/* Показывается когда браузер оффлайн */}
  <Form.OfflineIndicator />

  <Form.Field.String name="title" />
  <Form.Button.Submit>Сохранить</Form.Button.Submit>
</Form>
```

---

## Form.OfflineIndicator

Автоматически отображается когда браузер теряет соединение:

```tsx
<Form.OfflineIndicator
  label="Нет связи" // Текст (по умолчанию: "Оффлайн режим")
  colorPalette="red" // Цвет (по умолчанию: "orange")
  variant="solid" // Вариант Badge
/>
```

---

## Form.SyncStatus

Индикатор статуса синхронизации очереди (можно использовать вне формы):

```tsx
import { FormSyncStatus } from '@letar/forms/offline' // В layout или header
<FormSyncStatus
  showWhenEmpty={false} // Показывать когда очередь пуста
  syncingLabel="Синхронизация..." // Текст при синхронизации
  pendingLabel={(count) => `Ожидает: ${count}`} // Текст с очередью
  syncedLabel="Всё синхронизировано" // Текст когда синхронизировано
/>
```

**Состояния:**

- 🔄 Spinner — синхронизация в процессе
- 🕐 Оранжевый — есть ожидающие действия
- ✅ Зелёный — всё синхронизировано

---

## Хуки для оффлайн

```typescript
import { useOfflineStatus, useSyncQueue } from '@letar/forms/offline'

// Проверка статуса сети
const isOffline = useOfflineStatus()

// Работа с очередью синхронизации
const { pendingCount, isProcessing } = useSyncQueue()
```

---

## Form с offline prop

Интеграция оффлайн-режима напрямую в Form:

```tsx
<Form
  initialValue={data}
  offline={{
    actionType: 'UPDATE_PROFILE',
    storageKey: 'profile-sync-queue', // опционально
    onQueued: () => toaster.info('Сохранено локально'),
    onSynced: () => toaster.success('Синхронизировано'),
    onSyncError: (error) => toaster.error(error),
  }}
  onSubmit={handleSubmit}
>
  <Form.Field.String name="name" />
  <Form.OfflineIndicator />
  <Form.Button.Submit />
</Form>
```

---

## useOfflineForm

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

## Интеграция с persist

Объединение оффлайн и localStorage persistence:

```tsx
<Form
  initialValue={data}
  persist={{ key: 'profile-draft', ttl: 24 * 60 * 60 * 1000 }}
  offline={{ actionType: 'UPDATE_PROFILE' }}
  onSubmit={handleSubmit}
>
  {/* Черновик сохраняется при вводе */}
  {/* При submit оффлайн — добавляется в очередь */}
  {/* При успешной синхронизации — черновик удаляется */}
</Form>
```

---

## Формы с чувствительными полями

Очередь лежит в IndexedDB открытым текстом, поэтому форма с чувствительными полями (секрет
`Form.Field.EditIntent`, любое поле в реестре `SensitiveFieldsProvider`) **без сети не ставится в очередь**.
Проверка идёт по тому же реестру, что и фильтр черновика (`omitAtPaths`).

Что происходит при отправке без сети:

- в очередь ничего не попадает, `onSubmit` не вызывается;
- `Form` вызывает `middleware.onError` с `OfflineSensitiveFieldsError` и `offline.onSyncError(message, 'sensitive-fields-offline')`;
- форма не сбрасывается и не считается отправленной (`afterSuccess` не вызывается), исключение дальше не бросается;
- текст отказа переводится: ключ `formOffline.sensitiveFieldsOffline` в `FormI18nProvider`, встроенные ru/en.

```tsx
import { OfflineSensitiveFieldsError } from '@letar/forms'

<Form
  offline={{ actionType: 'FORM_SUBMIT', onSyncError: (message, code) => toaster.error({ title: message }) }}
  middleware={{ onError: (e) => e instanceof OfflineSensitiveFieldsError && showOnlineOnlyHint() }}
>
```

Различайте отказ по `code === 'sensitive-fields-offline'` или `instanceof`, а не по тексту. Для `useOfflineForm`
напрямую флаг передаёт вызывающий: `hasSensitiveFields: true`, результат — `errorCode: 'sensitive-fields-offline'`.

---

## Типы действий

Настраиваемые типы синхронизации:

```tsx
// В библиотеке — базовые типы
type BaseSyncActionType = 'FORM_SUBMIT' | 'FORM_UPDATE' | 'FORM_DELETE'

// В приложении — расширение
declare module '@letar/forms/offline' {
  interface SyncActionTypeRegistry {
    BOOK_LESSON: true
    UPDATE_PROFILE: true
  }
}

type SyncActionType = BaseSyncActionType | keyof SyncActionTypeRegistry
```

---

## Связанные документы

- [README.md](../README.md) — обзор библиотеки
- [form-level.md](./form-level.md) — Form-level компоненты
- [/.claude/docs/pwa-offline.md](../../../.claude/docs/pwa-offline.md) — PWA и оффлайн паттерны
