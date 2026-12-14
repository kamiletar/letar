# Field компоненты

67 типов полей для декларативных форм.

## Текстовые поля

| Компонент                     | Описание                                          |
| ----------------------------- | ------------------------------------------------- |
| `Form.Field.String`           | Текстовое поле                                    |
| `Form.Field.Textarea`         | Многострочный текст                               |
| `Form.Field.Password`         | Пароль с toggle visibility                        |
| `Form.Field.PasswordStrength` | Пароль с индикатором силы                         |
| `Form.Field.Editable`         | Inline редактирование                             |
| `Form.Field.RichText`         | WYSIWYG редактор (Tiptap)                         |
| `Form.Field.PlainText`        | Редактор обычного текста с историей (optional)    |
| `Form.Field.Slug`             | URL-слаг, зеркалит соседнее поле до ручной правки |

## Числовые поля

| Компонент                | Описание                        |
| ------------------------ | ------------------------------- |
| `Form.Field.Number`      | Простое числовое поле           |
| `Form.Field.NumberInput` | Числовое поле со стрелками      |
| `Form.Field.Slider`      | Ползунок для диапазонов         |
| `Form.Field.Rating`      | Рейтинг звёздами                |
| `Form.Field.Currency`    | Денежное поле с форматированием |
| `Form.Field.Percentage`  | Процентное поле                 |

Степперы «+/−» у `Number`, `NumberInput`, `Currency` и `Percentage`, а также кнопка показа пароля у `Password`
на сенсорном указателе (`pointer: coarse`) 44×44 px; на мыши вид прежний.
Шаг не нужен (метры участка, вес) — `hideControls` убирает степперы, остаётся поле с `inputMode="decimal"`:

```tsx
<Form.Field.Number name="plotWidth" label="Ширина участка, м" hideControls />
```

## Дата и время

| Компонент                      | Описание                                                                        |
| ------------------------------ | ------------------------------------------------------------------------------- |
| `Form.Field.Date`              | Поле даты                                                                       |
| `Form.Field.Time`              | Поле времени                                                                    |
| `Form.Field.DateRange`         | Диапазон дат с пресетами                                                        |
| `Form.Field.DateTimePicker`    | Дата и время вместе                                                             |
| `Form.Field.Duration`          | Длительность (HH:MM)                                                            |
| `Form.Field.Schedule`          | Редактор недельного расписания                                                  |
| `Form.Field.ScheduleIntervals` | Несколько интервалов, полные сутки и ночные смены (Chakra, через `extraFields`) |

В Chakra `Form.Field.DateTimePicker` к подписи поля добавляются названия частей «Дата» и «Время».
Обе части используют общую подсказку или сообщение об ошибке. Названия частей локализуются через
`FormI18nProvider` с ключами `dateTimePicker.dateLabel` и `dateTimePicker.timeLabel`.

В `Form.Field.Schedule` проп `days` управляет видимыми днями. Копирование из понедельника
изменяет только видимые дни со вторника по пятницу. Скрытые дни и выходные сохраняются.
Для своей подписи кнопки передайте `copyToWeekdaysLabel`.

Язык названий дней, выходного и предупреждения задаёт `FormI18nProvider`. Явные `dayNames`,
`offLabel` и `copyToWeekdaysLabel` имеют приоритет. Предупреждение связано с обоими полями
времени затронутого дня и исчезает после исправления интервала.

Подключение `ScheduleIntervalsField` и переход со старого формата описаны в
[руководстве по интервалам расписания](./schedule-intervals.md).

## Выбор из списка

| Компонент                    | Описание                                     |
| ---------------------------- | -------------------------------------------- |
| `Form.Field.Select`          | Стилизованный Select, поиск с 10-й опции     |
| `Form.Field.NativeSelect`    | Нативный браузерный Select                   |
| `Form.Field.CascadingSelect` | Каскадный select (страна → город)            |
| `Form.Field.Combobox`        | Searchable select с группами                 |
| `Form.Field.Autocomplete`    | Текстовое поле с подсказками                 |
| `Form.Field.Listbox`         | Listbox single/multi selection               |
| `Form.Field.RadioGroup`      | Группа радиокнопок                           |
| `Form.Field.RadioCard`       | Card-based radio selection                   |
| `Form.Field.SegmentedGroup`  | Segmented control                            |
| `Form.Field.ImageChoice`     | Визуальный выбор из карточек с изображениями |

<a id="combobox-parity"></a>

### Возможности Combobox в адаптерах

Матрица относится к исходникам в репозитории. Версии опубликованных пакетов могут отличаться.

В локальных версиях Vue и Vue + shadcn 0.26.0 и Angular 0.6.0 доступны также следующие поля.

| Поле       | Vue                   | Vue + shadcn                 | Angular                     |
| ---------- | --------------------- | ---------------------------- | --------------------------- |
| Number     | min, max, step        | min, max, step, hideControls | min, max, step              |
| City       | словарь или провайдер | словарь или провайдер        | словарь или провайдер       |
| EditIntent | редактор в слоте      | редактор в слоте             | шаблон редактора или пароль |

У City явный `source` выбирает режим. Без него подключённый провайдер имеет приоритет, иначе
при первом поиске загружается справочник из `@letar/forms-core/address` (с 0.32.0).
Для прежнего свободного ввода без провайдера задайте `source="provider"`. У одноимённых городов
в значение входит регион. То же правило действует в React shadcn 0.59.0.
У EditIntent передавайте только безопасную маску. При отмене значение возвращается к
`{ isEdited: false, value: null }`. Ограничения Number для проверки отправки задавайте в схеме.

| Адаптер      | Своя строка списка              | Поиск и подпись               | Изменение справочника             | Зависимые поля | Клавиатура и список                              |
| ------------ | ------------------------------- | ----------------------------- | --------------------------------- | -------------- | ------------------------------------------------ |
| Vue + shadcn | `renderOption`                  | `loadOptions`, `loadSelected` | `onCreate`, `onUpdate`, `pending` | `dependsOn`    | Стрелки, Enter, Escape, позиционирование Reka UI |
| Vue          | `renderOption`                  | `loadOptions`, `loadSelected` | `onCreate`, `onUpdate`, `pending` | `dependsOn`    | Стрелки, Enter, Escape, привязка к полю          |
| Angular      | `<ng-template #optionTemplate>` | `loadOptions`, `loadSelected` | `onCreate`, `onUpdate`, `pending` | `dependsOn`    | Стрелки, Enter, Escape, привязка к полю          |

`loadOptions` получает поисковую строку. Если при редактировании в форме уже есть ID, а записи нет
в выдаче, передайте `loadSelected` для загрузки подписи по ID. Опция с `pending` недоступна для выбора.

### Async-поиск в `Form.Field.Combobox`

`useQuery`-проп ждёт хук вида `(search: string) => { data?, isLoading?, error? }`, вызываемый на
каждый ре-рендер (debounce и `minChars` уже внутри `useAsyncSearch`, менять их не нужно).

- **Источник уже отдаёт данные синхронно** (ZenStack `useFindManyX` и подобные) — подключай
  напрямую: `useQuery={(search) => useFindManyUser({ where: { name: { contains: search } } })}`.
- **Источник — плоская async-функция** (server action, `@fuzzy`/`@fullText` full-text search) —
  оборачивай через `createAsyncActionQuery`, не пиши свой `useState`/`useEffect`/cancel-flag:
  ```tsx
  import { createAsyncActionQuery } from '@letar/forms'

  <Form.Field.Combobox name="materialId" useQuery={createAsyncActionQuery(searchMaterialsAction)} />
  ```
  Гонка устаревших ответов при быстром наборе текста обрабатывается внутри хука.

### `Select`, `Combobox` и `Autocomplete` в модальном диалоге (v2.37.1+, Combobox/Autocomplete — v2.38.1+)

Список `Select` рисуется в Portal вне диалога. Раньше он стоял в `body` уже при открытии диалога, и тот
скрывал его через `aria-hidden`: мышью выбрать можно, а скринридер и Testing Library опций не видели
(`getByRole('option')` не находил). Теперь список монтируется при открытии (`lazyMount` +
`unmountOnExit`) и остаётся в дереве доступности.

