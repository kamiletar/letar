# Формы в React: сколько кода нужно для двух полей?

> Примеры независимы. Для Chakra UI подключите провайдер из [быстрого старта](00-quick-start.md). В Next.js компоненты с хуками поместите в клиентский модуль.

> **Уровень сложности:** Простой

**TL;DR:**

- В форме входа на React мы вручную управляем состоянием, валидацией и отправкой. В примере с @letar/forms часть этой работы выполняет библиотека.
- Сравним пять библиотек по девяти типовым задачам.
- Декларативный подход (схема = источник правды) устраняет большинство из них.

**Кому полезно:**

- Junior: поймёте, почему ваши формы разрастаются и как этого избежать
- Middle: сравните подходы популярных библиотек к валидации и вёрстке
- Senior: оцените архитектуру Compound Components + Zod .meta() как альтернативу JSON-конфигам

---

> Первая статья из цикла «@letar/forms — от боли к декларативным формам». В цикле рассказываем, как мы построили form-библиотеку на 50+ компонентов, отделили вёрстку от логики и пришли к open-source.

---

![Ошибки имени и адреса в форме из быстрого старта](images/01-validation.png)

## Форма входа на React

Вы открываете новый проект, создаёте первый компонент — и через 15 минут уже пишете форму. Email, пароль. Два поля. Казалось бы, что может пойти не так?

```tsx
import { type FormEvent, useState } from 'react'

type LoginValues = { email: string; password: string }
type LoginErrors = Partial<Record<keyof LoginValues | 'form', string>>

function LoginForm({ login }: { login: (values: LoginValues) => Promise<void> }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<LoginErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const validate = () => {
    const newErrors: LoginErrors = {}
    if (!email) { newErrors.email = 'Обязательное поле' }
    else if (!/\S+@\S+/.test(email)) { newErrors.email = 'Некорректный email' }
    if (!password) { newErrors.password = 'Обязательное поле' }
    else if (password.length < 8) { newErrors.password = 'Минимум 8 символов' }
    return newErrors
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const validationErrors = validate()
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }
    setErrors({})
    setIsSubmitting(true)
    try {
      await login({ email, password })
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : 'Не удалось войти' })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit}>
      <div>
        <label htmlFor="email">Email</label>
        <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        {errors.email && <span className="error">{errors.email}</span>}
      </div>
      <div>
        <label htmlFor="password">Пароль</label>
        <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        {errors.password && <span className="error">{errors.password}</span>}
      </div>
      {errors.form && <div className="error">{errors.form}</div>}
      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Загрузка...' : 'Войти'}
      </button>
    </form>
  )
}
```

В этом примере остаются за рамками:

- Валидации на blur
- Показа/скрытия пароля
- Accessibility (aria-атрибуты)
- Типизации TypeScript
- Сброса формы после отправки
- Обработки серверных ошибок на конкретных полях

Каждый из этих сценариев добавит собственную обвязку.

А теперь представьте форму из 20 полей. С условным отображением. С массивами. С мультистепом. С оффлайн-режимом. Каждый, кто работал с формами в продакшене, знает это чувство: «Ну не может же быть, что в 2026 году нет нормального решения».

---

## Подходы к React-формам

React не даёт форм как first-class примитив. Это создало экосистему библиотек, каждая из которых решает проблему по-своему:

### React Hook Form — король по инерции

**44K+ звёзд на GitHub, 15M+ скачиваний в неделю.**

Подход: uncontrolled-компоненты, минимальные ре-рендеры, `register` + `ref`.

```tsx
import { useForm } from 'react-hook-form'
export function EmailForm() {
  const save = () => console.info('Проверка пройдена')
  const { register, handleSubmit, formState: { errors } } = useForm<{ email: string }>()

  return (
    <form noValidate onSubmit={handleSubmit(save)}>
      <input
        type="email"
        aria-label="Email"
        {...register('email', { required: true, pattern: /\S+@\S+/ })}
      />
      {errors.email && <span>Введите корректный email</span>}
      <button type="submit">Сохранить</button>
    </form>
  )
}
```

