# Offline-first формы: как не потерять данные при обрыве связи

> **Уровень сложности:** Сложный

**TL;DR:**

- Один проп `offline` включает сохранение в IndexedDB при отправке без сети и обработку очереди при восстановлении связи в открытой вкладке
- Три независимых механизма: `persistence` (черновики в localStorage), `offline` (очередь отправки в IndexedDB), `useFormAutosave` (серверный автосейв)
- Приложение определяет обработку конфликтов и вложений

**Кому полезно:**

- Junior: понять разницу между persistence (черновики) и offline (очередь отправки) и когда какой механизм использовать
- Middle: освоить offline prop, SyncQueue и сочетание persistence с очередью
- Senior: оценить повторную отправку, хранение вложений и серверный автосейв

---

> Девятая статья из цикла «@letar/forms — от боли к декларативным формам». Как формы сохраняют данные локально при потере связи и синхронизируются при восстановлении.

---

## Проблема: заполнил — потерял

Инструктор автошколы заполняет отчёт о занятии на планшете. 15 полей: ученик, маршрут, результаты, замечания. Нажимает «Отправить» — и видит ошибку сети. Данные потеряны. 10 минут работы в пустую.

Или другой сценарий: менеджер в поле заполняет форму заказа. Мобильный интернет нестабилен. Форма зависает на submit — непонятно, отправилось или нет.

---

## Решение: offline prop

> **Ограничение npm 3.1.1.** Запускайте примеры заказа и отчёта по отдельности, в разных профилях браузера или на разных origin. Если оставить заказ в очереди без сети, закрыть его форму и открыть форму отчёта после подключения, обработчик отчёта может удалить заказ без отправки. Этот сценарий воспроизведён в Chromium. До исправления используйте встроенную очередь только для одного типа действий на origin.

Фрагмент: импортируйте `Form`, передайте `LessonReportSchema`, начальные значения `data`, варианты маршрутов `routes` в формате `{ value, label }`, обработчик `saveLessonReport` и уведомления `toast` приложения. Схема содержит поля `studentName`, `route`, `result`, `notes`.

```tsx
<Form
  schema={LessonReportSchema}
  initialValue={data}
  onSubmit={saveLessonReport}
  offline={{
    actionType: 'SAVE_LESSON_REPORT',
    onQueued: () => toast.info('Сохранено локально. Отправится при восстановлении связи.'),
    onSyncError: (error) => toast.error(`Ошибка синхронизации: ${error}`),
  }}
>
  <Form.OfflineIndicator />
  <Form.Field.String name="studentName" />
  <Form.Field.Select name="route" options={routes} />
  <Form.Field.Rating name="result" />
  <Form.Field.Textarea name="notes" />
  <Form.Button.Submit>Сохранить отчёт</Form.Button.Submit>
</Form>
```

Что происходит:

1. **Онлайн**: форма отправляется как обычно через `onSubmit`
2. **Оффлайн**: данные сохраняются в IndexedDB + ставятся в очередь
3. **Восстановление**: смонтированная форма пытается отправить ожидающие записи с тем же типом действия
4. `OfflineIndicator` показывает отсутствие сети

---

## Как это работает

### Архитектура

Схема работы подписки в открытой вкладке.

```text
Без сети → постановка данных в очередь IndexedDB
В сети → вызов onSubmit
Сеть вернулась, форма открыта → обработка ожидающих записей
Успех → запись удаляется; ошибки → счётчик попыток увеличивается
```

### IndexedDB: локальное хранилище

При отправке без сети в очередь попадает запись такого вида.

Пример записи с реальными полями типа `SyncQueueItem`.

```typescript
import type { SyncQueueItem } from '@letar/forms/offline'

const item: SyncQueueItem = {
  id: 'example-id',
  action: { type: 'SAVE_LESSON_REPORT', payload: { route: 'route-3', result: 5 } },
  status: 'PENDING',
  createdAt: Date.now(),
  attempts: 0,
  maxAttempts: 3,
}
```

### SyncQueue: очередь синхронизации

Фрагмент для отдельного экрана ручной отправки однородной очереди. Передайте `sendReport`, который валидирует данные и отправляет их на сервер; не запускайте обработчик одновременно со встроенным обработчиком формы.

