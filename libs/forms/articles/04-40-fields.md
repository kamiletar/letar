# 50+ готовых полей для React-форм: от String до CreditCard

> Примеры независимы. Для Chakra UI подключите провайдер из [быстрого старта](00-quick-start.md). В Next.js компоненты с хуками поместите в клиентский модуль.

> **Уровень сложности:** Простой

**TL;DR:**

- Библиотека содержит готовые field-компоненты по категориям: текстовые, числовые, дата/время, выбор, специальные, опросные, табличные, платёжные и документы РФ
- Встроенные поля могут читать метаданные из Zod `.meta()`, показывать ошибки валидации и извлекать ограничения из схемы
- Кастомное поле можно подключить через `useFieldActions()` и регистрацию в `createForm()`

[Текстовые поля](images/04-all-fields-top.png) · [Числовые поля](images/04-all-fields-numbers.png) · [Поля выбора](images/04-all-fields-selection.png)

**Кому полезно:**

- Junior: познакомиться с каталогом готовых полей и понять, что не нужно писать свой DatePicker или FileUpload
- Middle: узнать про продвинутые поля (TableEditor, MatrixChoice, CreditCard) и паттерн автоматического выбора компонента по Zod-типу
- Senior: оценить архитектуру расширения через `extraFields` и маппинг Zod type -> компонент

---

> Четвёртая статья из цикла «@letar/forms — от боли к декларативным формам». Подробный обзор всех field-компонентов библиотеки — от базовых текстовых до платёжных форм и опросников.

---

## Зачем 50+ полей?

Когда мы начинали, думали: «хватит 10 — текст, число, чекбокс, селект, дата». Потом пришла задача на форму товара — понадобился `Currency`. Потом PWA для автошколы — нужен `Schedule` для расписания занятий. Потом e-commerce — `Rating`, `ColorPicker`, `FileUpload`. Потом платёжные формы — `CreditCard`, опросники — `MatrixChoice`, `Likert`.

За два года продакшн-использования в 10+ приложениях набралось 50+ компонентов. И большинство из них:

- Читает метаданные из Zod `.meta()`
- Автоматически показывает ошибки валидации
- Извлекает constraints (min, max, minLength) из Zod-схемы
- Работает внутри `<Form.Group>` (вложенные пути)
- Поддерживает `<Form.Group.List>` (массивы)

---

## Каталог по категориям

### Текстовые поля (7)

> Фрагмент. Нужны импорты и данные из контекста примера.

```tsx
<>
  {/* Обычный текст */}
  <AppForm.Field.String name="title" />

  {/* Многострочный текст */}
  <AppForm.Field.Textarea name="description" rows={4} />

  {/* Пароль с кнопкой показать/скрыть */}
  <AppForm.Field.Password name="password" />

  {/* Пароль + индикатор силы (weak/medium/strong) */}
  <AppForm.Field.PasswordStrength name="password" />

  {/* Маскированный ввод (например, внутренний код заказа) */}
  <AppForm.Field.MaskedInput name="orderCode" mask="999-999" formatDescription="Две группы по три цифры" />

  {/* Inline-редактирование (клик → поле → Enter) */}
  <AppForm.Field.Editable name="title" showControls />

  {/* WYSIWYG редактор на Tiptap */}
  <AppForm.Field.RichText name="content" />
</>
```

> С 3.0.0 `RichText` не входит в ядро: `AppForm` — инстанс `createForm({ extraFields: { RichText: FieldRichText } })`, компоненты — из `@letar/forms/rich-text`. Подробнее — [MIGRATION-3](../docs/MIGRATION-3.md).

`String` — самый частый. Но обратите внимание: `Textarea` подключается автоматически, если в Zod `.max()` превышает 200 символов (настраиваемый порог). `PasswordStrength` показывает индикатор прямо под полем, проверяя длину, наличие цифр и спецсимволов.

### Числовые поля (6)

> Фрагмент. Нужны импорты и данные из контекста примера.

