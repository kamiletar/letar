# Form History (Undo/Redo)

Хук `useFormHistory()` и компонент `HistoryControls` для отмены/повтора изменений в формах.

## Быстрый старт

```tsx
import { Form, HistoryControls, useDeclarativeForm, useFormHistory } from '@letar/forms'

function ProductFields() {
  const { form } = useDeclarativeForm()
  const history = useFormHistory(form)

  return (
    <>
      <HistoryControls history={history} />
      <Form.Field.String name="title" />
      <Form.Field.RichText name="description" />
      <Form.Button.Submit>Сохранить</Form.Button.Submit>
    </>
  )
}

function ProductForm() {
  return (
    <Form schema={ProductSchema} onSubmit={save}>
      <ProductFields />
    </Form>
  )
}
```

Ctrl+Z / Ctrl+Y работают автоматически.

## API

### useFormHistory(form, config?)

```typescript
const history = useFormHistory(form, {
  maxHistory: 50, // Макс. снапшотов (по умолчанию 50)
  debounceMs: 500, // Задержка перед записью (по умолчанию 500мс)
  keyboard: true, // Ctrl+Z / Ctrl+Y (по умолчанию true)
  persist: false, // sessionStorage (по умолчанию false)
  persistKey: 'form-history', // Ключ для sessionStorage
  sensitivePaths: ['rows[0].password'], // Дополнительные исключения
})
```

**Возвращает:**

| Поле            | Тип              | Описание                    |
| --------------- | ---------------- | --------------------------- |
| `undo`          | `() => void`     | Отменить последнее действие |
| `redo`          | `() => void`     | Повторить отменённое        |
| `canUndo`       | `boolean`        | Есть что отменять           |
| `canRedo`       | `boolean`        | Есть что повторять          |
| `currentIndex`  | `number`         | Позиция в истории           |
| `historyLength` | `number`         | Всего снапшотов             |
| `clear`         | `() => void`     | Очистить историю            |
| `history`       | `HistoryEntry[]` | Записи для выбора версии    |

### HistoryControls

```tsx
<HistoryControls
  history={historyApi}
  showCounter // Показать "3/7" счётчик
  size="sm" // Размер кнопок: xs | sm | md
/>
```

## Как работает

1. Хук подписывается на `form.store` (TanStack Form reactive store)
2. При изменении — debounce 500ms → `structuredClone` снапшот
3. Undo/Redo применяет снапшот через `form.setFieldValue` для каждого поля
4. Изменения от undo/redo не записываются в историю (защита от рекурсии)
5. При ветвлении (undo → изменение) будущие записи обрезаются

## Сравнить с последним сохранением и восстановить поле

Храните в приложении эталон последнего успешного сохранения. Передавайте его в
`comparePath(target, savedValues)`. Результат `status: 'changed'` означает, что выбранное
значение отличается от эталона. `unchanged` означает совпадение. У обоих результатов доступны
`current` и `saved`. Сравниваются только выбранные значения. В примере ниже запись
`pickup-west` может стоять на разных позициях в форме и в эталоне.

```tsx
const target = { arrayPath: 'rows', keyField: 'id', key: 'pickup-west', path: 'country' }
const comparison = history.comparePath(target, savedValues)
const version = history.history[selectedIndex]

const currentIndex = form.state.values.rows.findIndex((row) => row.id === 'pickup-west')
if (version && currentIndex >= 0) {
  const result = await history.restorePath(target, version, {
    revalidate: [`rows[${currentIndex}].city`],
  })
  // result.status: 'restored' | 'unchanged' | 'unavailable'
}
```

Для простого поля передайте строку `'title'`, для вложенного объекта — `'address.city'`.
Для строки массива укажите путь массива, имя поля ключа и непустой строковый или числовой ключ.
Если `path` опущен, восстанавливается строка целиком. Без стабильного ключа можно предложить
восстановить значение массива целиком по его пути. Числовые индексы в строковом пути не
поддерживаются. Путь должен существовать в обеих версиях. Отсутствующий или повторяющийся ключ,
путь внутри вложенного массива без отдельной поддержки ключей и снятый снимок дают
`unavailable`. Сохраните сам `HistoryEntry`, выбранный пользователем, если интерфейс позволяет
позднее применить эту версию. Удалённая из истории запись больше недоступна.

Восстановление добавляет отдельное действие в историю и сохраняет соседние правки, даже если
они ещё ожидали записи из-за debounce. Значение записывается через `setFieldValue` без
сброса всей формы. Внутри `Form` восстановление сохраняет текущие значения зависимых полей.
Передайте их актуальные пути в `revalidate`, чтобы запустить их `onChange`-валидацию.
Если хук используется отдельно от `Form`, управление зависимостями остаётся у приложения.
UI может считать выбранное поле изменённым по сравнению с эталоном независимо от метаданных
TanStack Form. Обновляйте эталон после успешного сохранения.

История скрывает защищённую верхнюю группу сразу с обеих сторон сравнения и восстановления.
Верхние группы, содержащие `File` или `Blob`, также исключаются при записи истории. Укажите
`sensitivePaths` для полей, хранящих ссылки на загруженные файлы или их метаданные. Это нужно и
для старых записей в `sessionStorage`, где JSON уже не сохранял тип файла. При переключении
записи передавайте её собственный `persistKey` даже при `persist: false`.

Хук и этот контракт доступны из `@letar/forms` (Chakra). Для MUI, Shadcn, Vue, headless
и `@letar/forms-core` этот API не экспортируется. Локальный сценарий —
`form-develop-app/undo-redo-demo#history-compare`.

## Keyboard Shortcuts

| Комбинация                     | Действие            |
| ------------------------------ | ------------------- |
| `Ctrl+Z` / `Cmd+Z`             | Undo                |
| `Ctrl+Shift+Z` / `Cmd+Shift+Z` | Redo                |
| `Ctrl+Y`                       | Redo (альтернатива) |

Отключение: `keyboard: false`.

## Persistence

```tsx
const history = useFormHistory(form, {
  persist: true,
  persistKey: 'product-form-history',
})
```

История сохраняется в `sessionStorage` и восстанавливается при перезагрузке страницы (в рамках сессии браузера).

Внутри `Form` хук учитывает поля, зарегистрированные как чувствительные. Для автономного хука
и отдельно размонтируемых полей заранее передайте `sensitivePaths`. Начальная история становится
доступна в браузере после регистрации полей. Например, путь `rows[0].password` исключает весь
`rows`. Это сохраняет текущие данные группы при отмене изменений в соседних полях, в том числе
после перестановки строк или размонтирования поля. Исключения действуют до смены записи.
Старые снимки очищаются при чтении, а из `sessionStorage` при следующей успешной записи.
При использовании одной формы для разных записей задайте отдельный `persistKey` каждой записи.