**Плюсы:** Производительность, огромное сообщество, Zod-интеграция через resolver.
**Особенность:** при явном типе данных формы `register()` проверяет путь поля. Сложные вложенные пути по-прежнему приходится указывать в JSX.

### Formik — уходящая эпоха

**34K+ звёзд, но тренд на спад: 3M скачиваний vs 15M у RHF.**

Подход: controlled-компоненты, `<Field>` + `<ErrorMessage>`, Yup-валидация.

> Фрагмент. Нужны импорты и данные из контекста примера.

```tsx
<Formik initialValues={{ email: '' }} validationSchema={yupSchema} onSubmit={save}>
  <Form noValidate>
    <Field name="email" type="email" aria-label="Email" />
    <ErrorMessage name="email" />
    <button type="submit">Сохранить</button>
  </Form>
</Formik>
```

**Плюсы:** Простой ментальный модель, хорошая документация.
**Минусы:** Ре-рендеры на каждый keypress, не обновлялся активно, Yup вместо Zod.

### TanStack Form — новая надежда

**6K+ звёзд, быстро растёт. +8 позиций год-к-году в рейтингах.**

Подход: TypeScript-first, фреймворк-агностик, полная типобезопасность путей полей.

```tsx
import { useForm } from '@tanstack/react-form'
export function EmailField() {
  const form = useForm({
    defaultValues: { email: '' },
    onSubmit: async ({ value }) => {/* ... */},
  })

  return (
    <form.Field
      name="email"
      children={(field) => (
        <input
          value={field.state.value}
          onChange={(e) => field.handleChange(e.target.value)}
        />
      )}
    />
  )
}
```

**Плюсы:** `DeepKeys<FormValues>` — опечатка в имени поля = ошибка компиляции. Работает с React, Vue, Solid, Angular.
**Минусы:** Молодая экосистема, verbose API (каждое поле — render-prop), кривая обучения.

### Conform — серверный подход

**2.5K звёзд.** Для Remix/Next.js: progressive enhancement, работает без JavaScript.

### react-jsonschema-form — конфиг-машина

Генерирует формы из JSON Schema. Мощно, но негибко: кастомизация — боль.

### Сводная таблица: 9 проблем и кто их решает

| Проблема                  | RHF | Formik | TanStack | Conform | RJSF | @letar/forms |
| ------------------------- | --- | ------ | -------- | ------- | ---- | ------------ |
| 1. Дублирование валидации | ~   | ~      | ~        | ~       | +    | **+**        |
| 2. Бойлерплейт            | +   | +      | ~        | +       | +    | **+**        |
| 3. Ре-рендеры             | +   | -      | +        | +       | ~    | **+**        |
| 4. Типобезопасность       | ~   | -      | +        | ~       | -    | **+**        |
| 5. Расширяемость          | +   | +      | +        | ~       | ~    | **+**        |
| 6. Вложенные пути         | ~   | ~      | +        | ~       | +    | **+**        |
| 7. Консистентность стилей | -   | -      | -        | -       | +    | **+**        |
| 8. Submit-состояние       | ~   | ~      | +        | +       | ~    | **+**        |
| 9. Accessibility          | -   | -      | -        | ~       | ~    | **+**        |

`+` решает, `~` частично, `-` не решает

<details>
<summary>Что такое Compound Components (если не знакомы)</summary>

**Compound Components** — паттерн React, при котором родительский компонент управляет состоянием, а дочерние компоненты используют это состояние через Context. Пример из стандартной библиотеки — `<select>` и `<option>`: `<select>` хранит выбранное значение, `<option>` знает, выбран ли он.

В @letar/forms это `<Form>` (хранит состояние формы) и `<Form.Field.String>`, `<Form.Button.Submit>` и т.д. (обращаются к нему через контекст). Подробнее — в [статье про архитектуру](03-compound-components.md).

</details>

---

## Девять проблем, которые никто не решил целиком

Каждая библиотека сильна в 2-3 аспектах, но ни одна не закрывает все девять:

### 1. Дублирование валидации

Вот типичный код с React Hook Form + Zod:

> Для проверки по схеме установите `react-hook-form` и `@hookform/resolvers`.