Проверка в jsdom без обхода hidden: `await user.click(screen.getByRole('combobox'))`, затем
`await screen.findByRole('option', { name })`. Образец — `field-select-in-dialog.spec.tsx`.
У `Combobox` и `Autocomplete` то же самое с v2.38.1 (FM-015); образец — `field-combobox-in-dialog.spec.tsx`.
`CascadingSelect` — то же с v2.38.2 (FM-016; тест `field-cascading-select-in-dialog.spec.tsx`). `DateRange`: меню пресетов в Chakra уже монтируется лениво, правки не понадобились, поведение закреплено тестом `field-date-range-in-dialog.spec.tsx`.

### Поиск в `Form.Field.Select`: `searchable` (v2.21.0+)

В открытом списке `Select` с **10 и более опциями** появляется поле поиска с автофокусом — само, без пропа.
В React-адаптере shadcn такой поиск доступен с версии 0.51.0.

| Значение `searchable`                                  | Что делает                                                              |
| ------------------------------------------------------ | ----------------------------------------------------------------------- |
| `'auto'` (по умолчанию)                                | Поле поиска, когда опций больше 9                                       |
| `false`                                                | Выключить                                                               |
| `true`                                                 | Всегда, даже при трёх опциях (`{ threshold: 0 }`)                       |
| `{ threshold?, placeholder?, emptyMessage?, filter? }` | `'auto'` со своими настройками; `filter(option, query)` — свой предикат |

Ещё пропы: `renderEmpty({ search }) => ReactNode` — своё содержимое «ничего не найдено».

- **Как ищет.** Подстрока в тексте опции (`getOptionText`) без регистра и диакритики, `ё` ≡ `е`. Запрос, набранный
  не в той раскладке, тоже находит: «ghbdtn» → «Привет», «,fyb» → «бани». Латинская опция находится по латинскому запросу.
  Название группы в поиске не участвует; группы, где ничего не осталось, исчезают.
- **Выбранное остаётся в кнопке**, пока список отфильтрован. Опция «Все категории» со значением `''` не сбрасывает выбор.
- **Клавиатура.** Печать фильтрует (typeahead закрытой кнопки не меняется); первая подходящая опция подсвечена —
  Enter выбирает её, стрелки ходят по списку, Escape закрывает и сбрасывает поиск. Пробел, Home и End работают как в
  обычном поле ввода.
- **Порог считается по полному списку** (с созданными опциями и наложенными правками, без служебного «+ Добавить»).
  Пока запрос непустой, поле поиска не пропадает, даже если опций стало меньше порога.
- **С `onCreate`.** Поиск пуст — пункт «+ Добавить…» → `onCreate('')`; в поиске есть текст и точного совпадения нет —
  «+ Добавить "текст"» → `onCreate('текст')`. Пункт идёт **после** фильтра. При пустом результате под сообщением стоит
  пункт создания, он подсвечен. С `createItem={false}` кнопку ставят сами: `renderEmpty` +
  `<Form.Field.Select.CreateButton />`.
- ⚠️ **Изменение поведения для существующих потребителей:** у Select с 10+ опциями печать после открытия теперь
  фильтрует список, а не прыгает typeahead-ом; перебор повторным нажатием одной буквы не работает. Выключается
  `searchable={false}`. Роль Content — `dialog`, `listbox` — на `Select.List`; e2e с `keyboard.type` после открытия
  проверить прогоном.

### Вторая строка опции: `description` (v2.30.0+)

У опции `Select` и `Combobox` (Chakra и shadcn) есть `description` — вторая строка под подписью **только в
выпадающем списке**: в кнопке-триггере и в поле ввода после выбора её нет (там `textValue`/подпись).

```tsx
<Form.Field.Select
  name="cityId"
  options={[{ value: 'msk', label: 'Москва', description: 'ул. Тверская, 1' }]}
/>
<Form.Field.Combobox
  name="userId"
  useQuery={findUsers}
  getLabel={(u) => u.name}
  getValue={(u) => u.id}
  getDescription={(u) => u.email} // shadcn: то же для loadOptions у Select и Combobox
/>
```

- Строка и число участвуют в локальном поиске (`Select` — `searchable`, статичный `Combobox`): запрос «тверск»
  найдёт «Москва». `searchInDescription={false}` оставляет поиск только по тексту опции. Узел в `description`
  не ищется — положи искомый текст в строку. `useQuery`/`loadOptions` фильтрует сервер, флаг там ни на что не влияет.
- Со своим `renderOption` пункт рисует приложение: поле вторую строку не добавляет, `description` лежит в `option`.
- **Из схемы:** `@meta("form.relation.descriptionField", "note")` берёт значение из записи справочника
  (`option.data`); `descriptionField` в `RelationConfig` провайдера сильнее. Пустое значение — без второй строки.

### Загрузка справочника: `loading`, `useSelected`, `RelationFieldProvider` (v2.22.0+)

- **`loading` у `Select`.** Справочник ещё грузится (`isLoading` хука `useFindMany`) — передай `loading={isLoading}`:
  спиннер в поле, «Загрузка…» в пустом списке, а у значения, чья опция ещё не пришла, — то же слово в кнопке вместо
  placeholder (без него поле выглядело пустым). Опции пришли — всё исчезает само.
- **`useSelected` у `Combobox`.** Выбранная запись может не попасть в выдачу поиска, и подписи для неё негде взять.
  `useSelected={(id) => useFindUniqueCategory({ where: { id } }, { enabled: !!id })}` догружает её по значению:
  инпут показывает подпись без `initialLabel`, карандаш и F2 работают, `onUpdate` получает `data`. Хук вызывается на
  каждом рендере — пустой `id` выключает запрос сам приложение. В список выдачи запись не попадает.
  `initialLabel`, если передан, сильнее.
- **Справочник из `RelationFieldProvider`.** Запись целиком лежит в `option.data`. У `RelationConfig` есть
  `fieldProps` — общие пропсы (`renderOption`, `onCreate`, `onUpdate`, `searchable`…) для всех полей этой модели;
  собственные `fieldProps` поля сильнее. С `fieldType: 'combobox'` опции провайдера становятся статичными `options`
  Combobox.
- Живая связка с ZenStack — демо `/zenstack-option-demo` в `form-develop-app`.

### Источники данных: `loadOptions`, `loadSelected`, `@letar/forms-query` (v2.23.0+)

У `Combobox` **ровно один** источник опций — второй рядом не проходит по типам:

| Источник  | Пропсы                                               | Когда                                            |
| --------- | ---------------------------------------------------- | ------------------------------------------------ |
| статичный | `options` (+ `loading`)                              | список уже на клиенте или грузится целиком       |
| хук       | `useQuery(search)` (+ `useSelected(id)`)             | TanStack Query / хуки ZenStack                   |
| промис    | `loadOptions(search, { signal })` (+ `loadSelected`) | server action, `fetch`, SDK — без TanStack Query |

`getLabel`/`getValue` обязательны для хука и промиса.

```tsx
<Form.Field.Combobox
  name="userId"
  loadOptions={(search, { signal }) => searchUsers({ search }, signal)}
  loadSelected={(id, { signal }) => getUser({ id }, signal)}
  getLabel={(u) => u.name}
  getValue={(u) => u.id}
  onLoadError={(error) => log(error)}
/>
```

- **Когда идёт запрос.** После `debounce` (300 мс), когда набрано `minChars` (по умолчанию 1; `0` — запрос с пустой
  строкой при первом открытии списка). Пока список ни разу не открывали, запросов нет — N полей на странице не шлют N
  запросов на монтировании.
- **Отмена и гонки.** Новый запрос отменяет прошлый (`signal`), применяется только результат последнего — даже если
  загрузчик `signal` игнорирует (server action). Прошлая выдача остаётся на экране со спиннером, пока идёт новый запрос.
- **Ошибка.** В списке «Не удалось загрузить» и «Повторить» (Enter в поле — тоже); автоповторов нет. `onLoadError` —
  для лога или тоста; отменённый запрос ошибкой не считается.
- **`loadSelected`** — пара `useSelected`: запись значения, которой нет в выдаче и нет `initialLabel`. Кэш на экземпляр
  поля, после `onUpdate` этой записи запрашивается заново.
