# Вложенные формы в React: массивы, drag & drop и когда использовать таблицы

> **Уровень сложности:** Сложный

**TL;DR:**

- `Form.Group` создаёт контекст для вложенных объектов с автоматическими путями (`customer.address.city`) на любой глубине
- `Form.Group.List` управляет динамическими массивами (добавление и удаление), а `SortableGroupList` добавляет сортировку
- `TableEditor` — готовое решение для табличных данных с inline-редактированием, computed-колонками и footer-агрегациями

![Строка TypeScript перемещается с первого места на третье вместе с уровнем Senior](images/06-groups-arrays.gif)

[Статичный кадр](images/06-reordered.png)

**Кому полезно:**

- Junior: понять, как работать с вложенными данными в формах без ручного маппинга индексов
- Middle: освоить паттерн вложенных массивов (массив в массиве) и выбор между Group.List и TableEditor
- Senior: оценить архитектуру автоматических путей и интеграцию с @dnd-kit для drag & drop

---

> Шестая статья из цикла «@letar/forms — от боли к декларативным формам». Как работать с вложенными объектами, динамическими массивами и drag & drop сортировкой в формах.

---

## Проблема: плоские формы — это фантазия

В учебниках формы плоские: `name`, `email`, `age`. В реальности данные вложенные:

Объявление типа данных для примера.

```typescript
interface Order {
  customer: {
    name: string
    phone: string
    address: {
      city: string
      street: string
      building: string
    }
  }
  items: Array<{
    product: string
    quantity: number
    price: number
  }>
  comment: string
}
```

Три уровня вложенности + массив. Попробуйте это сделать на React Hook Form или TanStack Form «из коробки» — и вы быстро утонете в `control`, `useFieldArray`, ручном маппинге индексов.

---

## Form.Group — вложенные объекты

Фрагмент: передайте `OrderSchema`, `data` и `save` из приложения. Импортируйте `Form` из `@letar/forms`.

```tsx
<Form schema={OrderSchema} initialValue={data} onSubmit={save}>
  {/* Вложенный объект customer */}
  <Form.Group name="customer">
    <Form.Field.String name="name" /> {/* → customer.name */}
    <Form.Field.Phone name="phone" /> {/* → customer.phone */}
    {/* Ещё глубже: customer.address */}
    <Form.Group name="address">
      <Form.Field.String name="city" label="Город" /> {/* → customer.address.city */}
      <Form.Field.String name="street" /> {/* → customer.address.street */}
      <Form.Field.String name="building" />
      {/* → customer.address.building */}
    </Form.Group>
  </Form.Group>
  <Form.Field.Textarea name="comment" /> {/* → comment (корневой уровень) */}
  <Form.Button.Submit>Сохранить</Form.Button.Submit>
</Form>
```

`Form.Group` создаёт контекст с префиксом пути. Все `Form.Field.*` внутри автоматически получают полный путь. Вложенность неограниченная.

### Визуальная группировка

Фрагмент внутри группы `customer`. Импортируйте `Box` и `Heading` из `@chakra-ui/react`.

```tsx
<Box borderWidth="1px" rounded="md" p="4">
  <Heading size="sm">Адрес доставки</Heading>
  <Form.Group name="address">
    <Form.Field.String name="city" label="Город" />
    <Form.Field.String name="street" />
  </Form.Group>
</Box>
```

Для визуального оформления оберните группу в компоненты Chakra UI. `Form.Group` задаёт путь к вложенным данным.

---

## Form.Group.List — динамические массивы

Фрагмент формы заказа. Передайте массив `products` из объектов `{ value, label }` и импортируйте `HStack` и `VStack` из `@chakra-ui/react`.