```tsx
import { Field, Input } from '@chakra-ui/react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod/v4'
// schema.ts
const schema = z.object({
  email: z.email('Некорректный email').max(100),
})

// form.tsx
export function ControlledEmail() {
  const { control } = useForm<z.input<typeof schema>>({ resolver: zodResolver(schema) })
  return (
    <Controller
      name="email"
      control={control}
      render={({ field, fieldState }) => (
        <Field.Root invalid={Boolean(fieldState.error)}>
          <Field.Label>Email</Field.Label>
          <Input placeholder="user@example.com" type="email" maxLength={100} {...field} />
          <Field.HelperText>Используется для входа</Field.HelperText>
          <Field.ErrorText>{fieldState.error?.message}</Field.ErrorText>
        </Field.Root>
      )}
    />
  )
}
```

Три источника правды:

- **Zod:** правила валидации
- **JSX:** label, placeholder, helperText
- **HTML-атрибуты:** type, maxLength, min, max

Измените лимит в Zod — забудете обновить `maxLength`. Или наоборот. Рассинхронизация неизбежна.

### 2. Boilerplate

20% разработчиков называют главной проблемой форм **избыточную сложность**, ещё 15% — **boilerplate**. Каждое поле — это:

- Label
- Input с биндингами
- Обработка ошибок
- Helper text
- Wrapper для стилей

Для каждого поля повторяются подпись, подсказка и блок ошибки.

### 3. Ре-рендеры

Если хранить все значения в одном компоненте, каждое изменение вызывает его повторный рендер. Стоимость зависит от дерева компонентов и подписок. Её можно проверить в React Profiler.

### 4. Типобезопасность

RHF: `register('emial')` — тишина до рантайма.
TanStack Form решает это через `DeepKeys<T>`, но требует verbose render-props.
Идеал: компиляторная проверка имён полей **без** лишнего кода.

### 5. Расширяемость

Вам нужно поле «выбор города с автоподсказками из DaData». Или «расписание на неделю». Или «drag & drop массив с вложенными группами». Каждая библиотека скажет: «напишите кастомный компонент». Но интеграция с формой, валидацией, типами, стилями — это ваша проблема.

### 6. Вложенные пути — строковый ад

В реальном приложении данные вложенные. Заказ с клиентом, адресом и массивом товаров:

```tsx
import { useFieldArray, useForm } from 'react-hook-form'
type Order = {
  customer: { address: { city: string; street: string } }
  items: { product: string; quantity: number; variants: { size: string; color: string; price: number }[] }[]
}
export function OrderFields() {
  // Путь проверяется по типу Order.
  const { register, control } = useForm<Order>()

  const { fields } = useFieldArray({ control, name: 'items' })
  return (
    <>
      <input {...register('customer.address.city')} />
      <input {...register('customer.address.street')} />
      {fields.map((item, index) => (
        <div key={item.id}>
          <input {...register(`items.${index}.product`)} />
          <input {...register(`items.${index}.quantity`, { valueAsNumber: true })} />
          {/* Первый вариант товара. Для динамического списка нужен свой useFieldArray. */}
          <input {...register(`items.${index}.variants.0.size`)} />
          <input {...register(`items.${index}.variants.0.color`)} />
          <input {...register(`items.${index}.variants.0.price`, { valueAsNumber: true })} />
        </div>
      ))}
    </>
  )
}
```

Вложенный путь можно проверить типами React Hook Form. При добавлении уровня вложенности меняется каждый путь, который его использует.

А теперь представьте, что таких путей в форме 30. Каждый — конкатенация из 3-5 сегментов с индексами. Добро пожаловать в отладку.

### 7. Консистентность стилей — ручная обвязка каждого поля

Каждое поле формы — это не просто `<input>`. Это обвязка: label сверху, инпут посередине, ошибка снизу, подсказка, иконка, звёздочка обязательности. И эта обвязка должна быть одинаковой для _всех_ полей в приложении.

> Фрагмент Chakra UI 3 и React Hook Form. Контекст формы опущен.