```tsx
import { useOfflineStatus, useSyncQueue } from '@letar/forms/offline'

function RetryReports({ sendReport }: { sendReport: (payload: Record<string, unknown>) => Promise<void> }) {
  const offline = useOfflineStatus()
  const { pendingCount, isProcessing, processQueue } = useSyncQueue()

  return (
    <button
      type="button"
      disabled={offline || isProcessing || pendingCount === 0}
      onClick={() =>
        void processQueue(async ({ type, payload }) => {
          if (type !== 'SAVE_LESSON_REPORT') { return { success: false, error: 'Неизвестный тип отправки' } }
          await sendReport(payload)
          return { success: true }
        })}
    >
      Отправить ожидающие отчёты
    </button>
  )
}
```

При каждом прогоне очереди обрабатываются записи `PENDING`. Успешная запись удаляется. После трёх ошибок запись получает статус `FAILED`. В 3.1.1 встроенный обработчик реагирует на восстановление сети и изменение очереди, интервалы повторов он не задаёт. `onSyncError` отражает сбой непосредственной отправки или постановки в очередь, а результат повторной обработки доступен через `processQueue`.

Очередь в 3.1.1 общая для форм на одном origin. Для независимых типов действий организуйте единый прикладной обработчик, который маршрутизирует все поддерживаемые типы. Встроенный обработчик одного `actionType` считает записи других типов обработанными.

---

## OfflineIndicator: UI статуса

Фрагмент внутри `Form`.

```tsx
<Form.OfflineIndicator />
```

В сети индикатор скрыт. Без сети он показывает плашку. Для статуса очереди есть `Form.SyncStatus` и `useSyncQueue`.

---

## Persistence: сохранение черновиков

Отдельная от offline фича — автосохранение черновиков в localStorage:

Фрагмент с `Schema`, `data` и `save` из приложения. Схема содержит строковое поле `title`.

```tsx
<Form
  schema={Schema}
  initialValue={data}
  onSubmit={save}
  persistence={{
    key: 'product-draft', // Ключ в localStorage
    debounceMs: 1000, // Сохранять через 1 сек после изменения
    dialogTitle: 'Восстановить черновик товара?',
  }}
>
  <Form.Field.String name="title" />
  <Form.Button.Submit>Сохранить</Form.Button.Submit>
</Form>
```

Пользователь закрыл вкладку, вернулся — черновик на месте. После успешной отправки черновик удаляется.

### Persistence vs Offline

| Аспект    | Persistence          | Offline             |
| --------- | -------------------- | ------------------- |
| Хранилище | localStorage         | IndexedDB           |
| Когда     | При вводе (autosave) | При submit без сети |
| Цель      | Не потерять черновик | Отложить отправку   |
| Очередь   | Нет                  | Да, с retry         |

Можно комбинировать оба:

Фрагмент с той же схемой и обработчиком. Для показа уведомления подключите собственный `toast`.

```tsx
<Form
  schema={Schema}
  initialValue={data}
  onSubmit={save}
  persistence={{ key: 'order-draft' }}
  offline={{ actionType: 'CREATE_ORDER', onQueued: () => toast.info('Заказ добавлен в очередь') }}
>
  <Form.Field.String name="title" />
  <Form.Button.Submit>Создать заказ</Form.Button.Submit>
</Form>
```

---

## Реальный кейс: PWA для автошколы

Driving-school — PWA-приложение для автошкол. Инструкторы работают на планшетах, часто без стабильного интернета:

Фрагмент: импортируйте `Form` и подключите схему отчёта, обработчик `saveLessonReport` и уведомления. Храните дату как строку `YYYY-MM-DD`.