```tsx
<>
  {/* Простое числовое (нативный input type="number") */}
  <Form.Field.Number name="age" />

  {/* Со стрелками вверх/вниз (Chakra NumberInput) */}
  <Form.Field.NumberInput name="quantity" step={1} />

  {/* Ползунок */}
  <Form.Field.Slider name="rating" min={0} max={10} step={0.5} />

  {/* Звёзды (1-5, кликабельные) */}
  <Form.Field.Rating name="score" count={5} allowHalf />

  {/* Денежное поле (разделители тысяч, символ валюты) */}
  <Form.Field.Currency name="price" currency="RUB" />

  {/* Процентное поле (0-100, суффикс %) */}
  <Form.Field.Percentage name="discount" />
</>
```

`Currency` — не просто `<input type="number">`. Он форматирует «1234567» как «1 234 567 ₽» при потере фокуса и парсит обратно в число при редактировании. `Rating` рисует кликабельные звёзды. Половинки включает проп `allowHalf`.

### Дата и время (6)

> Фрагмент. Нужны импорты и данные из контекста примера.

```tsx
<>
  {/* Дата (календарь-попап) */}
  <Form.Field.Date name="birthday" />

  {/* Диапазон дат (два календаря) */}
  <Form.Field.DateRange name="period" />

  {/* Дата + время */}
  <Form.Field.DateTimePicker name="eventStart" />

  {/* Только время (часы:минуты) */}
  <Form.Field.Time name="startTime" />

  {/* Длительность (часы + минуты, как таймер) */}
  <Form.Field.Duration name="lessonLength" />

  {/* Недельное расписание (7 дней × таймслоты) */}
  <Form.Field.Schedule name="workingHours" />
</>
```

`Schedule` — наша гордость. Редактор расписания на семь дней, где можно задать рабочие часы для каждого дня. Используется в driving-school для расписания инструкторов.

### Булевы поля (3)

> Фрагмент. Нужны импорты и данные из контекста примера.

```tsx
<>
  {/* Чекбокс */}
  <Form.Field.Checkbox name="agree" label="Согласен с условиями" />

  {/* Переключатель (toggle) */}
  <Form.Field.Switch name="isActive" label="Активен" />

  {/* Checkbox-карточки (multi-select карточками) */}
  <Form.Field.CheckboxCard name="features" options={featureOptions} />
</>
```

### Поля выбора (10)

> Фрагмент. Нужны импорты и данные из контекста примера.

```tsx
<>
  {/* Стилизованный select (Chakra) */}
  <Form.Field.Select name="category" options={categoryOptions} />

  {/* Нативный select (быстрее на мобилках) */}
  <Form.Field.NativeSelect name="country" options={countryOptions} />

  {/* Каскадный select (страна → город → район) */}
  <Form.Field.CascadingSelect name="region" dependsOn="country" loadOptions={loadRegions} />

  {/* Searchable select (ввод + фильтрация + группы) */}
  <Form.Field.Combobox name="city" options={cityOptions} />

  {/* Автокомплит (подсказки при вводе) */}
  <Form.Field.Autocomplete name="tag" suggestions={tagSuggestions} />

  {/* Listbox (single или multi select с клавиатурной навигацией) */}
  <Form.Field.Listbox name="roles" options={roleOptions} selectionMode="multiple" />

  {/* Radio-группа (кнопки в ряд) */}
  <Form.Field.RadioGroup name="size" options={sizeOptions} />

  {/* Radio-карточки (большие кликабельные карточки) */}
  <Form.Field.RadioCard name="plan" options={planOptions} />

  {/* Segmented control (как табы, но для выбора) */}
  <Form.Field.SegmentedGroup name="billing" options={billingOptions} />

  {/* Теги (ввод + Enter = тег, крестик = удаление) */}
  <Form.Field.Tags name="skills" />
</>
```

`Combobox` — один из самых сложных компонентов. Поддерживает группы опций, асинхронную загрузку, кастомный рендер элементов, клавиатурную навигацию, .

`RadioCard` — отличный UX для выбора тарифа или плана. Каждая опция — карточка с иконкой, заголовком и описанием.

### Специальные поля (7)