```tsx
<Field.Root invalid={Boolean(errors.email)} required>
  <Field.Label>Email</Field.Label>
  <InputGroup startElement={<EmailIcon aria-hidden />}>
    <Input type="email" {...register('email')} placeholder="user@example.com" />
  </InputGroup>
  {errors.email
    ? <Field.ErrorText>{errors.email.message}</Field.ErrorText>
    : <Field.HelperText>Используется для входа</Field.HelperText>}
</Field.Root>
```

Обычно это решают extract-ом в свой `<FormField>` компонент. Но тогда вы _сами_ становитесь автором form-библиотеки — с пропсами, edge-кейсами, и обязанностью поддерживать всё это. Любой новый дизайн-элемент (иконка слева? бейдж «new»? tooltip на label?) — это правка общего компонента, которая может сломать 50 форм.

Встроенные поля @letar/forms используют общую обвязку Chakra UI для подписи, подсказки и сообщения об ошибке.

### 8. Состояние отправки — isSubmitting, disabled, loading

Кнопка «Отправить» — проще простого? На самом деле — целый стейт-машина:

> Псевдокод обработки ответа API. Формат серверных ошибок зависит от приложения.

```text
const [isSubmitting, setIsSubmitting] = useState(false)
const [submitError, setSubmitError] = useState<string | null>(null)
const [isSuccess, setIsSuccess] = useState(false)

const handleSubmit = async (data: FormValues) => {
  setIsSubmitting(true)
  setSubmitError(null)
  setIsSuccess(false)
  try {
    await api.save(data)
    setIsSuccess(true)
    reset() // сброс формы
  } catch (err) {
    if (err.status === 422) {
      // Серверные ошибки валидации — раскидать по полям
      const fieldErrors = err.body.errors
      Object.entries(fieldErrors).forEach(([field, message]) => {
        setError(field, { message }) // если RHF
      })
    } else {
      setSubmitError(err.message)
    }
  } finally {
    setIsSubmitting(false)
  }
} // В JSX:
<button type="submit" disabled={isSubmitting} className={isSubmitting ? 'btn-loading' : 'btn-primary'}>
  {isSubmitting
    ? (
      <>
        <Spinner size="sm" /> Отправка...
      </>
    )
    : isSuccess
    ? (
      <>
        <CheckIcon /> Отправлено!
      </>
    )
    : (
      'Сохранить'
    )}
</button>
{
  submitError && <div className="error">{submitError}</div>
}
```

Три `useState`, try-catch-finally, условный рендеринг в кнопке, маппинг серверных ошибок по полям. И это _каждая_ форма в приложении. Скопировали, забыли `setIsSubmitting(false)` в `finally` — кнопка заблокирована навсегда. Не обработали 422 — пользователь не видит, какое поле сервер отверг. А ещё бывает двойной сабмит, если не заблокировать кнопку вовремя.

### 9. Accessibility — то, что все «сделают потом»

Формы — самый интерактивный элемент интерфейса, и именно на них accessibility ломается чаще всего. Вот что нужно сделать _правильно_ для каждого поля:

> Фрагмент. Нужны импорты и данные из контекста примера.

```tsx
// Одно поле «по стандарту» — сколько деталей вы бы забыли?
<div role="group" aria-labelledby="email-label">
  <label id="email-label" htmlFor="email-input">
    Email
    <span aria-hidden="true">*</span>
  </label>
  <input
    id="email-input"
    type="email"
    aria-required="true"
    aria-invalid={!!errors.email}
    aria-describedby={
      errors.email ? 'email-error' : 'email-hint' // переключаем в зависимости от состояния
    }
    value={email}
    onChange={handleChange}
  />
  {errors.email
    ? (
      <span id="email-error" role="alert">
        {errors.email}
      </span>
    )
    : <span id="email-hint">Используется для входа</span>}
</div>
```

`htmlFor` и `id` должны совпадать. `aria-describedby` указывает то на подсказку, то на ошибку — в зависимости от состояния валидации. `aria-invalid` синхронизирован с `errors`. `role="alert"` на ошибке, чтобы скринридер озвучил её при появлении. Звёздочка обязательности скрыта от скринридера через `aria-hidden`, потому что уже есть `aria-required`.