- **`onCreate`/`onUpdate`.** После подтверждённого действия текущий поиск запрашивается заново. Кэша у `loadOptions`
  нет — нужен кэш и инвалидация по ключу: `useLoaderQuery` из `@letar/forms-query`.
- **`loading` у статичных `options`** — спиннер и «Loading...» в пустом списке, пока справочник грузится.

**Пакет [`@letar/forms-query`](../../forms-query/README.md)** — TanStack Query для Select и Combobox (обоих скинов):
`fromSearchQuery`/`fromSelectedQuery` (готовые `useQuery`/`useSelected` с `enabled` и `keepPreviousData`),
`useQueryOptions` (результат запроса → `options` + `loading` для Select), `useLoaderQuery`, `useInvalidateAfter` и
`useInvalidateModels` (подпуть `/zenstack`) — рефетч до возврата созданной опции. `@letar/forms` от него не зависит.

### Оптимистичный режим: `ctx.optimistic` (v2.24.0+)

`onCreate(search, ctx)` и `onUpdate(option, ctx)` получают вторым аргументом `ctx.optimistic(preview)`. Вызов — «окно
приложения закрыто, запрос ушёл на сервер»: поле не ждёт ответа, а сразу показывает результат.

```tsx
<Form.Field.Select
  name="categoryId"
  {...categories.fieldProps}
  onCreate={async (search, { optimistic }) => {
    const input = await dialog.open({ name: search })
    if (!input) { return null } // отказ пользователя — как раньше
    optimistic({ label: input.name }) // запись видна и выбрана сразу
    const created = await create.mutateAsync({ data: input }) // ответ сервера, а не input
    return { label: created.name, value: created.id, data: created }
  }}
  onSettleError={(info) => toast.error(`Не удалось сохранить «${info.preview.label}»`)}
/>
```

Три фазы: **интерактивная** (окно открыто, поле занято, как раньше) → **ожидание** (после `optimistic`: запись
приглушена, спиннер, `aria-busy`; `pending` освобождён, поле можно менять дальше) → **подтверждение** (резолв с записью:
временная запись заменяется настоящей, выбор переносится на её `value`) или **отказ** (`null`, reject, тайм-аут:
откат к прежнему значению, `onSettleError` либо встроенное сообщение под полем).

- **Временный id в форму не попадает** — значение формы остаётся прежним до подтверждения. Если за время ожидания
  пользователь выбрал другое или значение сменили снаружи, подтверждение его выбор не перебивает.
- **Отправка формы ждёт.** `Form.Button.Submit` показывает загрузку, пока действие ждёт сервера; `onSubmit` уходит с
  настоящим значением. Отказ отменяет отправку. Прямой `form.handleSubmit()` в обход `submit()` — dev-предупреждение.
- **`onSettleError(info)`** — `{ kind: 'create' | 'edit', preview, reason: 'rejected' | 'declined' | 'timeout', error? }`.
  Без него поле показывает своё сообщение (`role="status"`, i18n `formSelection.settleError`).
- **`settleTimeout`** — сколько ждать сервер после `optimistic` (30 000 мс по умолчанию).
- **`pending` у опции** (`option.pending`, `getPending` у Combobox с `useQuery`) — запись не подтверждена сервером:
  приглушена, не выбирается, без карандаша. Пока свой оптимистичный `create` поля в полёте, такие опции приложения
  скрыты. Для ZenStack `optimisticUpdate: true` маркер ставит `useZenStackOptions` из `@letar/forms-query/zenstack`.
- Обработчик, не вызывающий `optimistic`, работает по-старому.

**Select или Combobox?**

| Ситуация                                                                       | Поле                                               |
| ------------------------------------------------------------------------------ | -------------------------------------------------- |
| все варианты уже на клиенте (enum, справочник до сотен записей)                | `Select` — поиск появится сам с 10 опций           |
| варианты приходят с сервера по тексту поиска, растущий каталог, тысячи записей | `Combobox` + `useQuery`                            |
| свободный текст с подсказками                                                  | `Combobox` c `allowCustomValue` или `Autocomplete` |

### Справочник по ключу из схемы (v2.25.0+)

Справочник с окном создания и правки — компонент приложения в `createForm` (`extraSelects`/`lazySelects`,
`extraComboboxes`/`lazyComboboxes`, `extraListboxes`). Из `schema.zmodel` на него ссылаются **ключом** в
`form.fieldType` — тогда `Form.AutoFields` и `Form.Field.Auto` рисуют тот же компонент, что и ручная форма:

```zmodel
model Work {
  categoryId String @meta("form.fieldType", "Select.WorkCategory") @meta("form.props.createItem", false)
}
```

```tsx
export const AppForm = createForm({
  lazySelects: { WorkCategory: () => import('./selects/work-category-select').then((m) => m.WorkCategorySelect) },
})

// typecheck падает, если ключ из схемы не зарегистрирован (ключи пишет zenstack-form-plugin ≥ 4.2.0)
import type { FormComboboxKey, FormSelectKey } from '@/generated/form-schemas'
export const appFormRegistryCheck: FormRegistryCheck<typeof AppForm, FormSelectKey, FormComboboxKey> = true

<AppForm schema={WorkCreateFormSchema} initialValue={initial} onSubmit={save}>
  <AppForm.AutoFields />
</AppForm>
```

- Грамматика ключа: `Select.<Имя>` / `Combobox.<Имя>` / `Listbox.<Имя>`, имя с заглавной буквы. `form.props.*` доходят до
  компонента; `relation` из `RelationConfig` на него не распыляется.
- Ключа нет в реестре: в dev/test — исключение со списком доступных ключей, в production — один `console.error` на ключ и
  базовый `Select`. Форма не из `createForm` — исключение про `createForm`-инстанс.
- Ключ и `form.relation.*` на одном поле — побеждает ключ (dev-предупреждение).
- `createForm` теперь generic: ключи выводятся из `extra*`/`lazy*` (без них — `string`); хук `useFormRegistry()`.

**Ключ реестра или `form.relation.*`?**

| Нужно                                                                                        | Решение                                         |
| -------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| своё окно создания/правки, свои хуки, `renderOption`, оптимистичный режим                    | ключ реестра (`form.fieldType`)                 |
| только подписи и поиск по модели, короткий `onCreate` без окна, поле встречается лишь в авто | `form.relation.*` + `RelationConfig.fieldProps` |

### Автоподбор по имени модели или enum (v2.26.0+)

Писать ключ руками не обязательно. Для поля-FK (`@relation` на модель) и для enum-поля `zenstack-form-plugin` ≥ 4.3.0
кладёт в мету `registryName` — имя целевой модели или enum. `Form.AutoFields` и `Form.Field.Auto` ищут в реестре
`createForm` компонент `Select.<Имя>`:

```tsx
// schema.zmodel: categoryId String + category WorkCategory @relation(fields: [categoryId], references: [id])
export const AppForm = createForm({
  lazySelects: { WorkCategory: () => import('./selects/work-category-select').then((m) => m.WorkCategorySelect) },
})

<AppForm schema={WorkCreateFormSchema} initialValue={initial} onSubmit={save}>
  <AppForm.AutoFields /> {/* categoryId рисует AppForm.Select.WorkCategory — без @meta("form.fieldType", …) */}
</AppForm>
```

- Компонент есть — рисуется он (пропсы, как у явного ключа). Компонента нет — обычное поле, **без ошибки и без
  предупреждения**: отсутствие законно.
- Подбираются только `Select.*`. `Combobox.*` и `Listbox.*` — только по явному ключу.
- **Отказаться:** любой `form.fieldType` на поле (например `"select"`). Явный ключ побеждает подсказку. Подсказки нет и у
  поля с `form.relation.*`, у списков (`Category[]`, m:n) и у составного FK.
- Набор полей формы не меняется: подсказка меняет только то, чем рисуется уже включённое поле.
- Какие кандидаты остались без компонента — справка для ревью:
  `FormRegistryUnregistered<typeof AppForm, FormSelectCandidate>` (`never` — все покрыты; `FormSelectCandidate` пишет
  плагин в `form-registry-keys.ts`). В `FormRegistryCheck` кандидаты не входят.