```tsx
function LessonReportForm({ lesson, students, routes }: {
  lesson: { id: string; date: string }
  students: { value: string; label: string }[]
  routes: { value: string; label: string }[]
}) {
  return (
    <Form
      schema={LessonReportSchema}
      initialValue={{
        lessonId: lesson.id,
        date: lesson.date,
        studentId: '',
        duration: 0,
        route: '',
        theory: 0,
        practice: 0,
        safety: 0,
        notes: '',
      }}
      onSubmit={saveLessonReport}
      persistence={{ key: `lesson-${lesson.id}` }}
      offline={{
        actionType: 'SAVE_LESSON_REPORT',
        onQueued: () => toast.info('Отчёт сохранён локально'),
      }}
    >
      <Form.OfflineIndicator />

      <Form.Field.Select name="studentId" options={students} />
      <Form.Field.Date name="date" />
      <Form.Field.Duration name="duration" />
      <Form.Field.Select name="route" options={routes} />

      {/* Form.Steps — подробнее в статье 5: мультистеп */}
      <Form.Steps animated>
        <Form.Steps.Step title="Оценка">
          <Form.Field.Rating name="theory" />
          <Form.Field.Rating name="practice" />
          <Form.Field.Rating name="safety" />
        </Form.Steps.Step>

        <Form.Steps.Step title="Замечания">
          <Form.Field.Textarea name="notes" />
        </Form.Steps.Step>

        <Form.Steps.Navigation prevLabel="Назад" nextLabel="Далее" submitLabel="Сохранить отчёт" />
      </Form.Steps>
    </Form>
  )
}
```

Инструктор отправляет отчёт без сети и получает уведомление «Отчёт сохранён локально». Когда сеть появляется, форма повторяет отправку, пока открыта вкладка с формой. `onSynced` в 3.1.1 относится к прямой успешной отправке. Для уведомления о повторной отправке используйте результат обработчика очереди.

---

## Edge-кейсы: конфликты, файлы и лимиты

### Конфликты при синхронизации

Пользователь заполнил форму оффлайн, а за это время запись на сервере изменилась. Что делать?

Псевдокод прикладного разрешения конфликтов.

```text
// Псевдокод серверного обработчика. Конкретный запрос зависит от хранилища.
Обновить отчёт, только если его версия равна версии редактируемого черновика.
Если обновлено 0 строк, вернуть HTTP 409 и актуальную версию отчёта.
После сравнения версий пользователь может повторить отправку с новым номером версии.
```

Разрешение конфликтов принадлежит API и интерфейсу приложения. При создании записей передавайте стабильный ключ операции, если повторная отправка может создать дубликат.

### FileUpload в offline-режиме

Файлы — особый случай. Бинарные данные больше текстовых полей на порядки:

Псевдокод отдельной обработки вложений.

```text
// Псевдокод отдельного хранилища вложений приложения.
Сохранить Blob отдельно и записать его локальный идентификатор в черновик.
После восстановления сети загрузить вложение и заменить локальный идентификатор серверным.
Отправить отчёт с серверными идентификаторами вложений.
```

Отдельное хранилище позволяет управлять квотой и повторной загрузкой каждого файла. `Form.Field.FileUpload` даёт файлы, а отправку файлов и подстановку серверных идентификаторов выполняет приложение.

### Лимиты IndexedDB

Квота зависит от браузера и origin. Доступную оценку можно получить через `navigator.storage.estimate()`. Отправленные записи удаляются при успешной обработке. Прикладной интерфейс может показать ошибки и предложить удалить отдельную запись через `removeAction(id)`.

### Мониторинг очереди

Фрагмент клиентского компонента читается из общей очереди.

```tsx
import { Text } from '@chakra-ui/react'
import { useSyncQueue } from '@letar/forms/offline'

function SyncStatus() {
  const { queue, pendingCount, isProcessing } = useSyncQueue()
  const failed = queue.filter((item) => item.status === 'FAILED').length

  return (
    <Text fontSize="sm" color="gray.500">
      В очереди: {pendingCount} | {isProcessing ? 'Синхронизация' : 'Ожидание'} | Ошибки: {failed}
    </Text>
  )
}
```

---

## Серверный автосейв

Для длинных форм (20+ полей) данные должны сохраняться на сервер автоматически, не дожидаясь submit:

Фрагмент клиентского компонента. Передайте Server Action или клиентский обработчик `publish`. Маршрут `PUT /api/products/:id/draft` создаётся в приложении.