Пример использует локальный провайдер с двумя подсказками. Передавайте явный `provider` для `City` в браузерной сборке @letar/forms 3.1.1, где глобальный `process` отсутствует. Для настоящего поиска замените список вызовом вашего сервера.

```tsx
import { createForm } from '@letar/forms'

const demoProvider = {
  async getSuggestions(query: string) {
    return ['Москва', 'Москва, Тверская улица']
      .filter((value) => value.toLowerCase().includes(query.toLowerCase()))
      .map((value) => ({ label: value, value }))
  },
}

const AppForm = createForm({ addressProvider: demoProvider })

export function Example() {
  return (
    <AppForm
      initialValue={{ phone: '', address: '', city: '', code: '', otp: '', brandColor: '', avatar: [] }}
      onSubmit={() => console.info('Проверка пройдена')}
    >
      {/* Телефон с маской и флагом страны */}
      <AppForm.Field.Phone name="phone" />

      {/* Адрес с автоподсказками */}
      <AppForm.Field.Address name="address" valueOnly />

      {/* Город с поиском */}
      <AppForm.Field.City name="city" source="provider" />

      {/* PIN-код (4-6 отдельных цифр) */}
      <AppForm.Field.PinInput name="code" count={6} />

      {/* OTP-код (одноразовый, с таймером) */}
      <AppForm.Field.OTPInput name="otp" length={4} />

      {/* Выбор цвета (палитра + hex input) */}
      <AppForm.Field.ColorPicker name="brandColor" />

      {/* Выбор файлов через drag & drop */}
      <AppForm.Field.FileUpload name="avatar" accept="image/*" variant="dropzone" maxFileSize={5_000_000} />
    </AppForm>
  )
}
```

### Опросные поля (4)

> Фрагмент. Нужны импорты и данные из контекста примера.

```tsx
<>
  {/* Матричный выбор (вопросы × варианты ответов) */}
  <Form.Field.MatrixChoice
    name="satisfaction"
    rows={[{ value: 'quality', label: 'Качество' }, { value: 'price', label: 'Цена' }]}
    columns={[{ value: 'bad', label: 'Плохо' }, { value: 'good', label: 'Хорошо' }]}
  />

  {/* Выбор по картинкам (сетка с изображениями) */}
  <Form.Field.ImageChoice name="style" options={styleOptions} columns={3} />

  {/* Шкала Лайкерта (5-7 баллов) */}
  <Form.Field.Likert
    name="agreement"
    anchors={['Не согласен', 'Скорее не согласен', 'Нейтрально', 'Скорее согласен', 'Согласен']}
  />

  {/* Да/Нет (кнопки, палец вверх/вниз или эмодзи) */}
  <Form.Field.YesNo name="recommend" variant="thumbs" />
</>
```

`MatrixChoice` — незаменим для опросов удовлетворённости. Рендерит таблицу с вопросами по строкам и вариантами ответов по столбцам. Поддерживает клавиатурную навигацию (стрелки, Enter/Space).

### Табличные поля (2)

> Фрагмент. Нужны импорты и данные из контекста примера.

```tsx
<>
  {/* Редактируемая таблица (inline-редактирование, DnD сортировка) */}
  <AppForm.Field.TableEditor
    name="items"
    columns={[
      { name: 'product', width: '40%' },
      { name: 'qty', width: '15%', align: 'right' },
      { name: 'price', width: '15%', align: 'right' },
      { name: 'total', computed: (row) => Number(row.qty) * Number(row.price), label: 'Итого' },
    ]}
    sortable
    addLabel="Добавить товар"
    footer={[{ column: 'total', aggregate: 'sum', label: 'Итого:' }]}
  />

  {/* Продвинутая таблица данных (сортировка, фильтрация, виртуализация) */}
  <AppForm.Field.DataGrid
    name="products"
    columns={[{ name: 'title', label: 'Название', filter: 'text' }]}
    columnResizing
    virtualized
  />
</>
```

> С 3.0.0 `DataGrid`, `TableEditor` не входят в ядро: `AppForm` — инстанс `createForm({ extraFields: { DataGrid: FieldDataGrid, TableEditor: FieldTableEditor } })`, компоненты — из `@letar/forms/data-grid`, `@letar/forms/table-editor`. Подробнее — [MIGRATION-3](../docs/MIGRATION-3.md).