- ⚠️ После обновления `@letar/forms` и `zenstack generate` любой существующий `Select.X` в реестре, имя которого
  совпало с моделью или enum автоформы, начнёт рисоваться вместо базового поля. Если это не нужно — `form.fieldType`.

### Зависимые поля: `dependsOn` (v2.27.0+)

Страна → регион → город, компания → сотрудник, категория → подкатегория. Отдельного компонента нет: зависимость — свойство
обычных `Form.Field.Select` и `Form.Field.Combobox`.

```tsx
<Form.Field.Select
  name="countryId"
  loadOptions={(_search, { signal }) => fetchCountries(signal)}
  getLabel={(c) => c.name}
  getValue={(c) => c.id}
/>
<Form.Field.Combobox
  name="cityId"
  dependsOn="countryId"
  loadOptions={(search, { signal, deps }) => searchCities({ countryId: deps.countryId, search }, signal)}
  loadSelected={(value, { signal, deps }) => getCity(value, deps.countryId, signal)}
  getLabel={(c) => c.name}
  getValue={(c) => c.id}
  onCreate={(search, { deps }) => openCityDialog({ countryId: deps.countryId, name: search })}
/>
```

- **Свойства** (общие для Select и Combobox): `dependsOn` — строка или массив имён; `depsReady(deps)` — своя проверка
  готовности (по умолчанию все значения непустые); `clearOnParentChange` (`true`); `disableWhenParentEmpty` (`true`);
  `placeholderWhenDisabled` (по умолчанию «Сначала выберите «Страна»»). Имена те же, что у `CascadingSelect`.
- **Пути.** `dependsOn="countryId"` читается относительно группы поля, как `name`; в строке `Form.Group.List` это поле
  той же строки. Ведущий «/» — от корня формы: `dependsOn="/countryId"`. В `deps` ключ всегда без «/».
- **`deps`** — объект со значениями родителей по ключам из `dependsOn`. Он приходит в `loadOptions(search, { signal,
  deps })`, `loadSelected(value, { signal, deps })`, `useQuery(search, deps)`, `useSelected(value, deps)`,
  `onCreate(search, { deps })`, `onUpdate(option, { deps })` и в `onSettleError({ deps })`. `deps` в действиях — снимок на
  момент начала: окно создания города получает ту страну, что была выбрана при нажатии.
- **Источники Select.** Ровно один из трёх: `options` (массив либо функция `(deps) => массив` — фильтр уже загруженного
  списка), `loadOptions` (один запрос на каждое значение родителя, `search` всегда `''`) или `useOptions(deps)` (хук с
  `{ options, loading }`, как `useQueryOptions(...).fieldProps`).
- **Когда очищается дочернее поле.** Только когда родитель **правят**: выбор пользователем, `field.handleChange`,
  `form.setFieldValue`. Гидратация формы, `reset(values)`, новое значение `initialValue`, `UrlSync` и `useUrlPrefill`
  поле не трогают; черновик из `useFormPersistence` восстанавливается без очистки. Цепочка страна → регион → город
  очищается целиком за одну правку, запрос городов при пустом регионе не уходит.
- **Записать родителя и ребёнка разом** (например выбор адреса на карте): `dependents.suppress(() => { … })` из
  `useDeclarativeForm().dependents` — записи внутри не очищают зависимых.
- **Пустое значение**, которое пишет очистка, — то же, что пишет собственная кнопка очистки поля: `null` для
  nullable-схемы (`.nullable()`), иначе `''` (у числового Select — `0`). `@letar/forms` ≥ 2.28.0.
- **Смена родителя** отменяет запрос прежнего (`signal`), опции прежнего родителя не показываются, созданные опции и
  наложение правок (`onCreate`/`onUpdate`) сбрасываются. Оптимистичное создание, пока родитель менялся, в поле уже не
  записывается.
- **Заблокированное поле** — нативный `disabled` плюс видимая подсказка под полем, связанная с триггером
  (`aria-describedby`); очистка объявляется вежливой live-областью («Поле «Город» очищено: изменилось поле «Страна»»).
- **Родитель должен быть отрисованным полем** формы: очистку запускает form-level листенер TanStack Form, а он есть только
  у смонтированного `form.Field`. Родитель, скрытый условным рендером, правкой из кода очистку не запускает.
- **Сервер проверяет пару.** Форма не гарантирует, что город принадлежит стране: запрос можно отправить в обход, список
  мог устареть. Server action проверяет пару (`city.countryId === countryId`) и возвращает ошибку **поля ребёнка** через
  `errorMap.onServer` — сообщение встанет под «Город».
- **TanStack Query и ZenStack** (`@letar/forms-query`, 0.3.0+): `fromSearchQuery((search, options, deps) => …)`,
  `useLoaderQuery(key, load)` кладёт `deps` в ключ запроса, `useInvalidateAfter((ctx) => keys)` инвалидирует только
  список нужного родителя.
- **Из схемы:** `@meta("form.dependsOn", "countryId")` (несколько родителей — массивом) даёт `fieldProps.dependsOn`; плагин
  на generate проверяет, что поле есть, не ссылается на себя, цикла нет, родитель не исключён `form.exclude`. Автовывода
  зависимости по внешнему ключу нет. Со списком из реестра `createForm` (`form.fieldType = "Select.<Имя>"`) `dependsOn`
  и `deps` доходят до компонента; автоформа без ключа реестра поле блокирует и очищает, но список не фильтрует.
- **`CascadingSelect`** — `@deprecated`, оставлен как есть (см. ниже).

### Свой рендер опций: `renderOption`, `renderValue`, `textValue`, `data` (v2.19.0+)

Опция несёт типизированные данные приложения (`data`), а рисовать её можно любым узлом. Chakra-скин
(`@letar/forms`) и shadcn-скин (`@letar/forms-shadcn`), `Form.Field.Select` и `Form.Field.Combobox`.

| Проп / поле опции | Где              | Описание                                                                                                    |
| ----------------- | ---------------- | ----------------------------------------------------------------------------------------------------------- |
| `data`            | опция            | Данные приложения. `TData` выводится из `options` и попадает в render-функции                               |
| `textValue`       | опция            | Строковая форма: поиск, typeahead, подпись в триггере. Нужна, если `label` — не строка                      |
| `renderOption`    | Select, Combobox | `(option, { selected, disabled }) => ReactNode` — содержимое пункта; рамку (подсветка, галочка) рисует скин |
| `renderValue`     | только Select    | `(option) => ReactNode` — подпись выбранного в триггере; `null`/`''` — откат к тексту опции                 |
| `getTextValue`    | только Combobox  | `(item) => string` — строковая форма элемента `useQuery`; у `renderOption` `option.data` — сам элемент      |

```tsx
<Form.Field.Select
  name="cityId"
  options={cities.map((c) => ({ value: c.id, label: c.name, data: c }))}
  renderOption={(o) => (
    <span>
      {o.label} <small>{o.data?.region}</small>
    </span>
  )}
  renderValue={(o) => <b>{o.data?.name}</b>}
/>
```

- Нестроковый `label` больше **не сплющивается в строку**: пункт рисует узел как есть. Без
  `textValue` поиск, typeahead и подпись в триггере идут по `value` — в dev-режиме поле один раз
  предупредит в консоли.
- `renderValue` рисуется внутри `<button>` (триггер): только фразовое содержимое, без кнопок и ссылок.
  Пока ничего не выбрано, виден `placeholder`.
- Служебный пункт «+ Добавить…» через `renderOption` не проходит; `onCreate` может вернуть `data`.
- У Combobox `renderValue` нет: в инпуте — обычный текст (`textValue`/`getTextValue`/строковый `label`).
- Подсветку (`highlighted`) в `state` не передаём — оба скина ставят `[data-highlighted]`, стилизуйте CSS.
- ⚠️ **Изменение поведения:** пункты с `label`-узлом раньше показывали `value`, теперь — узел.

### Правка записи из поля: `onUpdate`, `Select.EditButton`, `Select.CreateButton` (v2.20.0+)