```tsx
import { AutosaveIndicator, Form, useFormAutosave, useFormContext } from '@letar/forms'
import { z } from 'zod/v4'

const ProductSchema = z.object({ title: z.string().min(1), description: z.string(), price: z.number().min(0) })
type Product = z.infer<typeof ProductSchema>

function ProductAutosave({ productId }: { productId: string }) {
  const form = useFormContext()
  const autosave = useFormAutosave(form, {
    endpoint: '/api/products/' + encodeURIComponent(productId) + '/draft',
    method: 'PUT',
    interval: 5000,
    debounce: 1000,
  })
  return <AutosaveIndicator status={autosave.status} lastSavedAt={autosave.lastSavedAt} error={autosave.error} />
}

function EditProductForm({ productId, product, publish }: {
  productId: string
  product: Product
  publish: (value: Product) => Promise<void>
}) {
  return (
    <Form schema={ProductSchema} initialValue={product} onSubmit={publish}>
      <ProductAutosave productId={productId} />
      <Form.Field.String name="title" />
      <Form.Field.Textarea name="description" />
      <Form.Field.Currency name="price" />
      <Form.Button.Submit>Опубликовать</Form.Button.Submit>
    </Form>
  )
}
```

`useFormAutosave` принимает:

- `endpoint` — URL для POST, PUT или PATCH
- `interval` — интервал автосохранения (по умолчанию 5 секунд)
- `debounce` — минимальный интервал между запросами (по умолчанию 1 секунда)

### Form.DirtyGuard — предупреждение при уходе

Фрагмент: используйте схему со строковым полем `title`, начальное значение и обработчик приложения.

```tsx
<Form schema={Schema} initialValue={data} onSubmit={save}>
  <Form.DirtyGuard dialogTitle="У вас есть несохранённые изменения. Уйти?" />
  <Form.Field.String name="title" />
  <Form.Button.Submit>Сохранить</Form.Button.Submit>
</Form>
```

`DirtyGuard` перехватывает `beforeunload` и подходящие переходы по ссылкам, пока в форме есть несохранённые изменения. Браузер показывает собственную подсказку при закрытии вкладки.

---

## Сравнение подходов

| Функция        | `persistence`             | `offline`               | `useFormAutosave`         |
| -------------- | ------------------------- | ----------------------- | ------------------------- |
| Хранилище      | localStorage              | IndexedDB               | Сервер (API endpoint)     |
| Когда          | При каждом изменении      | При submit без сети     | По таймеру / debounce     |
| Восстановление | При перезагрузке страницы | При восстановлении сети | Не нужно (уже на сервере) |
| Для чего       | Черновики                 | Отложенная отправка     | Длинные формы (CMS)       |

---

## Итоги

| Компонент                               | Что делает                                     |
| --------------------------------------- | ---------------------------------------------- |
| `offline` prop                          | Включает offline-режим с очередью              |
| `persistence` prop                      | Автосохранение черновиков                      |
| `useFormAutosave`                       | Серверный автосейв по таймеру                  |
| `AutosaveIndicator`                     | UI-статус автосохранения                       |
| `Form.DirtyGuard`                       | Предупреждение о несохранённых данных          |
| `Form.OfflineIndicator`                 | Плашка отсутствия сети                         |
| `actionType`                            | Тип действия (для идентификации в очереди)     |
| `onQueued` / `onSynced` / `onSyncError` | Колбэки постановки в очередь и прямой отправки |

Ключевые принципы:

1. **Форма не знает про сеть** — offline/online прозрачно для пользователя
2. **Гарантия доставки** — retry с exponential backoff
3. **Persistence отдельно** — черновики ≠ offline-очередь
4. **Автосейв** — для длинных форм, где данные критичны

---

## Ссылки

- **Документация:** [forms.letar.best](https://forms.letar.best)
- **Примеры:** [forms-example.letar.best](https://forms-example.letar.best)
- **GitHub:** [github.com/kamiletar/letar/tree/main/libs/forms](https://github.com/kamiletar/letar/tree/main/libs/forms)
- **npm MCP:** `npx @letar/form-mcp`
- **Offline-формы:** [forms-example.letar.best/examples/offline](https://forms-example.letar.best/examples/offline)
- **Persistence:** [forms-example.letar.best/examples/persistence](https://forms-example.letar.best/examples/persistence)

---

_Это девятая статья из цикла «@letar/forms — от боли к декларативным формам». [Предыдущая: ZenStack pipeline](08-zenstack-pipeline.md) | [Следующая: i18n](10-i18n.md)._

---

**Как вы решаете offline-сценарии?**