`TableEditor` — полноценный inline-редактор таблиц с поддержкой computed-колонок, footer-агрегаций (SUM, AVG, COUNT), drag & drop сортировкой строк, и адаптивным мобильным видом (карточки вместо таблицы). Подробнее — в [статье 6: массивы и группы](06-arrays-groups.md).

`DataGrid` — построен на TanStack Table v8. Поддерживает виртуализацию для 1000+ строк, ресайз колонок, diff-подсветку изменённых ячеек.

### Платёжные поля (1)

> Фрагмент. Нужны импорты и данные из контекста примера.

```tsx
// Кредитная карта (номер + срок + CVC)
<Form.Field.CreditCard name="card" />
```

`CreditCard` — Stripe-style ввод карты в одном компоненте:

- **Автоформатирование** — 4-4-4-4 для Visa/MC, 4-6-5 для Amex
- **Определение бренда** по BIN (Visa, MC, Amex, МИР, JCB, Discover, UnionPay, Maestro)
- **SVG иконки** брендов (инлайновые, без внешних зависимостей)
- **Luhn-валидация** номера карты
- **MM/YY** — автоматический формат срока действия
- **Готовая Zod-схема:** `creditCardSchema()` для серверной валидации

### Защитные поля (3)

Фрагмент клиентской формы Turnstile. Передайте публичный ключ сайта и обработчик `save`. Приложение должно проверять токен на сервере перед обработкой отправки.

```tsx
import { CAPTCHA_TOKEN_FIELD, Form } from '@letar/forms'
import { z } from 'zod/v4'

const schema = z.object({ email: z.email(), [CAPTCHA_TOKEN_FIELD]: z.string().min(1) })

function ContactForm({ siteKey, save }: {
  siteKey: string
  save: (value: z.output<typeof schema>) => Promise<void>
}) {
  return (
    <Form
      schema={schema}
      initialValue={{ email: '', [CAPTCHA_TOKEN_FIELD]: '' }}
      onSubmit={save}
      honeypot
      rateLimit={{ maxSubmits: 3, windowMs: 60_000 }}
    >
      <Form.Field.String name="email" />
      <Form.Captcha provider="turnstile" siteKey={siteKey} />
      <Form.Button.Submit>Отправить</Form.Button.Submit>
    </Form>
  )
}
```

Три уровня защиты, от пассивного к активному:

- **`honeypot`** включает скрытое поле. Форма блокирует отправку, если оно заполнено.
- **`rateLimit`** ограничивает число попыток отправки в браузере. Счётчик хранится в `sessionStorage`.
- **`Captcha`** — провайдер-абстракция для CAPTCHA. Lazy-загрузка скрипта, серверная верификация через `verifyCaptcha()`. Подключается через `createForm({ captcha: { provider: 'turnstile', siteKey: '...' } })`.

### Утилитарные поля (3)

> Фрагмент. Нужны импорты и данные из контекста примера.

```tsx
<>
  {/* Скрытое поле (не рендерится в DOM, только состояние) */}
  <Form.Field.Hidden name="utm_source" value="landing" />

  {/* Вычисляемое поле (read-only, авто-пересчёт) */}
  <Form.Field.Calculated
    name="total"
    compute={(v) => Number(v.price) * Number(v.qty)}
    format={(v) => `${Number(v).toLocaleString()} ₽`}
    deps={['price', 'qty']}
  />

  {/* Автоматический выбор компонента по Zod-схеме */}
  <Form.Field.Auto name="anyField" />
</>
```

`Calculated` — автоматически обновляется при изменении зависимых полей. Отображает отформатированное значение, но хранит числовое. `Hidden` — для UTM-меток, referral-кодов, и прочих скрытых данных.

### Сравнение и аудит (1)

```tsx
import { FormComparison } from '@letar/forms'
<FormComparison
  original={{ name: 'Иванов И.И.', email: 'old@test.com', role: 'user' }}
  current={{ name: 'Иванов И.И.', email: 'new@test.com', role: 'admin' }}
  onlyChanged
/>
```