```tsx
<Form schema={OrderSchema} initialValue={data} onSubmit={save}>
  <Form.Group name="customer">
    <Form.Field.String name="name" />
    <Form.Field.Phone name="phone" />
  </Form.Group>

  {/* Динамический массив items */}
  <Form.Group.List
    name="items"
    wrapper={({ children }) => (
      <VStack align="stretch">
        {children}
        <Form.Group.List.Button.Add defaultValue={{ product: '', quantity: 1, price: 0 }}>
          Добавить товар
        </Form.Group.List.Button.Add>
      </VStack>
    )}
  >
    {/* Каждый элемент массива */}
    <HStack>
      <Form.Field.Combobox name="product" options={products} />
      <Form.Field.Number name="quantity" />
      <Form.Field.Currency name="price" />
      <Form.Group.List.Button.Remove />
    </HStack>
  </Form.Group.List>

  <Form.Button.Submit>Сохранить</Form.Button.Submit>
</Form>
```

`Form.Group.List`:

- Рендерит children для **каждого** элемента массива
- Автоматически управляет индексами (`items[0].product`, `items[1].product`)
- `Button.Add` — добавляет значение, переданное через свойство `defaultValue` кнопки
- `Button.Remove` — удаляет текущий элемент

### Кастомизация шаблона элемента

Фрагмент внутри `Form`. Схема поля `phones` содержит массив объектов `{ number, type }` с `.min(1).max(5)`, а начальное значение содержит хотя бы один элемент. Подготовьте `phoneTypes` из объектов `{ value, title }` и импортируйте `HStack` и `VStack`.

```tsx
<Form.Group.List
  name="phones"
  wrapper={({ children }) => (
    <VStack align="stretch">
      {children}
      <Form.Group.List.Button.Add defaultValue={{ number: '', type: 'mobile' }}>
        Добавить телефон
      </Form.Group.List.Button.Add>
    </VStack>
  )}
>
  <HStack>
    <Form.Field.Phone name="number" />
    <Form.Field.NativeSelect name="type" options={phoneTypes} />
    <Form.Group.List.Button.Remove />
  </HStack>
</Form.Group.List>
```

Список читает ограничения количества из Zod-схемы массива. При достижении максимума добавление блокируется, при достижении минимума блокируется удаление.

---

## Drag & Drop сортировка

Для сортировки установите дополнительные зависимости.

```bash
npm install @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
```

Внутри формы используйте отдельный компонент списка.

Фрагмент внутри формы с массивом `sections` из объектов `{ title }`. Импортируйте `Form`, `HStack` и `VStack`.

```tsx
import { SortableGroupList } from '@letar/forms/sortable'

<SortableGroupList name="sections" wrapper={({ children }) => (
    <VStack align="stretch">
      {children}
      <SortableGroupList.Button.Add defaultValue={{ title: '' }}>Добавить раздел</SortableGroupList.Button.Add>
    </VStack>
  )}>
  <HStack>
    <SortableGroupList.Button.DragHandle /> {/* ≡ иконка для перетаскивания */}
    <Form.Field.String name="title" />
    <SortableGroupList.Button.Remove />
  </HStack>
</SortableGroupList>
```

В версии 3.x перетаскивание включено в `SortableGroupList`. Захватите строку за ручку и поменяйте порядок. Обычный вложенный список уроков сохраняет порядок ввода.

---

## Вложенные массивы

Массив внутри массива — вполне реальный кейс (форма расписания, конструктор курса):

Фрагмент: импортируйте `z`, `Form`, `SortableGroupList`, `Box`, `HStack` и `VStack`. Для пустой формы передайте `data = { title: '', modules: [] }` и свой обработчик `save`.