И это одно поле. А ещё нужно:

- Фокус на первое поле с ошибкой после неудачного сабмита
- `aria-live="polite"` на области с общей ошибкой формы
- Уникальные `id` для каждого поля (а если форма рендерится дважды на странице?)

На практике разработчики добавляют `htmlFor` и считают accessibility сделанным. Всё остальное — «потом». Потом не наступает.

---

## Что, если формы можно строить иначе?

Мы задались вопросом: а что, если бы:

1. **Валидация и UI метаданные жили в одном месте** — в Zod-схеме
2. **JSX содержал только вёрстку** — ни label, ни placeholder, ни maxLength
3. **50+ готовых полей** покрывали 95% сценариев — с единой CSS-обвязкой из коробки
4. **Вложенные объекты** описывались компонентами, а не строковыми путями
5. **Кнопка Submit** сама знала про isLoading, disabled и ошибки
6. **Accessibility** была встроена в каждое поле — aria-атрибуты, фокус, роли
7. **Форму можно было сгенерировать из одной строки** — из той же Zod-схемы
8. **Типобезопасность** была бы встроенной, а не добавленной
9. **Защита от ботов** не требовала отдельного пакета и настройки CAPTCHA

Вот как выглядит та же форма логина:

```tsx
import { Form } from '@letar/forms'
import { z } from 'zod/v4'
const LoginSchema = z.object({
  email: z.string().email().meta({
    ui: { title: 'Email', placeholder: 'user@example.com' },
  }),
  password: z.string().min(8).meta({
    ui: { title: 'Пароль', fieldType: 'password' },
  }),
})

type Login = (values: z.input<typeof LoginSchema>) => Promise<void>

export function LoginForm({ login, automatic }: { login: Login; automatic: boolean }) {
  if (automatic) {
    return (
      <Form.FromSchema
        schema={LoginSchema}
        initialValue={{ email: '', password: '' }}
        onSubmit={login}
        submitLabel="Войти"
      />
    )
  }
  return (
    <Form schema={LoginSchema} initialValue={{ email: '', password: '' }} onSubmit={login}>
      <Form.Field.String name="email" />
      <Form.Field.Password name="password" />
      <Form.Button.Submit>Войти</Form.Button.Submit>
    </Form>
  )
}
```