`FormComparison` показывает diff между двумя состояниями данных: изменённые поля подсвечиваются, старое значение перечёркнуто, новое — выделено. Кейсы: модерация изменений профиля, аудит перед сохранением, approval flow. Поддерживает `labels` (ручные или автоматические из Zod `.meta()`), `exclude` для скрытия полей.

### Режим чтения (1)

```tsx
import { FormReadOnlyView } from '@letar/forms'
<FormReadOnlyView
  data={{ name: 'Иванов', email: 'ivan@test.com', role: 'Администратор' }}
  schema={UserSchema}
  compact
/>
```

`FormReadOnlyView` рендерит данные формы в read-only режиме — без инпутов, красиво отформатировано. Та же Zod-схема, что и для формы, но вместо полей — текстовое отображение. Кейсы: квитанция после заказа, карточка клиента, подтверждение перед отправкой. Пропы: `compact` для однострочного формата, `formatters` для кастомного отображения значений, `include`/`exclude` для выбора полей.

### Российские документы (11)

Отдельный namespace `Form.Document.*` для реквизитов и документов РФ:

> Фрагмент. Нужны импорты и данные из контекста примера.

```tsx
<>
  <Form.Document.INN name="inn" label="ИНН" />
  <Form.Document.KPP name="kpp" label="КПП" />
  <Form.Document.OGRN name="ogrn" label="ОГРН" />
  <Form.Document.BIK name="bik" label="БИК" />
  <Form.Document.BankAccount name="account" label="Расчётный счёт" />
  <Form.Document.CorrAccount name="corr" label="Корреспондентский счёт" />
  <Form.Document.SNILS name="snils" label="СНИЛС" />
  <Form.Document.DepartmentCode name="departmentCode" label="Код подразделения" />
  <Form.Document.Passport name="passport" label="Паспорт РФ" />
  <Form.Document.ForeignPassport name="foreignPassport" label="Загранпаспорт" />
  <Form.Document.BirthCertificate name="birthCertificate" label="Свидетельство о рождении" />
</>
```

Паспорт вводится в формате `12 34 567890`, в форме хранится строка из десяти цифр. Для ИНН и СНИЛС поле показывает ошибку контрольной суммы. Чтобы заблокировать отправку неверных данных, добавьте проверку в схему. Для расчётного счёта поле проверяет длину, а проверку в связке с БИК выполняйте отдельно.

Маски ввода встроены в библиотеку. Для подсказок адресов подключите `AddressProvider`, который обращается к вашему серверу или сервису геокодинга.

`FileUpload` — один из самых функциональных компонентов:

> Фрагмент. Нужны импорты и данные из контекста примера.

```tsx
<>
  {/* Одиночное изображение */}
  <Form.Field.FileUpload name="avatar" accept="image/*" maxFileSize={5_000_000} />

  {/* Множественная загрузка */}
  <Form.Field.FileUpload name="photos" accept="image/*" maxFiles={10} />

  {/* Один документ */}
  <Form.Field.FileUpload name="contract" accept=".pdf,.docx" maxFileSize={10_000_000} />
</>
```

Возможности:

- **Drag & drop** зона с анимацией при перетаскивании
- **Preview** для изображений (thumbnail до загрузки)
- **Ограничения** по числу файлов и размеру
- Фильтры выбора файлов действуют на клиенте. Значение поля имеет тип File[].
- Удаление выбранного файла из списка
- **Offline-поддержка** — файлы сохраняются в IndexedDB при оффлайн-отправке (подробнее — в [статье 9: offline](09-offline-first.md))