Карандаш у каждого пункта списка и у выбранного значения: приложение открывает своё окно правки
(server action — на его стороне) и возвращает сохранённую запись. Chakra-скин и shadcn-скин,
`Form.Field.Select` и `Form.Field.Combobox`.

| Проп / поле                                      | Где              | Описание                                                                                                         |
| ------------------------------------------------ | ---------------- | ---------------------------------------------------------------------------------------------------------------- |
| `onUpdate`                                       | Select, Combobox | `(option) => Promise<{ label, value, data? } \| null>`; `null` — пользователь отказался                          |
| `editable: false`                                | опция            | Прячет карандаш у системной записи. У Combobox с `useQuery` — `getEditable={(item) => boolean}`                  |
| `createItem={false}`                             | Select, Combobox | Убирает служебный пункт «+ Добавить…» — кнопку ставят сами (`listFooter`, `renderOption`, `renderEmpty`)         |
| `listFooter`                                     | Select, Combobox | Свой низ списка после пунктов; в Chakra «прилипает» к нижнему краю                                               |
| `renderEmpty`                                    | только Combobox  | `({ search }) => ReactNode` — содержимое состояния «ничего не найдено»; с `onCreate` пункт создания идёт под ним |
| `Form.Field.Select.EditButton` / `.CreateButton` | Select           | Кнопки для своего `renderOption`/`listFooter`. Те же слоты — `Form.Field.Combobox.*`; принимают `asChild`        |

```tsx
<Form.Field.Select
  name="workTypeId"
  options={workTypes.map((w) => ({ value: w.id, label: w.name, data: w, editable: !w.system }))}
  onUpdate={async (option) => {
    const saved = await openWorkTypeDialog(option.data) // окно приложения + его server action
    return saved ? { label: saved.name, value: saved.id, data: saved } : null
  }}
/>
```

- **Начальное значение окна правки — строка, не `option.label`.** `label` в `onUpdate` — `ReactNode` (подпись
  бывает иконкой с текстом), в `<input defaultValue>` его не поставить. Текст опции даёт `getOptionText` — тот же,
  по которому поле ищет: `textValue`, иначе строковая или числовая подпись, иначе `String(value)`.

  ```tsx
  import { getOptionText } from '@letar/forms' // или '@letar/forms-shadcn'

  onUpdate={async (option) => {
    const saved = await openDialog({ name: getOptionText(option), record: option.data })
    return saved ? { label: saved.name, value: saved.id, data: saved } : null
  }}
  ```

- **Тот же `value`** — правка подписи: подпись обновляется сразу, форма **не** становится dirty.
  **Другой `value`** — запись заменена (copy-on-write): выбранное значение переезжает на новое.
- Правка лежит поверх `options` приложения, пока оно не перезапросит список (пришла свежая подпись —
  наложение снимается). Пока `options = []` (идёт загрузка), наложение не сбрасывается.
- Список закрывается до окна приложения; из пункта фокус возвращается на триггер. Пока действие идёт,
  карандаши `disabled`, повторные запуски игнорируются. `reject` не глотается (unhandled rejection → GlitchTip).
- **F2** (на ноутбуках — Fn+F2) на подсвеченном пункте или на выбранном значении правит запись. В React shadcn также работает F2.
- Карандаш в пункте — вне Tab-порядка и скрыт от скринридеров (иначе Enter выберет пункт, а фокус прыгнет на
  кнопку); у значения — обычная кнопка в Tab-порядке, соседом триггера (в `<button>` вложенная кнопка невалидна).
  На устройствах без hover карандаш виден всегда.
- ⚠️ **Свой `renderOption` — свои кнопки:** карандаш по умолчанию рисуется только когда `renderOption` не задан.
  Внутри своего рендера поставь `<Form.Field.Select.EditButton />`. Внутри `renderValue` слоты не рисуются
  (там `<button>`) — dev-предупреждение.
- ⚠️ `EditButton`/`CreateButton` вне поля, без `onUpdate`/`onCreate` — рисуют `null` и один раз пишут в консоль в dev.
- ⚠️ Окно приложения не должно содержать вложенный `<form>` внутри формы поля — нативный `<form>` в `<form>`
  невалиден; окно живёт в портале приложения.
- Обёртки из `createForm()` (`extraSelects`/`extraComboboxes`) должны пробрасывать `onUpdate`/`createItem`/`listFooter`.
- У Combobox с `useQuery` карандаш у значения виден, пока выбранный элемент есть в загруженной странице.

### `onCreate` — создать запись справочника, не уходя из формы (v2.17.0+)

Проп `onCreate` есть у `Form.Field.Select` и `Form.Field.Combobox` (Chakra-скин и shadcn-скин).
Обёртки из `createForm()` (`extraSelects`/`extraComboboxes`) должны пробрасывать его дальше.

| Проп          | Тип                                                     | Описание                                                                          |
| ------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `onCreate`    | `(search: string) => Promise<{ label; value } \| null>` | Приложение открывает своё окно создания и возвращает новую опцию или `null`       |
| `createLabel` | `string`                                                | Глагол пункта создания («Добавить» по умолчанию, локализуется `FormI18nProvider`) |

- **Select** — в конец списка добавляется пункт создания. В React `onCreate` получает строку поиска или `''`, если она пуста.
- **Combobox** — пока поисковый текст непустой и точного совпадения с подписью нет, список
  заканчивается пунктом «+ Добавить "<текст>"»; `onCreate` получает этот текст. Работает и со
  статичными `options`, и с `loadOptions`. В Chakra доступен также `useQuery`.
- Вернули `{ label, value }` — опция добавляется в список и выбирается. Вернули `null` — значение
  не меняется (Combobox сохраняет текст поиска).
- Служебный пункт в данные формы не попадает. Повторный выбор, пока `onCreate` не завершился,
  игнорируется. Ошибка `onCreate` не глотается — всплывает как unhandled rejection.
- Созданная опция живёт, пока поле смонтировано. Когда `options` приложения уже содержат то же
  значение (справочник перезагрузили), побеждает опция приложения — дубля нет.

```tsx
<Form.Field.Combobox
  name="categoryId"
  options={categories}
  onCreate={async (name) => {
    const created = await openCategoryDialog({ name })
    return created ? { label: created.name, value: created.id } : null
  }}
/>
```