```tsx
const CourseSchema = z.object({
  title: z.string().meta({ ui: { title: 'Название курса' } }),
  modules: z.array(
    z.object({
      title: z.string().meta({ ui: { title: 'Модуль' } }),
      lessons: z.array(
        z.object({
          title: z.string().meta({ ui: { title: 'Урок' } }),
          duration: z.number().meta({ ui: { title: 'Длительность (мин)', fieldType: 'duration' } }),
        }),
      ),
    }),
  ),
})

function CourseForm() {
  return (
    <Form schema={CourseSchema} initialValue={data} onSubmit={save}>
      <Form.Field.String name="title" />

      <SortableGroupList
        name="modules"
        wrapper={({ children }) => (
          <VStack align="stretch">
            {children}
            <SortableGroupList.Button.Add defaultValue={{ title: '', lessons: [] }}>
              Добавить модуль
            </SortableGroupList.Button.Add>
          </VStack>
        )}
      >
        <Box p={4} borderWidth={1} borderRadius="md">
          <HStack>
            <SortableGroupList.Button.DragHandle />
            <Form.Field.String name="title" />
            <SortableGroupList.Button.Remove />
          </HStack>

          {/* Вложенный массив уроков */}
          <Form.Group.List
            name="lessons"
            wrapper={({ children }) => (
              <VStack align="stretch">
                {children}
                <Form.Group.List.Button.Add defaultValue={{ title: '', duration: 0 }}>
                  Добавить урок
                </Form.Group.List.Button.Add>
              </VStack>
            )}
          >
            <HStack>
              <Form.Field.String name="title" />
              <Form.Field.Duration name="duration" />
              <Form.Group.List.Button.Remove />
            </HStack>
          </Form.Group.List>
        </Box>
      </SortableGroupList>

      <Form.Button.Submit>Сохранить</Form.Button.Submit>
    </Form>
  )
}
```

Пути генерируются автоматически: `modules[0].lessons[2].title`. Валидация, ошибки, значения — всё работает на любой глубине.

---

## Валидация массивов в Zod

Фрагмент схемы. Импортируйте `z` из `zod/v4`.

```typescript
const OrderSchema = z.object({
  items: z
    .array(
      z.object({
        product: z.string().min(1, 'Выберите товар'),
        quantity: z.number().min(1, 'Минимум 1'),
        price: z.number().min(0),
      }),
    )
    .min(1, 'Добавьте хотя бы один товар') // Валидация длины массива
    .max(20, 'Максимум 20 позиций'),
})
```

Ошибки показываются:

- На уровне элемента: «Выберите товар» — у конкретного поля
- На уровне массива: «Добавьте хотя бы один товар» — на уровне пути массива, например в сводке `Form.Errors`

---

## Пример из продакшена: форма заказа

Фрагмент интеграции. Схема `CheckoutSchema` и начальное состояние `emptyOrder` должны содержать поля групп `customer` и `delivery`, массив `items` формата `{ productId: string; quantity: number }[]` и строку `comment`. Импортируйте `Form`, `SortableGroupList` и компоненты Chakra UI. Подключите обработчик `submitOrder`.

```tsx
function OrderForm({ products }: { products: { value: string; label: string }[] }) {
  return (
    <Form schema={CheckoutSchema} initialValue={emptyOrder} onSubmit={submitOrder}>
      <VStack gap={6}>
        <Heading size="sm">Покупатель</Heading>
        <Form.Group name="customer">
          <HStack>
            <Form.Field.String name="name" />
            <Form.Field.Phone name="phone" />
          </HStack>
          <Form.Field.String name="email" />
        </Form.Group>

        <Heading size="sm">Доставка</Heading>
        <Form.Group name="delivery">
          <Form.Field.String name="city" label="Город" />
          <Form.Field.String name="address" label="Адрес" />
          <Form.Field.Date name="preferredDate" />
        </Form.Group>

        <Box>
          <Heading size="sm" mb={2}>
            Товары
          </Heading>
          <SortableGroupList
            name="items"
            minItems={1}
            maxItems={20}
            wrapper={({ children }) => (
              <VStack align="stretch">
                {children}
                <SortableGroupList.Button.Add defaultValue={{ productId: '', quantity: 1 }}>
                  Добавить товар
                </SortableGroupList.Button.Add>
              </VStack>
            )}
          >
            <HStack>
              <SortableGroupList.Button.DragHandle />
              <Form.Field.Combobox name="productId" options={products} />
              <Form.Field.NumberInput name="quantity" min={1} />
              <SortableGroupList.Button.Remove />
            </HStack>
          </SortableGroupList>
        </Box>

        <Form.Field.Textarea name="comment" />

        <Form.Errors />
        <Form.Button.Submit>Оформить заказ</Form.Button.Submit>
      </VStack>
    </Form>
  )
}
```