Подробнее — в [документации File Upload](https://forms.letar.best/ru/docs/guides/file-upload).

---

## Как создать кастомное поле

Палитра получает полный путь поля через FormField, а читает и записывает значение через useFieldActions().

```tsx
import { Button, HStack } from '@chakra-ui/react'
import { FormField, useFieldActions } from '@letar/forms'

function Palette({ name, colors }: { name: string; colors: string[] }) {
  const field = useFieldActions<string>(name)

  return (
    <HStack gap={2}>
      {colors.map((color) => (
        <Button
          key={color}
          type="button"
          bg={color}
          aria-label={color}
          aria-pressed={field.value === color}
          onClick={() => field.onChange(color)}
        />
      ))}
    </HStack>
  )
}

function FieldColorPalette({ name, colors }: { name: string; colors: string[] }) {
  return (
    <FormField name={name}>
      {({ name: fieldName }) => <Palette name={fieldName} colors={colors} />}
    </FormField>
  )
}
```

`useFieldActions()` даёт:

- `value` — текущее значение поля
- `onChange(newValue)` — обновить значение
- `validate()` — запустить проверку
- `errors` — ошибки валидации

Зарегистрируйте через `createForm`:

Добавьте регистрацию в тот же модуль, где объявлен `FieldColorPalette`.

```tsx
import { createForm } from '@letar/forms'

const AppForm = createForm({
  extraFields: {
    ColorPalette: FieldColorPalette,
  },
})

// Использование
export function Example() {
  return (
    <AppForm initialValue={{ themeColor: '#ae2929' }} onSubmit={() => console.info('Проверка пройдена')}>
      <AppForm.Field.ColorPalette name="themeColor" colors={['#ae2929', '#1d648b']} />
    </AppForm>
  )
}
```

---

## Автоматический выбор компонента

Когда вы используете `Form.FromSchema` или `Form.AutoFields`, библиотека сама решает, какой компонент рендерить:

> Схема выбора компонентов. Подключаемые поля требуют регистрации.

```text
// Внутренний маппинг Zod type → компонент
z.string()                    → FieldString
z.string().email()            → FieldString (type="email")
z.string().max(500)           → FieldTextarea (порог: 200)
z.number()                    → FieldNumber
z.boolean()                   → FieldCheckbox
z.date()                      → FieldDate
z.enum(['a', 'b', 'c'])        → FieldNativeSelect
z.array(z.string())           → FieldTags

// Переопределение через meta
z.number().meta({ ui: { fieldType: 'slider' } })    → FieldSlider
z.number().meta({ ui: { fieldType: 'currency' } })  → FieldCurrency
z.string().meta({ ui: { fieldType: 'richText' } })  → FieldRichText
```

Приоритет:

1. Явный `fieldType` из `.meta()` — высший
2. Эвристики по Zod-типу и constraints — автоматический
3. Fallback на `FieldString` — всегда работает

---

## Примеры из продакшена

### E-commerce: карточка товара

> Фрагмент схемы. Импортируйте `z` из `zod/v4`.

```tsx
const ProductSchema = z.object({
  name: z
    .string()
    .min(2)
    .max(200)
    .meta({ ui: { title: 'Название' } }),
  description: z
    .string()
    .max(2000)
    .meta({
      ui: { title: 'Описание', fieldType: 'richText' },
    }),
  price: z
    .number()
    .min(0)
    .meta({
      ui: { title: 'Цена', fieldType: 'currency', fieldProps: { currency: 'RUB' } },
    }),
  discount: z
    .number()
    .min(0)
    .max(100)
    .optional()
    .meta({
      ui: { title: 'Скидка', fieldType: 'percentage' },
    }),
  rating: z
    .number()
    .min(0)
    .max(5)
    .meta({
      ui: { title: 'Рейтинг', fieldType: 'rating', fieldProps: { count: 5 } },
    }),
  color: z.string().meta({
    ui: { title: 'Цвет', fieldType: 'colorPicker' },
  }),
  images: z.array(z.file()).meta({
    ui: { title: 'Фотографии', fieldType: 'fileUpload', fieldProps: { accept: 'image/*', maxFiles: 10 } },
  }),
})
```

### Автошкола: расписание инструктора

> Фрагмент схемы. Импортируйте `z` из `zod/v4`.

```tsx
const timeSlot = z.object({ open: z.string(), close: z.string() }).nullable()

const InstructorSchema = z.object({
  name: z.string().meta({ ui: { title: 'ФИО инструктора' } }),
  phone: z.string().meta({ ui: { title: 'Телефон', fieldType: 'phone' } }),
  car: z.string().meta({ ui: { title: 'Автомобиль' } }),
  schedule: z.object({
    monday: timeSlot,
    tuesday: timeSlot,
    wednesday: timeSlot,
    thursday: timeSlot,
    friday: timeSlot,
    saturday: timeSlot,
    sunday: timeSlot,
  }).meta({
    ui: { title: 'Расписание занятий', fieldType: 'schedule' },
  }),
})
```

### Контактная форма с адресом

> Фрагмент схемы. Импортируйте `z` из `zod/v4` и возьмите `demoProvider` из примера «Специальные поля».

```tsx
const ContactSchema = z.object({
  name: z.string().meta({ ui: { title: 'Имя' } }),
  phone: z.string().meta({ ui: { title: 'Телефон', fieldType: 'phone' } }),
  email: z
    .string()
    .email()
    .meta({ ui: { title: 'Email' } }),
  city: z.string().meta({
    ui: { title: 'Город', fieldType: 'city', fieldProps: { provider: demoProvider, source: 'provider' } },
  }),
  address: z.string().meta({
    ui: { title: 'Адрес', fieldType: 'address', fieldProps: { provider: demoProvider, valueOnly: true } },
  }),
  message: z
    .string()
    .max(1000)
    .meta({ ui: { title: 'Сообщение' } }),
})
```

---

## Итоги

| Категория                      | Примеры                                                                         |
| ------------------------------ | ------------------------------------------------------------------------------- |
| Текст                          | `String`, `Textarea`, `Password`, `RichText`, `MaskedInput`                     |
| Числа                          | `Number`, `Slider`, `Rating`, `Currency`, `Percentage`                          |
| Дата и время                   | `Date`, `DateRange`, `DateTimePicker`, `Duration`, `Schedule`                   |
| Выбор                          | `Select`, `Combobox`, `RadioGroup`, `RadioCard`, `Tags`, `Listbox`              |
| Ввод данных                    | `Phone`, `Address`, `City`, `FileUpload`, `PinInput`, `ColorPicker`, `OTPInput` |
| Флаги и группы                 | `Checkbox`, `Switch`, `CheckboxCard`                                            |
| Опросы                         | `MatrixChoice`, `ImageChoice`, `Likert`, `YesNo`                                |
| Таблицы                        | `TableEditor`, `DataGrid`                                                       |
| Платёжные реквизиты            | `CreditCard`                                                                    |
| Защита отправки                | `honeypot`, `rateLimit`, `Form.Captcha`                                         |
| Скрытые и вычисляемые значения | `Hidden`, `Calculated`                                                          |
| Просмотр данных                | `FormComparison`, `FormReadOnlyView`                                            |
| Документы РФ                   | `INN`, `KPP`, `OGRN`, `BIK`, `BankAccount`, `SNILS`, `Passport`                 |

Для нестандартных сценариев регистрируем кастомные поля через `createForm({ extraFields })`.

---

## Попробовать

- **Все поля:** [forms-example.letar.best/examples/all-fields](https://forms-example.letar.best/examples/all-fields)
- **Продвинутые:** [forms-example.letar.best/examples/advanced-fields](https://forms-example.letar.best/examples/advanced-fields)
- **Рецепты:** [forms-example.letar.best/examples/recipes](https://forms-example.letar.best/examples/recipes)
- **Исходный код:** [all-fields](https://github.com/kamiletar/letar/blob/main/apps/form-example/src/app/examples/all-fields/page.tsx) | [advanced-fields](https://github.com/kamiletar/letar/blob/main/apps/form-example/src/app/examples/advanced-fields/page.tsx)
- [Установка и самостоятельный пример](00-quick-start.md)

В следующей статье — мультистеп формы: `<Form.Steps>`, условный рендеринг через `<Form.When>`, валидация по шагам.

---

_Это четвёртая статья из цикла «@letar/forms — от боли к декларативным формам». [Предыдущая: Compound Components](03-compound-components.md) | [Следующая: Мультистеп и условный рендеринг](05-multistep-conditional.md)._