Готовый рецепт формы логина — на [forms-example.letar.best/examples/recipes](https://forms-example.letar.best/examples/recipes).

- `type="email"` — извлекается из `z.email()` автоматически
- `maxLength` — из `z.max()` автоматически
- Label, placeholder — из `.meta({ ui })`, не из JSX
- Ошибки — показываются автоматически, на русском
- TypeScript — `name="emial"` = ошибка компиляции
- **Обвязка** — label, error, helperText — всё внутри `Form.Field.*`, одинаково везде
- **Accessibility** — `aria-invalid`, `aria-describedby`, `aria-required`, уникальные `id`, фокус на ошибку — из коробки, без единой строчки ручного кода
- **Вложенность** — `<Form.Group name="customer">` вместо `customer.address.city`
- **Submit** — `<Form.Button.Submit>` сам отключается при отправке и показывает спиннер
- **Защита от ботов** — три уровня из коробки: невидимый `HoneypotField` (ловушка для ботов), `useRateLimit` (троттлинг повторных сабмитов), `Form.Captcha` (Turnstile/reCAPTCHA) — без внешних зависимостей

А вот форма заказа с вложенностью — сравните с кодом из проблемы #6:

> Фрагмент. Нужны импорты и данные из контекста примера.

```tsx
<Form schema={OrderSchema} initialValue={data} onSubmit={save}>
  <Form.Group name="customer">
    <Form.Field.String name="name" />
    <Form.Field.Phone name="phone" />
    <Form.Group name="address">
      <Form.Field.String name="city" /> {/* → customer.address.city */}
      <Form.Field.String name="street" /> {/* → customer.address.street */}
    </Form.Group>
  </Form.Group>

  <Form.Group.List name="items">
    {' '}
    {/* динамический массив */}
    <Form.Field.String name="product" /> {/* → items[0].product */}
    <Form.Field.Number name="quantity" /> {/* → items[0].quantity */}
  </Form.Group.List>

  <Form.Button.Submit>Сохранить</Form.Button.Submit>
</Form>
```

Ни одного строкового пути с точками и индексами. Вложенность — через компоненты. Переименовали `address` → `location`? Одно место, одно изменение.

Это `@letar/forms` — библиотека, которую мы строили два года внутри монорепозитория для 10+ продакшн-приложений.

---

## Под капотом: почему TanStack Form, а не React Hook Form

Когда мы переписали 10 приложений с Conform на TanStack Form, решающими стали три вещи:

1. **`DeepKeys<T>`** — TanStack Form проверяет вложенные пути в типизированной форме. React Hook Form проверяет их через `Path<T>`.

2. **Фреймворк-агностичное ядро** — TanStack Form не зависит от React internals. Это значит, что наш compound-component API (`Form.Field.*`) живёт _над_ TanStack Form, а не хачит его. Обновление TanStack не ломает наш код.

3. **Subscription-based рендеринг** — каждое поле подписывается только на своё значение и ошибки. При вводе в поле "email" поле "password" не ре-рендерится. React Hook Form достигает этого через `ref`, но ценой потери controlled-компонентов.

Мы обожглись на Formik (ре-рендеры убивали формы с 20+ полями), на Conform (progressive enhancement не нужен в SPA), и остановились на TanStack Form как "правильном фундаменте, но без батареек". Батарейки — наши.

---

## Что будет в цикле

Это первая статья из 12. В следующих мы разберём:

1. ~~Формы в React — почему всё ещё больно~~ _(вы здесь)_
2. **Zod `.meta()` — одна схема для валидации и UI** — как единый источник правды убирает дублирование
3. **Compound Components vs конфиг-объекты** — почему `<Form.Field.String>`, а не JSON
4. **50+ полей: от String до CreditCard** — обзор всех field-компонентов
5. **Мультистеп формы и условный рендеринг** — Steps, When, валидация по шагам
6. **Массивы и вложенные объекты** — FormGroup, drag & drop
7. **FromSchema: генерируем форму из одной строки** — автогенерация из Zod
8. **От БД до формы** — ZenStack → Zod → React pipeline
9. **Offline-first формы** — IndexedDB, очередь синхронизации, PWA
10. **i18n: формы на любом языке** — мультиязычность и перевод ошибок
11. **MCP: как дать AI контекст для работы с формами** — AI-интерфейс к библиотеке
12. **Релиз: как мы опенсорсили form-библиотеку** — GitHub, npm, уроки

Каждая статья самодостаточна, с живыми примерами на [forms-example.letar.best](https://forms-example.letar.best).

---

## Попробовать

<details>
<summary>Установка</summary>

```bash
npm install @letar/forms@3.1.2 @tanstack/react-form@1 @chakra-ui/react@3 @emotion/react zod@4 framer-motion react-icons
```

```tsx
import { Form } from '@letar/forms'
import { z } from 'zod/v4'

const LoginSchema = z.object({
  email: z.email(),
  password: z.string().min(8),
})

type Login = (values: z.input<typeof LoginSchema>) => Promise<void>

export function LoginForm({ login }: { login: Login }) {
  return (
    <Form schema={LoginSchema} initialValue={{ email: '', password: '' }} onSubmit={login}>
      <Form.Field.String name="email" />
      <Form.Field.Password name="password" />
      <Form.Button.Submit>Войти</Form.Button.Submit>
    </Form>
  )
}
```

</details>

- [Документация](https://forms.letar.best)
- [Живые примеры](https://forms-example.letar.best)
- [GitHub](https://github.com/kamiletar/letar/tree/main/libs/forms)
- [MCP для AI](https://www.npmjs.com/package/@letar/form-mcp)

---

**Навигация по серии**
→ Следующая: [Zod .meta() — одна схема для валидации, UI и доступности](02-zod-meta-single-source.md)

---

**Какую библиотеку форм вы используете в 2026? Доросли ли нативные формы React до продакшена?**