---

## Итоги

| Компонент                             | Что делает                       |
| ------------------------------------- | -------------------------------- |
| `Form.Group`                          | Вложенный объект (префикс пути)  |
| `Form.Group.List`                     | Динамический массив (add/remove) |
| `Form.Group.List.Button.Add`          | Добавление элемента              |
| `Form.Group.List.Button.Remove`       | Удаление элемента                |
| `SortableGroupList.Button.DragHandle` | Ручка для drag & drop            |

Ключевые принципы:

1. **Автоматические пути** — `customer.address.city` вычисляется из вложенности JSX
2. **Неограниченная глубина** — массивы в объектах в массивах
3. **Drag & drop** — через `SortableGroupList`
4. **Валидация** — и на элементах, и на длине массива

---

## Альтернатива: TableEditor для табличных данных

Если массив — это таблица (товары в заказе, строки сметы), `Form.Group.List` с ручной вёрсткой избыточен. `AppForm.Field.TableEditor` — готовое решение:

Фрагмент: поместите поле в `AppForm` со схемой массива строк `{ product: string; qty: number; price: number }[]`.

```tsx
import { createForm } from '@letar/forms'
import { FieldTableEditor } from '@letar/forms/table-editor'

const AppForm = createForm({ extraFields: { TableEditor: FieldTableEditor } })

function OrderLines() {
  return (
    <AppForm.Field.TableEditor
      name="items"
      columns={[
        { name: 'product', width: '40%' },
        { name: 'qty', width: '15%', align: 'right' },
        { name: 'price', width: '15%', align: 'right' },
        {
          name: 'total',
          computed: (row) => typeof row.qty === 'number' && typeof row.price === 'number' ? row.qty * row.price : 0,
          label: 'Итого',
        },
      ]}
      addLabel="Добавить товар"
      sortable
      footer={[{ column: 'total', aggregate: 'sum', label: 'Итого:' }]}
    />
  )
}
```

> С 3.0.0 `TableEditor` не входит в ядро: `AppForm` — инстанс `createForm({ extraFields: { TableEditor: FieldTableEditor } })`, компоненты — из `@letar/forms/table-editor`. Подробнее — [MIGRATION-3](../docs/MIGRATION-3.md).

Что даёт `TableEditor` сверх `Form.Group.List`:

| Возможность           | Group.List          | TableEditor               |
| --------------------- | ------------------- | ------------------------- |
| Inline-редактирование | Вручную             | Из коробки                |
| Computed-колонки      | Вручную             | Из коробки                |
| Footer-агрегации      | Нет                 | SUM, AVG, COUNT, MIN, MAX |
| DnD сортировка        | `SortableGroupList` | `sortable`                |
| Copy-paste из Excel   | Нет                 | Из коробки                |
| Мобильный вид         | Вручную             | Авто (карточки)           |

**Правило:** если данные — линейная таблица (строки × колонки) → `TableEditor`. Если произвольная вёрстка (карточки, аккордеоны) → `Form.Group.List`.

Для продвинутых сценариев (сортировка, фильтрация, виртуализация 1000+ строк) есть `AppForm.Field.DataGrid` — подробнее в [статье 4: каталог полей](04-40-fields.md).

---

## Попробовать

- **Группы и массивы:** [forms-example.letar.best/examples/groups](https://forms-example.letar.best/examples/groups)
- **Исходный код:** [GitHub](https://github.com/kamiletar/letar/blob/main/apps/form-example/src/app/examples/groups/page.tsx)
- [Установка и самостоятельный пример](00-quick-start.md)

В следующей статье — `Form.FromSchema`: как сгенерировать полную форму из одной строки кода.

---

_Это шестая статья из цикла «@letar/forms — от боли к декларативным формам». [Предыдущая: Мультистеп и условный рендеринг](05-multistep-conditional.md) | [Следующая: FromSchema](07-from-schema.md)._