В Vue, Vue + shadcn и Angular создание записи доступно в Select и Combobox. См. [матрицу адаптеров](#combobox-parity).

**Своя обёртка над Select/Combobox должна пробрасывать `onCreate` (и `createLabel`).** Обёртка,
которая собирает `options` сама (`useQuery`, async-Combobox) и принимает узкий набор пропсов,
молча теряет `onCreate` — поле рендерится без пункта «+ Добавить…», ошибки нет. Пробрасывайте
остаток пропсов и не перезаписывайте `options`, полученные из запроса:

```tsx
function CategoryCombobox({ name, ...rest }: CategoryComboboxProps) {
  const { data = [] } = useQuery(categoriesQuery)
  const options = data.map((c) => ({ label: c.name, value: c.id }))
  // ...rest содержит onCreate/createLabel; после создания приложение инвалидирует запрос,
  // и в списке остаётся одна запись — опция приложения побеждает созданную локально
  return <Form.Field.Combobox name={name} options={options} {...rest} />
}
```

Для фабрики async-Combobox (`createActionCombobox` и подобные) правило то же: пропсы поля,
которых фабрика не знает, идут в поле без изменений.

## Множественный выбор

| Компонент                 | Описание                   |
| ------------------------- | -------------------------- |
| `Form.Field.Checkbox`     | Чекбокс                    |
| `Form.Field.CheckboxCard` | Card-based multi selection |
| `Form.Field.Switch`       | Переключатель              |
| `Form.Field.Tags`         | Ввод тегов                 |
| `Form.Field.YesNo`        | Бинарный выбор Да/Нет      |

## Специализированные

| Компонент                | Описание                                                                 |
| ------------------------ | ------------------------------------------------------------------------ |
| `Form.Field.Auto`        | Автоопределение типа из Zod схемы                                        |
| `Form.Field.PinInput`    | Ввод PIN/OTP кода                                                        |
| `Form.Field.OTPInput`    | Код с повторной отправкой. Для букв и цифр задайте `type="alphanumeric"` |
| `Form.Field.ColorPicker` | Выбор цвета                                                              |
| `Form.Field.FileUpload`  | Загрузка файлов                                                          |
| `Form.Field.Phone`       | Телефон с маской                                                         |
| `Form.Field.MaskedInput` | Универсальная маска                                                      |
| `Form.Field.Address`     | Адрес с автодополнением (DaData)                                         |
| `Form.Field.City`        | Город: справочник России с поиском или подсказки DaData                  |
| `Form.Field.Signature`   | Цифровая подпись (canvas draw + typed)                                   |
| `Form.Field.CreditCard`  | Данные банковской карты                                                  |
| `Form.Field.EditIntent`  | Замена значения без передачи старого (API key/Client Secret)             |

## Опросные поля

| Компонент                 | Описание                                            |
| ------------------------- | --------------------------------------------------- |
| `Form.Field.Likert`       | Шкала Лайкерта (согласие, 5-7 пунктов)              |
| `Form.Field.MatrixChoice` | Матричный выбор для опросов (radio/checkbox/rating) |

## Табличные поля

| Компонент                | Описание                                              |
| ------------------------ | ----------------------------------------------------- |
| `Form.Field.TableEditor` | Инлайн-редактируемая таблица с Excel-paste            |
| `Form.Field.DataGrid`    | Большая таблица с TanStack Table (пагинация, фильтры) |

## Документные поля (Россия)

| Компонент                        | Описание                                                   | Маска            |
| -------------------------------- | ---------------------------------------------------------- | ---------------- |
| `Form.Document.INN`              | ИНН (10 или 12 цифр с контрольной суммой)                  | `999999999999`   |
| `Form.Document.BIK`              | БИК (9 цифр, начинается с "04")                            | `999999999`      |
| `Form.Document.OGRN`             | ОГРН (13 цифр с контрольной суммой)                        | `9999999999999`  |
| `Form.Document.SNILS`            | СНИЛС (11 цифр, формат XXX-XXX-XXX YY)                     | `999-999-999 99` |
| `Form.Document.KPP`              | КПП (9 символов)                                           | `*********`      |
| `Form.Document.Passport`         | Паспорт РФ (серия + номер)                                 | `99 99 999999`   |
| `Form.Document.BankDetails`      | Реквизиты получателя с проверкой счетов по БИК             | Объект           |
| `Form.Document.PlateNumber`      | Регистрационный номер с нормализацией похожих букв         | `А 123 ВС 77`    |
| `Form.Document.BankAccount`      | Расчётный счёт (20 цифр)                                   | 20 цифр          |
| `Form.Document.CorrAccount`      | Корр. счёт (20 цифр, начинается с "301")                   | 20 цифр          |
| `Form.Document.ForeignPassport`  | Загранпаспорт (серия 2 + номер 7)                          | `99 9999999`     |
| `Form.Document.DepartmentCode`   | Код подразделения (6 цифр)                                 | `999-999`        |
| `Form.Document.BirthCertificate` | Свидетельство о рождении (без маски, нормализация на blur) | —                |

## Утилитарные поля

| Компонент               | Описание                                          |
| ----------------------- | ------------------------------------------------- |
| `Form.Field.Hidden`     | Скрытое поле (UTM, referral, ID)                  |
| `Form.Field.Calculated` | Вычисляемое поле с автопересчётом из зависимостей |

---

## Form.Field.PlainText — Редактор обычного текста

Подключается через `import { FieldPlainText } from '@letar/forms/plain-text'` и
`createForm({ extraFields: { PlainText: FieldPlainText } })`. Нужны optional peers
`@tiptap/react` и `@tiptap/pm` версии 3. Поле не входит в core.

Значение — обычная строка, включая пустые строки, пробелы и переводы строк; CRLF
нормализуется в LF. HTML при вставке игнорируется, форматирования в документе нет.
Enter вставляет `\n`; composition до завершения не публикуется в форму.

`minHeight`, `borderless` и `hideLabel` задают внешний вид; `editorRef` получает
`PlainTextEditorHandle` с undo/redo/insertText/getSelection/setSelection/breakHistory.
`onHistoryChange` управляет кнопками, `onTransaction` позволяет приложению согласовать
историю нескольких полей. Смена `baselineKey` назначает восстановленный черновик
новым исходным состоянием. Равное внешнее value не очищает undo после сохранения.

Полный API и примеры — [plain-text.md](./plain-text.md).

## Form.Field.RichText — WYSIWYG редактор (v0.51.0+)

> **С 3.0.0** поле не входит в ядро. Подключается в `createForm`: `extraFields: { RichText: FieldRichText }`, импорт из `@letar/forms/rich-text` (нужны `@tiptap/*`). Ключ совпадает с именем поля. Без регистрации `AppForm.Field.RichText` — ошибка typecheck, а `fieldType: 'richText'` в автоформе рисует Textarea и пишет в dev-консоль одно предупреждение на поле. Миграция — [MIGRATION-3.md](./MIGRATION-3.md).

WYSIWYG редактор на базе Tiptap с опциональной загрузкой изображений:

```tsx
// Базовое использование (без изображений)
<Form.Field.RichText name="content" label="Контент" />

// С загрузкой изображений
<Form.Field.RichText
  name="content"
  label="Контент"
  imageUpload={{
    endpoint: '/api/upload',      // URL endpoint для загрузки
    category: 'CONTENT',          // Категория изображения (опционально)
    maxSize: 10 * 1024 * 1024,    // Максимум 10MB (по умолчанию)
  }}
  toolbarButtons={['bold', 'italic', 'link', 'image']}
/>
```

**Props:**

| Prop             | Тип                 | Default         | Описание                          |
| ---------------- | ------------------- | --------------- | --------------------------------- |
| `minHeight`      | `string \| number`  | `'150px'`       | Минимальная высота редактора      |
| `maxHeight`      | `string \| number`  | -               | Максимальная высота (со скроллом) |
| `showToolbar`    | `boolean`           | `true`          | Показывать панель инструментов    |
| `toolbarButtons` | `ToolbarButton[]`   | все кроме image | Кнопки в панели                   |
| `outputFormat`   | `'html' \| 'json'`  | `'html'`        | Формат вывода                     |
| `imageUpload`    | `ImageUploadConfig` | -               | Конфигурация загрузки изображений |

**ImageUploadConfig:**

```typescript
interface ImageUploadConfig {
  endpoint: string // URL endpoint для загрузки (обязателен)
  category?: string // Категория изображения
  maxSize?: number // Максимальный размер в байтах (по умолчанию 10MB)
  acceptTypes?: string[] // Разрешённые типы (по умолчанию ['image/*'])
}
```

**Доступные кнопки тулбара:**

`bold`, `italic`, `underline`, `strike`, `code`, `heading1`, `heading2`, `heading3`, `bulletList`, `orderedList`, `blockquote`, `link`, `image`, `undo`, `redo`

---

## Form.Field.Auto — Автоопределение типа (v0.43.0+)

Автоматически выбирает компонент поля на основе типа в Zod схеме:

```tsx
const Schema = z.object({
  firstName: z.string(),      // → FieldString
  age: z.number(),            // → FieldNumber
  isActive: z.boolean(),      // → FieldCheckbox
  role: z.enum(['user', 'admin']), // → FieldNativeSelect
  createdAt: z.date(),        // → FieldDate
})

<Form schema={Schema} initialValue={data} onSubmit={save}>
  <Form.Field.Auto name="firstName" />
  <Form.Field.Auto name="age" />
  <Form.Field.Auto name="isActive" />
  <Form.Field.Auto name="role" />
  <Form.Field.Auto name="createdAt" />
</Form>
```

**Маппинг типов:**

| Zod тип                  | Компонент         |
| ------------------------ | ----------------- |
| `z.string()`             | FieldString       |
| `z.number()` / `z.int()` | FieldNumber       |
| `z.boolean()`            | FieldCheckbox     |
| `z.date()`               | FieldDate         |
| `z.enum([...])`          | FieldNativeSelect |

**Auto-label:** Если label не указан, генерируется из имени поля: `"firstName"` → `"First Name"`.

---

## Form.Field.Select — группировка опций (v2.14.7+)

`getGroup` группирует статичные `options` по ключу — симметрично `getGroup` у
`Form.Field.Combobox`, но без async-обёртки:

```tsx
<Form.Field.Select
  name="category"
  options={categories}
  getGroup={(opt) => opt.parentLabel}
/>
```

Опции без группы (или без `getGroup` вовсе) рендерятся плоским списком — поведение по умолчанию
не меняется. Реализовано на уровне `UIKit`-контракта (`@letar/forms-core/uikit`), доступно
только Chakra-скину (`@letar/forms`).

---

## Form.Field.CascadingSelect — Каскадный выбор (v0.42.0+)

> ⚠️ **Устарел.** Для новых форм — `dependsOn` у `Form.Field.Select`/`Form.Field.Combobox` (см. «Зависимые поля: `dependsOn`»):
> без гонок запросов, с поиском, `onCreate`/`onUpdate`, `deps` во всех загрузчиках и очисткой только по правке родителя.
> `CascadingSelect` очищает значение эффектом при любой смене родителя (в том числе при восстановлении черновика) и не
> отменяет устаревшие запросы; поведение не менялось и не изменится.

Загружает опции динамически на основе значения другого поля:

```tsx
<Form.Field.Select
  name="country"
  label="Страна"
  options={countries}
/>

<Form.Field.CascadingSelect
  name="city"
  label="Город"
  dependsOn="country"
  loadOptions={async (countryCode) => {
    if (!countryCode) return []
    const cities = await fetchCities(countryCode)
    return cities.map(c => ({ label: c.name, value: c.id }))
  }}
  placeholderWhenDisabled="Сначала выберите страну"
  clearOnParentChange
  disableWhenParentEmpty
/>
```

**Props:**

- `dependsOn` — имя родительского поля
- `loadOptions` — функция загрузки опций
- `clearOnParentChange` — очищать значение при изменении родителя (по умолчанию `true`)
- `disableWhenParentEmpty` — блокировать при пустом родителе (по умолчанию `true`)
- `placeholderWhenDisabled` — placeholder для заблокированного состояния
- `initialOptions` — начальные опции до загрузки

---

## RadioCard с keyboard navigation (v0.32.0+)

```tsx
<Form.Field.RadioCard
  name="role"
  keyboardNavigation // Включить стрелки с cycling
  options={[
    { value: 'student', label: 'Ученик' },
    { value: 'instructor', label: 'Инструктор' },
  ]}
/>
```

При включённом `keyboardNavigation` стрелки влево/вправо циклически переключают опции.

---

## Form.Field.ImageChoice — Визуальный выбор (v0.72.0+)

Выбор из карточек с изображениями (стили, продукты, категории):

```tsx
<Form.Field.ImageChoice
  name="style"
  options={[
    { value: 'modern', label: 'Modern', image: '/modern.jpg' },
    { value: 'classic', label: 'Classic', image: '/classic.jpg', description: 'Timeless design' },
  ]}
  columns={3}
  multiple={false}
/>
```

**Props:** `options` (обязательно), `columns` (default: 3), `multiple` (default: false).
**Значение:** `string` (single) или `string[]` (multiple).

---

## Form.Field.YesNo — Бинарный выбор (v0.72.0+)

Две большие кнопки для ответа Да/Нет:

```tsx
<Form.Field.YesNo
  name="consent"
  label="Согласны с условиями?"
  yesLabel="Согласен"
  noLabel="Отказываюсь"
  variant="emoji" // 'buttons' | 'thumbs' | 'emoji'
/>
```

**Значение:** `boolean`.

---

## Form.Field.Likert — Шкала Лайкерта (v0.72.0+)

Шкала согласия с текстовыми якорями:

```tsx
<Form.Field.Likert
  name="satisfaction"
  label="Оцените удовлетворённость"
  anchors={['Полностью не согласен', 'Не согласен', 'Нейтрально', 'Согласен', 'Полностью согласен']}
  showNumbers={true}
/>
```

**Значение:** `number` (1-based index).

---

## Form.Field.MatrixChoice — Матричный выбор (v0.73.0+)

Таблица вопросов × ответов (как в Google Forms):

```tsx
<Form.Field.MatrixChoice
  name="feedback"
  rows={[
    { value: 'speed', label: 'Скорость доставки' },
    { value: 'quality', label: 'Качество товара' },
  ]}
  columns={[
    { value: '1', label: 'Плохо' },
    { value: '3', label: 'Нормально' },
    { value: '5', label: 'Отлично' },
  ]}
  variant="radio" // 'radio' | 'checkbox' | 'rating'
/>
```

**Значение:** `Record<string, string | string[]>`.

---

## Form.Field.TableEditor — Табличный редактор (v0.68.0+)

> **С 3.0.0** поле не входит в ядро. Подключается в `createForm`: `extraFields: { TableEditor: FieldTableEditor }`, импорт из `@letar/forms/table-editor` (нужны `@dnd-kit/*`). Ключ совпадает с именем поля. Миграция — [MIGRATION-3.md](./MIGRATION-3.md).

Инлайн-редактируемая таблица для массивов:

```tsx
<Form.Field.TableEditor
  name="items"
  columns={[
    { name: 'product', width: '40%' },
    { name: 'qty', width: '15%', align: 'right' },
    { name: 'price', width: '15%', align: 'right' },
    { name: 'total', computed: (row) => row.qty * row.price, label: 'Итого' },
  ]}
  sortable={true}
  footer={[{ column: 'total', aggregate: 'sum', label: 'Итого:' }]}
  addLabel="Добавить товар"
/>
```

**Возможности:** клик по ячейке → inline editing, Tab/Enter навигация, copy-paste из Excel (TSV), drag & drop сортировка строк, computed columns, footer aggregates (sum/avg/count/min/max), массовое удаление через чекбоксы.

---

## Form.Field.DataGrid — TanStack Table (v0.75.0+)

> **С 3.0.0** поле не входит в ядро. Подключается в `createForm`: `extraFields: { DataGrid: FieldDataGrid }`, импорт из `@letar/forms/data-grid` (нужны `@tanstack/react-table`, `@tanstack/react-virtual`). Ключ совпадает с именем поля. Миграция — [MIGRATION-3.md](./MIGRATION-3.md).

Большие таблицы с пагинацией, сортировкой, фильтрами:

```tsx
<Form.Field.DataGrid
  name="employees"
  columns={[
    { name: 'name', editable: true, filter: 'text' },
    { name: 'salary', editable: true, filter: 'range', align: 'right' },
    { name: 'department', editable: true, filter: 'select' },
  ]}
  pageSize={20}
  rowSelection
  virtualized={false}
/>
```

**Возможности:** пагинация или виртуализация (1000+ строк), inline filters (text/range/select/date), клик-для-редактирования, CSV export, column resize, diff highlighting.

---

## Form.Document.\* — Документные поля (v0.76.0+)

Российские документы с масками и валидацией контрольных сумм. Импорт:

```typescript
import { zRu } from '@letar/forms/validators/ru'
```

```tsx
<Form.Document.INN name="inn" label="ИНН" />
<Form.Document.BIK name="bik" label="БИК" />
<Form.Document.OGRN name="ogrn" label="ОГРН" />
<Form.Document.SNILS name="snils" label="СНИЛС" />
<Form.Document.KPP name="kpp" label="КПП" />
<Form.Document.Passport name="passport" label="Паспорт" />
<Form.Document.BankAccount name="account" label="Расчётный счёт" />
<Form.Document.CorrAccount name="corrAccount" label="Корр. счёт" />
<Form.Document.ForeignPassport name="foreignPassport" label="Загранпаспорт" />
<Form.Document.DepartmentCode name="departmentCode" label="Код подразделения" />
<Form.Document.BirthCertificate name="birthCertificate" label="Свидетельство о рождении" />
```

Каждое поле автоматически добавляет маску ввода (кроме `BirthCertificate` — переменная длина
римской части серии делает структурную маску вредной, MASK_ENGINE.md §5.3/§7.1; нормализация
гомоглифов и разделителей происходит на потере фокуса), иконку и проверку формата.

**Zod-валидаторы** (12 штук) доступны через `zRu`:

- `zRu.inn()`, `zRu.bik()`, `zRu.ogrn()`, `zRu.snils()`, `zRu.kpp()`
- `zRu.passport()`, `zRu.bankAccount()`, `zRu.corrAccount()`, `zRu.ogrnip()`
- `zRu.foreignPassport()`, `zRu.departmentCode()`, `zRu.birthCertificate()`

---

## Form.Field.Hidden — Скрытое поле (v0.74.0+)

Невидимое поле, участвующее в form state:

```tsx
<Form.Field.Hidden name="utm_source" value={searchParams.get('utm_source')} />
<Form.Field.Hidden name="referralCode" value="ABC123" />
```

Не рендерит DOM-элементы. Синхронизирует prop `value` с form state.

---

## Form.Field.Calculated — Вычисляемое поле (v0.70.0+)

Автопересчёт из зависимых полей:

```tsx
<Form.Field.Calculated
  name="total"
  compute={(values) => values.price * values.qty}
  format={(v) => `${v.toLocaleString()} ₽`}
  deps={['price', 'qty']}
/>
```

**Props:** `compute` (обязательно), `deps` (зависимости), `format` (форматирование), `hidden` (без рендера).

### Количество с единицами и габариты

В Chakra соберите `Number` и `Select`, а для вычислений храните массу в граммах и размеры
в миллиметрах. `Form.Watch` переводит ручную правку в базовую единицу. При смене единицы
показывайте значение из базы и обновляйте ключ `Number` вместе с единицей. Базовое число
сохраняется при переключении. Используйте `undefined` для очищенного значения и `0` для нуля.

В рецепте из `/calculated-demo` строка «1,25 кг» соответствует 1250 г. Дробные граммы,
дробные миллиметры и значения за пределами диапазона показывают ошибку. Для объёма
`Calculated` перемножает длину, ширину и высоту в миллиметрах и делит произведение
на 1 000 000. Из 100 мм × 20 см × 0,3 м получается 6 л.

---

## Form.Field.EditIntent — Замена значения без передачи старого (v2.8.0+)

Для секретов, которые сервер не может (или не должен) вернуть клиенту повторно — API-ключ,
Client Secret и т.п. View mode показывает только безопасный `displayValue` (маска вида
`************P9x4`) и кнопку «Заменить». Клик атомарно переводит поле в edit mode и монтирует
дочернее поле; «Отмена» атомарно возвращает view mode, дочерний ввод размонтируется вместе со
своим значением.

```tsx
const ApiKeyEditSchema = z.object({
  apiKey: editIntentValueSchema(z.string().min(20)),
}).strip()

<Form.Field.EditIntent name="apiKey" displayValue="************P9x4" emptyValue="">
  <Form.Field.Password name="apiKey.value" autoComplete="new-password" />
</Form.Field.EditIntent>
```

Значение в форме — `EditIntentValue<T>` из `@letar/forms-core/edit-intent`:
`{ isEdited: false; value: null } | { isEdited: true; value: T }`. `isEdited` — пользовательский
intent, а не производная от `isDirty`: старый secret намеренно неизвестен клиенту, сравнивать
значения не с чем. Server action обновляет значение только при `isEdited: true`.

**Props:** `displayValue` (обязательно), `emptyValue` (обязательно — старт дочернего поля),
`editLabel` (по умолчанию «Заменить»), `cancelLabel` (по умолчанию «Оставить текущее»),
`sensitive` (по умолчанию `true` — потребитель обязан вручную исключить `${name}.value` из
`useFormPersistence({ excludeFields })`/`Form.UrlSync`/аналитики, общего автоматического
redaction-слоя на всю форму пока нет), `children` (обязательно — дочернее поле для edit mode).

**FromSchema/AutoFields:** через meta `fieldType: 'editIntent'` с обязательным
`fieldProps.innerField` (`'Password'` | `'String'`) и `fieldProps.displayValue` — без обоих полей
рендерится предупреждение в dev-консоли и `Form.Field.String`-фоллбек, автоугадывание типа
намеренно не поддерживается (составное значение секрета не должно определяться эвристикой).

---

## Form.Field.Slug — URL-слаг из соседнего поля (v2.12.0+)

Текстовое поле-«зеркало»: пока пользователь не отредактировал его руками, значение — это
`slugify(values[source])`, пересчитываемый на каждое изменение поля-источника (обычно
«Название»). Первая же ручная правка самого слага выключает зеркалирование навсегда для этой
формы — иначе правку затирало бы следующей буквой в названии. Кнопка «↺» рядом с полем
(появляется, когда зеркалирование выключено) включает его обратно и сразу пересчитывает значение.

```tsx
<Form.Field.String name="name" label="Название" />
<Form.Field.Slug name="slug" source="name" label="URL" />
```

**На форме редактирования** (слаг уже непустой при монтировании — у записи опубликованный адрес)
зеркалирование по умолчанию **выключено**: молча менять уже используемый внешними ссылками URL
при правке названия нельзя. Включить — `syncOnEdit`:

```tsx
<Form.Field.Slug name="slug" source="name" label="URL" syncOnEdit={!isPublished} />
```

**Props:** `source` (обязательно — имя соседнего поля в той же группе), `syncOnEdit` (по
умолчанию `false`), `slugify` (кастомная функция, по умолчанию `slugify()` из
`@letar/format-utils`, транслитерация кириллицы по ГОСТ 7.79-2000), `maxLength`, `autoComplete`.

---

## Связанные документы

- [README.md](../README.md) — обзор библиотеки
- [form-level.md](./form-level.md) — Form-level компоненты
- [analytics.md](./analytics.md) — Аналитика форм

---

**Последнее обновление:** 2026-04-04

## Form.Document.PlateNumber

Поле Chakra хранит номер без пробелов. Ввод `A 123 BC 77` сохраняется как `А123ВС77`,
а в поле отображается `А 123 ВС 77`. Регион состоит из двух или трёх цифр.
Неподдерживаемые символы остаются видимыми с предупреждением формата.

```tsx
import { Form } from '@letar/forms'
import { zRu } from '@letar/forms/validators/ru'
import { z } from 'zod/v4'

const schema = z.object({ plate: zRu.plateNumber() })

<Form schema={schema} initialValue={{ plate: '' }} onSubmit={save}>
  <Form.Document.PlateNumber name="plate" label="Госномер" />
  <Form.Button.Submit>Сохранить</Form.Button.Submit>
</Form>
```

Для запрета отправки некорректного номера используйте схему `zRu.plateNumber()`.
Она проверяет форму записи. Другие адаптеры могут использовать валидатор и нормализатор из ядра.

При замене отдельного контролируемого ввода сверяйте контракты `value` и `onChange`.
Для самостоятельного ввода используйте нормализатор ядра, а для поля внутри `Form` —
`Form.Document.PlateNumber`. Если локальная обёртка удаляла лишние знаки, обновите обработку
ошибок на время редактирования. Существующие сохранённые значения требуют отдельной проверки
перед миграцией.

## Form.Document.BankDetails

`name` задаёт путь к объекту `{ recipientName, inn?, bik, account, bankName, corrAccount }`.
Все номера — строки. Физлицу ИНН можно не указывать, для ИП нужны 12 цифр, для организации 10.
При изменении БИК пересчитываются контрольные суммы обоих счетов.

```tsx
<Form.Document.BankDetails
  name="payment"
  recipientType="individual"
  banks={[{ bankName: 'Demo Bank', branch: 'North', bik: '049925225', corrAccount: '30101810400000000225' }]}
/>
```

`banks` — массив записей справочника приложения для локального поиска по названию, филиалу, БИК
или корсчёту. При нескольких совпадениях выберите нужную запись. Для удалённого поиска
передайте `resolveBank(bik, signal)`, возвращающий `{ bankName, corrAccount }` либо `null`
сразу или в Promise. Полный БИК сначала ищется в локальном списке. Вручную можно
заполнить все поля, в том числе при ошибке поиска. Используйте актуальный справочник
Банка России и повторяйте проверки на сервере. Контрольная сумма не подтверждает принадлежность счёта.
