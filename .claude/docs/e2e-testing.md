# E2E тестирование (Playwright)

## Проверка адреса: globalSetup вместо импорта конфига

Nx импортирует Playwright-конфиги всех проектов при построении графа, в том числе
с `BASE_URL` другого приложения. Проверка хоста и `throw` на верхнем уровне конфига
ломают запуск любых задач: gate Kami падал до тестов из-за конфига MugCup.

Проверку разрешённых хостов выполнять в подключённом `globalSetup`, перед запуском
тестов и созданием fixtures. Проверять итоговый `project.use.baseURL` каждого проекта:
переопределение в `projects[].use` не должно обходить запрет production.
Импорт конфига остаётся безопасным даже при чужом или некорректном `BASE_URL`;
запуск тестов с таким адресом завершается ошибкой. Список разрешённых хостов
сохраняется строгим, без разрешения произвольных staging-поддоменов.

Регрессии MugCup: `nx run mugcup-e2e:test:guard` (Node test runner, без браузеров и сети).

## Вложенные таймауты повторного ввода

В `expect(callback).toPass({ timeout: 10000 })` каждая вложенная операция должна иметь
короткий собственный таймаут. Иначе `toHaveValue` с проектным таймаутом 20 секунд
израсходует весь внешний бюджет, и второго `fill` не будет. Найдено по WebKit trace
MugCup 2026-10-17: первый ввод сброшен, повтор не запущен, до submit тест не дошёл.
В `fillWithHydrationRetry` ограничены и `fill`, и проверка значения: максимум 1 секунда
на операцию, для коротких бюджетов — четверть общего таймаута. Регрессия намеренно
сбрасывает первый ввод и проверяет успешную вторую попытку в Chromium/WebKit.

Тот же бюджет применяется к действиям и проверкам в `checkWithHydrationRetry` и
`setInputFilesWithHydrationRetry`. Набор `nx e2e @letar/e2e-testing` проверяет потерю первого клика
и события `change` после выбора файлов без запуска приложения.

## Секрет fixtures вне Playwright trace

Даже самостоятельно созданный `request.newContext()` может быть инструментирован test runner:
служебный header попадёт в trace или Call log сетевой ошибки. Для подготовки синтетических
аккаунтов с секретом использовать Node `fetch`, без передачи секрета в browser context.
Ошибки транспорта нормализовать без исходного cause/headers; после успешного setup переносить
только session cookie через `addCookies`. При `NextResponse.cookies.set()` передавать исходное
подписанное значение: повторный `encodeURIComponent` ломает проверку Better Auth.

Fixture endpoint должен независимо проверять явный staging-флаг, constant-time секрет,
настроенный внешний адрес и отдельную staging-БД; не принимать произвольные email, роль или
id владельца. Создание и cleanup привязаны к одному UUID прогона и только синтетической identity.
Production закрывается независимо от случайно включённого флага. Пример — приватный MugCup,
`docs/e2e.md` внутри приложения (MC-104).

## Независимая подготовка данных E2E-сценария

Если тест подтверждения почты ждёт письмо после отдельного теста регистрации,
пропуск регистрации для одного браузера оставит проверку без тестовых данных.
Это воспроизводится и при запуске только проверки подтверждения через `--grep`.

Создавай свежий синтетический аккаунт внутри проверки подтверждения через штатный
API регистрации. Сценарий регистрации через UI может идти отдельно и иметь свои
ограничения по браузерам. Для поиска письма используй уникальный адрес текущего теста.

Проверь сценарий отдельно в проекте браузера, где пропускается UI-регистрация.
Затем запусти полный набор с обычными настройками параллельности. Итог зависит
от доступности тестовой БД и почтового сервиса, поэтому проверяй их вместе с приложением.

## Где запускать E2E

> В [режиме только s2](deployment.md#временный-режим-только-s2-с-13-декабря-2026)
> описания s1 и s3 относятся к прежней инфраструктуре. К прежним адресам не подключайся.

Для точечной отладки запускай `nx e2e <app>-e2e -- --project=chromium --grep "<сценарий>"`.
Большой полный прогон на рабочей машине владельца мешает другим сессиям.
Если staging недоступен, зафиксируй блокировку полного прогона и перечисли выполненные проверки.
Не перенаправляй тесты на production. См. [правила тестирования](/.claude/rules/testing.md).

После восстановления раннера для проверки staging через `run_e2e` передавай
разрешённый публичный HTTPS-адрес. При `localhost` Playwright может поднять свой dev-сервер.
Сверь [ревизию тестов и состояние прогона](run-e2e-staging-pitfalls.md).

## Обзор

Проекты используют Playwright для E2E тестирования с поддержкой трёх браузеров:

- **Chromium** - основной браузер
- **Firefox** - альтернативный браузер
- **WebKit** - Safari-подобный браузер (самый проблемный)

## Критичные особенности WebKit

### 1. Click перед Fill обязателен

WebKit требует явного клика перед заполнением полей ввода. Без этого `fill()` может не сработать.

```typescript
// ❌ НЕ РАБОТАЕТ в WebKit
await page.locator('input[type="email"]').fill(email)

// ✅ РАБОТАЕТ во всех браузерах
const emailInput = page.locator('input[type="email"]')
await emailInput.click()
await emailInput.fill(email)
```

### 2. Используй pressSequentially для надёжного ввода

В сложных формах `fill()` может быть ненадёжен. Используй `pressSequentially`:

```typescript
// Для критичных полей
await input.clear()
await input.pressSequentially(text, { delay: 50 })
```

### 3. ⚠️ Соседнее поле стирает уже заполненное — `fillStable` из `@letar/e2e-testing`

WebKit сбрасывает ранее заполненный controlled-инпут, когда следом заполняется другое поле той же
формы: каждый `fill()` прошёл, а к сабмиту первое поле пустое. `fillWithHydrationRetry` по каждому
полю этого не ловит, даже если прогнать его повторно перед сабмитом: он доводит одно поле и выходит,
а следующее может стереть предыдущее. `fillStable([[locator, value], ...])` выходит, только когда
все поля держат значения одновременно. Встречено в aboi, domwellbes и dsperevod, ручные обходы
сведены в либу 2026-09-24.

## Chakra UI и Portal

### Проблема: Overlay компоненты рендерятся вне основного DOM

Chakra UI использует Portal для:

- Select (выпадающий список)
- Dialog/Drawer
- Menu
- Popover
- Tooltip

### Решение: Используй глобальные селекторы

```typescript
// ❌ НЕ РАБОТАЕТ - ищет внутри формы
const option = this.form.locator('[data-value="FEMALE"]')

// ✅ РАБОТАЕТ - ищет глобально через роли
const listbox = this.page.getByRole('listbox')
await listbox.waitFor({ state: 'visible', timeout: 10000 })

const option = this.page.getByRole('option', { name: 'Женский' })
await option.click()

// Ждём закрытия
await listbox.waitFor({ state: 'hidden', timeout: 5000 })
```

### Проблема: клик по Chakra/Ark UI Checkbox (`@letar/forms` `Field.Checkbox`) не долетает до состояния формы

`Checkbox.Root` (Ark UI/Zag.js) — полностью кастомный интерактивный виджет: реальный toggle происходит через pointer/keyboard-обработчики Zag.js на `label[data-part="root"]`/`Checkbox.Control`, а не через нативные `click`/`change` на скрытом `<input>`. `getByRole('checkbox')` резолвится именно в этот скрытый `<input>` (нужен для HTML-форм/доступности).

`.check()` виснет таймаутом — видимый `Checkbox.Control` (aria-hidden) физически перехватывает pointer event по координатам скрытого input ("intercepts pointer events"). `.click({ force: true })` эту проверку обходит и клик "проходит", `input.checked` даже становится `true` в DOM — но `onCheckedChange` (и, соответственно, `field.handleChange` в TanStack Form) **не вызывается**, потому что Zag.js не слушает нативные события инпута. Итог — форма визуально выглядит валидной (чекбокс отмечен), но submit её как невалидную/неотмеченную не проходит, без единой ошибки в консоли.

```typescript
// ❌ ЗАВИСАЕТ — control перехватывает pointer event
await page.getByRole('checkbox', { name: /Согласен/ }).check()

// ❌ ОБМАНЧИВО "РАБОТАЕТ" — input.checked=true в DOM, но onCheckedChange не вызван,
// TanStack Form считает поле пустым/невалидным, submit тихо блокируется
await page.getByRole('checkbox', { name: /Согласен/ }).click({ force: true })

// ✅ РЕАЛЬНО РАБОТАЕТ — клик по видимому label/тексту, как это делает настоящий пользователь
await page.getByText('Согласен на обработку ПДн', { exact: false }).click()
```

Для Chakra `RadioCard` (не через `@letar/forms`, а прямой `Checkbox.Root`/`Radio.Root` с собственным `onCheckedChange`) `force: true` может быть уместен, если сам компонент слушает нативные события — проверяй по факту (наличие следующего сетевого запроса/смены состояния приложения), а не только по DOM-атрибуту `checked`/`[checked]` в snapshot.

Прецедент: `apps/dsperevod-e2e/src/callback-drawer.spec.ts` (Field.Checkbox согласия ПДн) — `force: true` давал ложно-зелёный DOM-снапшот, но submit молча не отправлялся.

## Формы и селекторы полей

### @letar/forms (рекомендуемый подход)

⚠️ **`input[name="..."]` НЕ работает.** `@letar/forms` — headless TanStack Form, поля
контролируются в памяти и не выставляют нативный HTML-атрибут `name` на DOM-элементе. Вместо
него компонент рендерит `data-field-name` (см. `libs/forms/src/lib/declarative/form-fields/text/field-string.tsx`).
Регрессия жила незамеченной 9 дней в auth-hub и была независимо найдена ещё в двух приложениях —
`PLAN.md` §18.7.1 (auth-hub) — потому что полный e2e-прогон делается не после каждого коммита
форм, а `input[name=...]` не роняет typecheck/lint, только таймаутит в рантайме теста.

```typescript
// ❌ НЕ РАБОТАЕТ для полей @letar/forms — DOM не содержит атрибут name
this.emailInput = page.locator('input[name="email"]')

// ✅ РАБОТАЕТ — data-field-name как основной локатор
this.emailInput = page.locator('input[data-field-name="email"]')
this.nameInput = page.locator('input[data-field-name="user.name"]') // вложенные поля

// ✅ Устойчивее — data-field-name первым, старый вариант вторым (на случай нативных
// полей вне @letar/forms на той же странице)
this.emailInput = page.locator('[data-field-name="email"], input[name="email"]')

// ✅ РАБОТАЕТ - по placeholder (более надёжно для самописных, не-@letar/forms полей)
this.nameInput = page.getByPlaceholder('Введите название')

// ✅ РАБОТАЕТ - по data-testid (самый надёжный)
this.nameInput = page.locator('[data-testid="product-name-input"]')
```

⚠️ **`type="email"`/`type="password"` — ненадёжный фоллбек.** `FieldString` выводит
`type="email"` из констрейнтов Zod-схемы (`z.string().email()`), но если схема поля обёрнута в
`z.preprocess()` (как `emailSchema` в `@letar/validation-utils`), вывод типа не срабатывает и
реальный `type` остаётся `"text"` — локатор `input[type="email"]` тоже не находит элемент.
`type="password"` для `FieldPassword` задаётся явно и не зависит от схемы — этот фоллбек
надёжен. Проверять по факту (живой DOM), не полагаться на аналогию между полями.

⚠️ **Несколько полей с одинаковым `data-field-name` на одной странице** (например `LoginForm` +
`MagicLinkForm` одновременно рендерят поле `email`) — уточняй через соседний атрибут, например
`autocomplete` (`input[data-field-name="email"][autocomplete="username webauthn"]`), а не
полагайся на `.first()` вслепую.

## Next.js Server Actions и redirect

### Проблема: NEXT_REDIRECT unhandledRejection

Async функция `redirect()` выбрасывает специальную ошибку для прерывания выполнения.

### Решение: Всегда используй return перед redirect

```typescript
// ❌ ВЫЗЫВАЕТ unhandledRejection
export async function createProduct(prevState: unknown, formData: FormData) {
  // ...
  redirect('/admin/products')
}

// ✅ ПРАВИЛЬНО
export async function createProduct(prevState: unknown, formData: FormData) {
  // ...
  return redirect('/admin/products')
}
```

## URL паттерны с i18n

### Проблема: Trailing slash несоответствие

Next.js может добавлять trailing slash (`/products` vs `/products/`).

### Решение: Учитывай опциональный слеш

```typescript
// ❌ МОЖЕТ НЕ СОВПАСТЬ
await expect(page).toHaveURL(/\/admin\/products$/)

// ✅ РАБОТАЕТ с обоими вариантами
await expect(page).toHaveURL(/\/admin\/products\/?$/)
```

### Локализация в путях

Все пути должны учитывать префикс локали:

```typescript
const LOCALE_PREFIX = '/ru'

export function localePath(path: string): string {
  return `${LOCALE_PREFIX}${path}`
}

// Использование
await page.goto(localePath('/admin/products'))
```

## Пути к тестовым файлам

### Проблема: Неправильные пути к ресурсам

E2E проект находится отдельно от основного приложения.

### Решение: Используй path.resolve с правильным путём

```typescript
// ❌ НЕПРАВИЛЬНЫЙ путь (внутри e2e проекта)
const TEST_IMAGES_DIR = path.resolve(__dirname, '../fixtures/images')

// ✅ ПРАВИЛЬНЫЙ путь (к основному приложению)
const TEST_IMAGES_DIR = path.resolve(
  __dirname,
  '../../../../<app>/src/app/[locale]/catalog/_components/_images',
)
```

## Стратегия ожидания

### Используй правильные waitFor

```typescript
// Ждём появления элемента
await element.waitFor({ state: 'visible', timeout: 10000 })

// Ждём исчезновения элемента
await element.waitFor({ state: 'hidden', timeout: 5000 })

// Ждём загрузки страницы
await page.waitForLoadState('domcontentloaded')

// Ждём перехода (исключая определённые пути)
await page.waitForURL((url) => !url.pathname.startsWith(`${LOCALE_PREFIX}/auth/`), {
  timeout: 30000,
  waitUntil: 'domcontentloaded',
})
```

### ⚠️ `networkidle` в dev-режиме Next.js — уточнение 2026-09-22

До этой даты здесь было написано, что `page.waitForLoadState('networkidle')` **виснет на весь
таймаут** на `next dev`, потому что HMR держит открытым WebSocket. Прямой замер на `mandala`
(Next.js 16.3.5, `next dev --webpack`, Playwright 1.63) этого не подтвердил: `networkidle`
надёжно резолвится за 0–3.3с в трёх подряд вызовах на уже загруженной странице, зависаний не
было. Похоже, старое наблюдение относилось к другой версии Next.js/Playwright или к моменту
активной HMR-перекомпиляции — сейчас это не общее правило «никогда не используй `networkidle` в
dev», хотя как основной инструмент ожидания (вместо ожидания конкретного элемента/состояния) он
всё ещё избыточен и медленнее точечного `waitFor`.

**Полезное применение, подтверждённое эмпирически:** страница с формой на `useFormPersistence`
(`@letar/forms`) в первые ~1-2с после первого интерактивного пейнта ещё донагружает часть JS —
взаимодействие со стейтфулным неконтролируемым полем (в первую очередь `<input type="file">`
внутри `Dropzone`, `@letar/image-upload`) в этом окне молча теряется: `setInputFiles` отрабатывает
без ошибки, но `onChange`-результат (upload, локальный `file`-state, кнопка «Удалить»/превью) не
доезжает — компонент откатывается при подхвате отложенных чанков. Не специфично для одной
страницы/приложения: подтверждено на полностью свежем `mandala` dev-сервере (3/3 падения без
ожидания, 3/3 успеха с ним) и независимо воспроизведено тем же паттерном (`@letar/forms` форма +
`Dropzone`) в другом приложении. Точный React-механизм (кандидат — hydration-mismatch recovery,
не сам `Dropzone`) не идентифицирован до конца, но обход надёжен:

```typescript
await page.goto('/admin/mandalas/new', { waitUntil: 'domcontentloaded' })
await expect(page.getByRole('heading', { name: /создать мандалу/i })).toBeVisible()

// Дать странице донагрузиться ДО первого взаимодействия с Dropzone/файловым input —
// иначе setInputFiles рискует попасть в окно, где смена файла молча теряется
await page.waitForLoadState('networkidle')

await page.locator('input[type="file"]').first().setInputFiles(testImagePath)
```

Прецедент и коммит фикса — `apps/mandala-e2e/src/tests/07-full-mandala-crud.admin.spec.ts`
(`f4be7f6cf`, 2026-09-22).

⚠️ **`setInputFilesWithHydrationRetry` (`@letar/e2e-testing`, тот же день) для ЭТОЙ гонки не
годится — проверено эмпирически, 2/2 падений подряд.** Хелпер ретраит `setInputFiles()` в цикле
`toPass()` до появления кнопки «Удалить», рассчитан на мгновенную DOM-мутацию (как
`fillWithHydrationRetry`). Загрузка картинки — не мгновенная: `ImageUploadField`
(`@letar/image-upload`) прокидывает в `Dropzone` `disabled={disabled || isLoading}`, и пока
первый (успешный) upload летит на сервер, сам `<input type="file">` становится `disabled`.
Второй `setInputFiles()` ретрая упирается в проверку actionability Playwright («элемент должен
быть enabled») и виснет внутри неё в ожидании, пока инпут снова станет доступен — это съедает
весь бюджет `toPass()`, а не даёт ассерту время увидеть завершившийся первый upload. Итог —
`Timeout 45000ms exceeded`, стабильно, а не изредка. Единственный надёжный вариант для ЭТОГО
паттерна (форма на `useFormPersistence` + `Dropzone`, которая блокирует свой инпут на время
загрузки) — одноразовый `waitForLoadState('networkidle')` перед первым взаимодействием
(код выше), не ретрай самого `setInputFiles`. Хелпер остаётся уместным там, где инпут не
дизейблится на время загрузки (см. пример `supplier-quote-upload` в README `@letar/e2e-testing`) —
перед переносом на новый Dropzone-компонент сверяй, не гасит ли он свой `<input>` на время
`isLoading`.

### Гонка гидратации (SSR → hydrate race) при клике сразу после `page.goto()`

Клик по интерактивному элементу сразу после `page.goto('/')` может попасть в окно между тем, как
React-компонент отрендерился на сервере (DOM уже есть, элемент видим и проходит `toBeVisible()`), и
тем, как клиентский JS навесил обработчики (`onClick` ещё не подключён — клик проваливается в
никуда). Особенно заметно на первом посещении маршрута в dev-режиме (Turbopack ещё компилирует).
Симптом: `expect(dialog).toBeVisible()` падает по таймауту, хотя дальше по коду тот же элемент
прекрасно кликается вручную.

Фиксированная задержка (`page.waitForTimeout(500)`) — не решение: либо мало на медленной машине,
либо тратит время зря на быстрой. Рабочий паттерн — повторный клик внутри `expect(...).toPass()`,
идемпотентный (клик только если ожидаемое состояние ещё не достигнуто — иначе повторный клик по
toggle-элементу его же и закроет):

```typescript
const trigger = page.getByRole('button', { name: 'Открыть меню' })
const dialog = page.getByRole('dialog')

await expect(async () => {
  if (!(await dialog.isVisible())) {
    await trigger.click()
  }
  await expect(dialog).toBeVisible({ timeout: 1000 })
}).toPass({ timeout: 15000 })
```

### Гонка навигации: `page.goto()`/`page.reload()` против собственного `router.refresh()` страницы

Другой класс гонки, чем «Гонка гидратации» выше — там элемент виден, но обработчик ещё не
подключён. Здесь навигация теста сталкивается с навигацией, которую уже начала сама страница:
`useServerActionForm` (и любой другой код, дёргающий `router.refresh()` после успешного server
action) может остаться на том же URL, но запустить собственный переход браузера. Если тест в этот
момент вызывает `page.goto(url)` или `page.reload()`, обе навигации спорят за один и тот же
таб — и обычно проигрывает та, что моложе.

Симптом браузероспецифичный и не похож на обычный таймаут:

- **Firefox** рвёт переход с `NS_BINDING_ABORTED`;
- **WebKit** даёт явную ошибку `Navigation to X is interrupted by another navigation to Y`;
- **Chromium** чаще всего гонку не проявляет — если тест зелёный только на chromium и падает на
  firefox/webkit сразу после клика по кнопке, которая вызывает server action, это кандидат именно
  на эту гонку, а не на гонку гидратации из раздела выше.

Гонка одноразовая — ретраить сам `goto`/`reload` внутри `toPass()` достаточно, без изменений в
приложении:

```typescript
// apps/domwellbes-e2e/src/helpers/chakra-tabs-select.helpers.ts
export async function gotoStable(page: Page, url: string): Promise<void> {
  await expect(async () => {
    await page.goto(url)
  }).toPass({ timeout: 20000 })
}

export async function reloadStable(page: Page): Promise<void> {
  await expect(async () => {
    await page.reload()
  }).toPass({ timeout: 20000 })
}
```

Используй `gotoStable`/`reloadStable` вместо голых `page.goto()`/`page.reload()` в любом тесте,
где переход или релоад следуют сразу за успешным server action на той же admin-странице —
паттерн не привязан к конкретному приложению, переносится в `apps/<app>-e2e` без изменений.

Прецеденты (2026-09-16): `sales-funnel-proposal-link-security.spec.ts` (Firefox/WebKit падали на
`page.goto()` к публичной ссылке сразу после «Выпустить публичную ссылку»),
`project-gantt-interactive.spec.ts` (Firefox падал на `page.reload()` сразу после сохранения
черновика Ганта).

### ⛔ `nx e2e <app>-e2e` зависает намертво в dev-режиме Next.js / игнорирует staging BASE_URL

Если у `apps/<app>-e2e` **нет собственного `project.json`**, таргет `e2e` собирается через
inferred `createNodes` плагина `@nx/playwright` (`nx.json` → `plugins: [{plugin:
"@nx/playwright/plugin"}]`). Этот инференс разбирает `playwright.config.ts`'s `webServer.command`
регексом (`node_modules/@nx/playwright/.../plugins/plugin.js`, `parseTaskFromCommand`) и матчит
**обе** формы вызова — `nx run <app>:dev` **и** короткую `nx <app> dev`/`nx dev <app>` — после
чего добавляет `dependsOn: [{project: '<app>', target: 'dev'}]`. Смена синтаксиса команды НЕ
помогает, только явный `project.json`.

Практические следствия:

1. **Локально:** `next dev` — процесс, который никогда не завершается сам по себе, поэтому вызов
   `nx e2e <app>-e2e` может застрять на этой «зависимости» на неопределённое время (в бою ловили
   зависания по 30-60 минут) — сама команда `playwright test` внутри при этом может вообще не
   успевать запуститься.
2. **На staging (`deploy_app(staging)` → `run_e2e`):** несмотря на переданный `BASE_URL` внешнего
   контейнера, Nx всё равно поднимает `dev`-зависимость ДО того, как Playwright's
   `reuseExistingServer`/`url`-проверка вообще успевает отработать — прогон тестирует **локальный
   dev-сервер раннера**, а не задеплоенный staging-контейнер, зелёный результат ничего не
   доказывает про реальный деплой (найдено 2026-07-19 на `time-e2e`, PLAN.md §18.7, msg #573).
   Раньше здесь было написано, что staging-пайплайн иммунен к этой проблеме («там нет `dependsOn:
dev`-таска вообще») — это верно **только** для приложений с explicit `project.json` (см. ниже),
   не для всех.

**Обходной путь для локального прогона:** не через `nx e2e`, а напрямую — поднять dev-сервер
вручную в фоне и вызвать Playwright из директории сьюта:

```bash
# 1. Поднять dev-сервер приложения в фоне (не nx e2e!)
nx run <app>:dev &

# 2. Дождаться "Ready in" в логе, затем прогнать playwright напрямую
cd apps/<app>-e2e
BASE_URL=http://localhost:<port> bunx playwright test --project=chromium

# 3. Остановить dev-сервер после прогона
kill %1
```

**Настоящий фикс для staging-гейта:** явный `apps/<app>-e2e/project.json` с executor
`@nx/playwright:playwright` (обходит inferred createNodes целиком, никакого регекс-парсинга
`webServer.command`) — паттерн стал общим для e2e-проектов монорепо:

```bash
grep -l '@nx/playwright:playwright' apps/*-e2e/project.json
```

⚠️ До 2026-09-03 здесь стояло «паттерн уже используют `aboi-e2e`/`grandslamcup-e2e`» — на
2026-09-03 так объявлены 24 e2e-проекта, то есть перечисление читалось как «редкое исключение»,
хотя это уже норма. Оговорка «единственный реально гейтованный staging-app» относилась к
гейтованию деплоя, а не к самому паттерну, и эти два факта в одной скобке слипались.

```json
{
  "name": "<app>-e2e",
  "$schema": "../../node_modules/nx/schemas/project-schema.json",
  "projectType": "application",
  "sourceRoot": "apps/<app>-e2e/src",
  "tags": ["type:e2e", "scope:<app>", "owner:letar"],
  "implicitDependencies": ["<app>"],
  "targets": {
    "e2e": {
      "executor": "@nx/playwright:playwright",
      "outputs": ["{workspaceRoot}/playwright-report/{projectName}"],
      "options": { "config": "apps/<app>-e2e/playwright.config.ts" }
    }
  }
}
```

**Диагностика:** `nx show project <app>-e2e --json | jq '.targets.e2e'` — если `executor` не
`@nx/playwright:playwright` (например `nx:run-commands` + `options.command: "playwright test"`) и
`dependsOn` содержит `{target: "dev"}` — приложение уязвимо к этой проблеме на staging. Кэш Nx
может маскировать смену конфигурации — при подозрении сначала `nx daemon --stop && rm -rf
.nx/workspace-data .nx/cache`, иначе `nx show project` может отдавать стейл-результат даже после
`nx reset`.

⚠️ Генератор `@letar/generators:e2e-suite` (§18.7 Тираж N) скаффолдит `apps/<app>-e2e` — если его
шаблон не создаёт `project.json`, все его выходы (`animatrona-landing-e2e`, `animatrona-tracker-e2e`,
`kami-key-the-landing-e2e`, `letar-landing-e2e`, `studio-e2e`, `form-docs-e2e`) унаследуют эту же
уязвимость при подключении к staging-гейту (Тираж M) — проверить перед тем как гейтовать любой из
них.

## Отладка тестов

е### Запуск тестов

**ВАЖНО:** Аргументы Playwright передаются после `--`:

```bash
# Запуск конкретного проекта (setup, admin-chromium, guest-chromium и т.д.)
nx e2e mandala-e2e -- --project=setup

# Один тест по имени в конкретном браузере
nx e2e mandala-e2e -- --grep="название теста" --project=chromium

# С UI режимом
nx e2e mandala-e2e -- --ui

# С headed режимом (видимый браузер)
nx e2e mandala-e2e -- --headed

# Комбинация параметров
nx e2e mandala-e2e -- --project=admin-chromium --headed --grep="создание"
```

**БЕЗ `--` аргументы не передаются в Playwright!**

### Скриншоты при ошибках

Playwright автоматически сохраняет скриншоты в `test-results/` при падении тестов. Читай их для понимания состояния UI.

## ⚠️ WebKit по умолчанию не включает `<a>` в Tab-последовательность

Playwright's WebKit-движок воспроизводит поведение реального Safari по умолчанию: клавиша `Tab`
переводит фокус только между `<input>`/`<select>`/`<textarea>`/`<button>` — обычные ссылки
(`<a href>`) пропускаются целиком, даже с явным `tabindex="0"`. На macOS это системная настройка
(«Full Keyboard Access» выключена по умолчанию); большинство keyboard-only пользователей Safari
либо включают её сами, либо используют VoiceOver (у него свой обход, не через `Tab`).

Подтверждено прямым прогоном изолированной страницы (`webkit.launch()`, ряд `button/a/button`) —
`Tab` переключается только между кнопками, ссылка посередине пропускается на каждом проходе.

**Следствие для e2e:** любой тест, который жмёт `page.keyboard.press('Tab')` и ожидает попасть на
`<a>` (skip-link, пункт меню-Drawer, любой nav-item без `role="button"`), будет стабильно падать
только под `webkit`/`mobile-webkit` — это не регрессия приложения, а поведение браузера, которое
нельзя обойти со стороны сайта (даже `tabindex` не помогает).

```typescript
// ❌ Стабильно красный под webkit/mobile-webkit — ссылки не в Tab-последовательности
await page.keyboard.press('Tab')
await expect(page.getByRole('link', { name: 'Перейти к содержанию' })).toBeFocused()

// ✅ Либо пропускать сам Tab-сценарий на webkit явно (с причиной)
test.skip(browserName === 'webkit', 'WebKit по умолчанию не tab-ит <a> — см. e2e-testing.md')

// ✅ Либо (если весь тест не про Tab, а Tab — только для одной проверки) — обойти
// клавиатурную часть на webkit и продолжить остальной сценарий (клики по ссылкам работают
// на всех браузерах одинаково)
if (browserName !== 'webkit') {
  await page.keyboard.press('Tab')
  await expect(skipLink).toBeFocused()
}
```

Не путать с реальным дефектом фокус-ловушки (`Dialog`/`Drawer`) — если внутри диалога есть хотя бы
один `<button>`, `Tab` на webkit будет прыгать между кнопками, пропуская ссылки, но всё ещё
оставаться в пределах диалога; если тест на фокус-ловушку падает на webkit именно потому что в
диалоге **только ссылки** (нет ни одной кнопки), это тоже проявление этого же ограничения
браузера, а не баг ловушки — проверяй составом диалога, прежде чем чинить компонент.

Прецедент — `apps/domwellbes-e2e` (§12.55/MU7, 2026-08-27): добавление `mobile-webkit`-проекта
(WebKit iPhone-эмуляция) сразу дало два «падения» — Drawer-меню (только ссылки внутри) и
skip-to-content — оба оказались этим классом, не регрессией; тесты адаптированы (`test.skip` для
Drawer-теста, условный Tab-блок для skip-link-теста), находка задокументирована здесь вместо
безуспешной попытки «починить» компонент.

## Flaky тесты

### Причины нестабильности

1. **Анимации** - используй `{ animations: 'disabled' }` в config
2. **Сетевые запросы** - используй `waitForResponse`
3. **Асинхронные обновления** - добавляй явные ожидания
4. **WebKit специфика** - добавляй click перед fill

### Ретраи

```typescript
// В playwright.config.ts
{
  retries: process.env.CI ? 2 : 0,
}
```

### ⚠️ Сигнатура «chromium стабилен, firefox/webkit стабильно проигрывают» — это конкуренция за CPU staging-контейнера, не холодная компиляция

`apps/aboi-e2e/playwright.config.ts` (коммит 8b6db65, 2026-09-03) получил `workers: 1` после
того, как три разных падения на staging (`waitForURL`, `confirmAddToCart`, `leaflet-container`)
оказались не холодной Turbopack-компиляцией (staging собирается production-билдом `next build`,
там нет постраничной компиляции по первому запросу), а конкуренцией трёх параллельных browser
project (chromium/firefox/webkit) за CPU ограниченного staging-контейнера на s1 — chromium
стабильно проходил, firefox/webkit стабильно проигрывали гонку. Разбор — `apps/aboi/
PLAN_COMPLETED.md` § «workers: 1 вместо третьего бампа таймаута».

**Аудит 2026-09-03** прошёлся по остальным 12 приложениям без `workers` в конфиге (aira-web,
animatrona-landing, archetest, domwellbes, dsperevod, form-develop-app, form-docs, form-example,
kami, kami-key-the-landing, pravda, time) на предмет той же сигнатуры — не нашёл совпадений:

- animatrona-landing, form-develop-app, form-docs, kami-key-the-landing не подключены к staging
  e2e-гейту вообще (нет в `E2E_GATED_APPS`, `libs/infra-config/src/index.ts`) — конкуренция за
  CPU staging-контейнера для них неприменима.
- aira-web, domwellbes, kami, form-example, time гейтятся, но истории firefox/webkit-флейков на
  staging в их `PLAN.md`/`PLAN_COMPLETED.md` нет вовсе.
- pravda не гейтится; firefox/webkit-флейки в истории есть (RSC-навигация — апстрим-баг
  Next.js, Command Palette Escape — принятый некритичный флейк), но один из кластеров явно
  падает вперемешку по всем трём браузерам, не только firefox/webkit — не та сигнатура; владелец
  2026-09-01 решил не диагностировать и не чинить.
- archetest, dsperevod (`E2E_GATED_APPS`, fail-closed) — firefox/webkit-таймауты на staging были, но у обоих
  найден и исправлен реальный root cause в коде/тестах (гонка гидратации `DisclaimerConsent`,
  z-index race `StickyActionBar`/`CookieBanner`, сброс controlled email-инпута WebKit,
  БД-rate-limit между прогонами) — не CPU-конкуренция. У archetest `--workers=1` использовался
  только как диагностический приём для получения стабильной статистики; финальный прогон
  (21/21) прошёл в штатном параллельном режиме.

Вывод: `workers: 1` профилактически нигде из этих 12 не добавлен — паттерн не подтверждён.
Если у нового приложения на `E2E_GATED_APPS` появится история «chromium зелёный, firefox/webkit
стабильно таймаутятся на staging без другой найденной причины» — это кандидат на тот же фикс,
что и aboi, а не на очередной бамп таймаута.

## Next.js 16: proxy.ts вместо middleware.ts

### Важно для driving-school

В Next.js 16 файл `middleware.ts` переименован в `proxy.ts`, а экспорт `middleware` заменён на `proxy`:

```typescript
// src/proxy.ts (бывший middleware.ts)
import { auth } from '@/lib/auth'
import { headers } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'

const protectedPaths = ['/profile', '/admin', '/orders']

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Проверяем защищённые пути
  const isProtected = protectedPaths.some((path) => pathname.startsWith(path))
  if (isProtected) {
    const session = await auth.api.getSession({ headers: await headers() })
    if (!session) {
      return NextResponse.redirect(new URL('/sign-in', request.url))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|images/).*)'],
}
```

### Влияние на E2E тесты

Защита маршрутов работает через `proxy.ts`, а не middleware. При написании тестов на защищённые страницы:

```typescript
// ❌ НЕ ОЖИДАЙ middleware-редирект на клиенте
await expect(page).toHaveURL(/sign-in\//)

// ✅ Проверяй на уровне страницы или серверного компонента
// Страница сама проверяет сессию и показывает нужный контент
await expect(page.getByRole('heading', { name: 'Мой профиль' })).toBeVisible()
```

## Тесты на неавторизованный редирект

### Проблема: Тест проходит с авторизованным состоянием

В Playwright-проектах с общим `storageState` браузер наследует cookies, и тест на редирект неавторизованного пользователя будет работать с авторизованной сессией.

### Решение: Явно указывай storageState: undefined

```typescript
// ❌ НЕ РАБОТАЕТ - наследует cookies из проекта
test('неавторизованный пользователь редиректится на sign-in', async ({ browser }) => {
  const context = await browser.newContext()
  const page = await context.newPage()
  await page.goto('/protected-page')
  await expect(page).toHaveURL(/sign-in/) // FAIL - сессия активна
})

// ✅ РАБОТАЕТ - явно без cookies
test('неавторизованный пользователь редиректится на sign-in', async ({ browser }) => {
  const context = await browser.newContext({
    storageState: undefined, // Явно без сохранённых cookies
  })
  const page = await context.newPage()
  await page.goto('/protected-page', { waitUntil: 'networkidle' })
  await expect(page).toHaveURL(/sign-in/, { timeout: 10000 })
  await context.close()
})
```

## Селекторы Chakra UI компонентов

### Проблема: Несколько элементов с одинаковым текстом

При использовании `getByText()` для UI с множественными совпадениями (например, текст статуса в бейдже И в фильтре) тест падает из-за "strict mode violation".

### Решение: Используй более точные селекторы

```typescript
// ❌ НЕ РАБОТАЕТ - находит 2 элемента
await expect(page.getByText(/ожида|pending/i)).toBeVisible()

// ✅ РАБОТАЕТ - ищет конкретный элемент
await expect(page.getByRole('combobox')).toBeVisible() // Для select
await expect(page.getByText('Ожидают:').first()).toBeVisible() // Для бейджа
```

### Дубль CTA: шапка страницы + EmptyState

Типовой admin-список рендерит ссылку «Создать X» дважды: в шапке рядом с заголовком и внутри
`EmptyState` (`@letar/admin-ui`), когда записей нет. На чистом сиде видны обе — `getByRole('link',
{ name: /создать X/i })` падает в strict mode.

`.first()` тут — не решение: порядок в DOM не контракт, и тест молча начнёт кликать по другой
кнопке, если вёрстку переставят. Правильно — сузить область поиска до шапки, повесив на её
контейнер `data-testid`:

```tsx
// apps/<app>/src/app/(admin)/admin/<entity>/page.tsx
<HStack justify="space-between" data-testid="page-header">
  <Heading>Мандалы</Heading>
  <Button asChild>
    <Link href="/admin/mandalas/new">Создать мандалу</Link>
  </Button>
</HStack>
```

```typescript
const createLink = page.getByTestId('page-header').getByRole('link', { name: /создать мандалу/i })
```

## Cookie-баннер перехватывает клики по submit-кнопкам

`CookieBanner` (`@letar/ui`) висит `position: fixed; bottom: 0; zIndex: 1000`. Submit-кнопка в
конце длинной формы после скролла оказывается ровно под ним, и Playwright ретраит клик до
таймаута: «`<div class="chakra-stack …">` subtree intercepts pointer events». Падает окружение,
а не форма — и падает только там, где форма достаточно длинная, поэтому баг выглядит случайным.

Это тот же класс проблемы, что и координация bottom-anchored компонентов
([ui-components.md](/.claude/docs/ui-components.md#координация-bottom-anchored-компонентов-cookiebanner--offlineconsentbanner--stickyactionbar)),
но в e2e его чинить надо не вёрсткой, а состоянием: **проставить согласие рядом с сессией**, тогда
баннер не отрендерится вовсе (`shown === false`) ни в одном тесте.

```typescript
// apps/<app>-e2e/src/fixtures/auth.setup.ts
setup('authenticate as admin', async ({ page }) => {
  // ... логин через UI ...
  await page.goto('/admin')

  // Ключ localStorage: `${appKey}.consent.${policyVersion}` — формат задаёт
  // createConsentConfig() в libs/ui/src/lib/consent-types.ts, appKey берётся
  // из <CookieBanner appKey="…" /> в layout приложения
  await page.evaluate(() => {
    window.localStorage.setItem(
      'mandala.consent.v1',
      JSON.stringify({
        necessary: true,
        analytics: false,
        marketing: false,
        version: 'v1',
        acceptedAt: '2026-01-01T00:00:00.000Z',
      }),
    )
  })

  // storageState() забирает localStorage посещённых origin'ов — согласие уезжает
  // в admin.json вместе с cookies сессии и достаётся всем тестам проекта
  await page.context().storageState({ path: ADMIN_STORAGE_STATE })
})
```

⚠️ `createConsentConfig` **нельзя** импортировать из `@letar/ui` в spec-файлы: barrel тянет
React/Chakra-компоненты, которые в Node-раннере Playwright не грузятся. Ключ дублируется строкой
с комментарием-ссылкой на источник.

Гостевые контексты (`storageState: { cookies: [], origins: [] }`) согласие не получают —
им, если понадобится, нужен `context.addInitScript()` с той же записью.

## Локальный `nx e2e` идёт против `next dev`, а не против собранного приложения

`webServer.command` в `playwright.config.ts` поднимает `nx run <app>:dev`. Dev-сервер компилирует
каждый маршрут и каждый route handler **по первому запросу**, поэтому холодные операции стабильно
уходят за 10–20 секунд:

- первый заход на страницу (в том числе переход по ссылке — URL не меняется, пока навигация не
  закоммичена, так что `toHaveURL` с дефолтными 5 секундами не дожидается);
- Server Action с `redirect()` — компилируется и сам action, и целевая страница;
- `/api/upload` — тянет `sharp`.

Симптом характерный: **набор падающих тестов меняется от прогона к прогону при одном и том же
коде, а каждый из них поодиночке проходит**. Замер на mandala-e2e (2026-08-04): два одинаковых
полных прогона уронили разные пятёрки тестов, все они были зелёными в изоляции.

Не лечится ретраями и не является багом приложения. Решение — развести таймауты по окружениям,
опираясь на `BASE_URL` (задан → staging/собранный образ, не задан → локальный dev-сервер):

```typescript
// playwright.config.ts
const isLocalDevServer = !process.env['BASE_URL']

export default defineConfig({
  timeout: isLocalDevServer ? 90000 : 30000,
  expect: { timeout: isLocalDevServer ? 15000 : 5000 },
})
```

```typescript
// src/fixtures/timeouts.ts — для загрузки изображений и Server Action + redirect
export const SLOW_ACTION_TIMEOUT = process.env['BASE_URL'] ? 15000 : 45000
```

⚠️ Заодно **не заменяй ожидание загрузки файла на `waitForTimeout`**. `await page.waitForTimeout(2000)`
после `setInputFiles` — не ожидание, а ставка: если upload не успел, форма отправляется вообще без
изображения и тест «проходит», проверив не тот сценарий. Ждать нужно признак завершения — превью с
кнопкой удаления.

## E2E-логин без OIDC на staging: `NODE_ENV` не годится как индикатор окружения

### Проблема

`next build`/`next start` (production-билд, которым собирается и staging-, и прод-образ) **всегда**
выставляет `NODE_ENV=production` независимо от реального окружения. Роут вида
`/api/auth/dev-session`, охраняемый условием `if (process.env.NODE_ENV === 'production') return 403`,
работает в `nx dev` (dev-сервер), но **структурно не может сработать на любом собранном образе** —
включая staging, где он нужнее всего для e2e-логина без OIDC-провайдера.

### Решение — `createDevSessionRoute` из `@letar/auth/server`

Не пишите dev-session роут заново на каждое приложение — используйте общую фабрику с двойной
защитой (явный флаг `ALLOW_DEV_SESSION=true` + секретный `DEV_SESSION_TOKEN`, сравниваемый
constant-time):

```typescript
// apps/my-app/src/app/api/auth/dev-session/route.ts
import { prisma } from '@/lib/db'
import { createDevSessionRoute } from '@letar/auth/server'

export const GET = createDevSessionRoute({
  prisma,
  authSecret: process.env.BETTER_AUTH_SECRET || '',
  defaultEmail: 'admin@my-app.ru',
  defaultRedirect: '/admin',
})
```

Обе переменные (`ALLOW_DEV_SESSION`, `DEV_SESSION_TOKEN`) живут **только** в `.env.staging`,
никогда в `.env.docker` — см. [env-files.md](/.claude/rules/env-files.md).

### Ловушка в `global-setup.ts`: `waitForURL` даёт ложный успех

Не проверяйте успех логина через `page.waitForURL('**/admin**')`, если сам dev-session роут
принимает `redirect=/admin` в query-строке — этот паттерн совпадёт **и** с успешным редиректом,
**и** с URL самого неудачного (403) запроса, если он попал в query до ответа. Прецедент:
grandslamcup несколько прогонов подряд рапортовал «Admin авторизован» при фактическом 403 —
маскировало настоящую причину провала 7 admin-тестов.

```typescript
// ❌ Ложный успех — URL-паттерн совпадает независимо от реального результата
await page.goto(`${baseURL}/api/auth/dev-session?email=...&redirect=/admin`)
await page.waitForURL('**/admin**', { timeout: 30_000 })

// ✅ Проверяем факт — cookie сессии реально установлена
await page.goto(`${baseURL}/api/auth/dev-session?email=...&redirect=/admin&token=${devSessionToken}`)
const cookies = await context.cookies()
if (!cookies.find((c) => c.name === 'better-auth.session_token')) {
  throw new Error('dev-session не установил cookie — вероятно 403')
}
```

### `openDevSessionPage`: адрес после логина сверяется с `redirect` — при `next-intl` передай `expectedPath`

Хелпер `openDevSessionPage` из `@letar/e2e-testing` после логина сверяет путь страницы с путём из
`redirect` по префиксу (`startsWith`, хвостовые слэши отбрасываются). Если приложение переписывает
адрес по дороге, сверка падает: `ждали страницу '/ru', оказались на '/'`. Типичный случай —
`next-intl` с локалью по умолчанию без префикса (`localePrefix: 'as-needed'`): dev-session ведёт на
`/ru`, а в строке браузера оказывается `/`. Прецедент — `archetest`, где `cabinet.spec.ts` сперва
обошёл это через `redirect: '/'`.

```typescript
// ✅ в dev-session уходит настоящий redirect, а сверяется тот адрес, что реально окажется в браузере
const page = await openDevSessionPage({ browser, baseURL, token, email, redirect: '/ru', expectedPath: '/' })
```

⚠️ `expectedPath: '/'` принимает любую страницу сайта: ловушку «403 вместо входа» это не ослабляет
(её ловит проверка `response.ok()`), но «редирект на `/signin`» с таким значением тоже пройдёт.
Если нужен точный адрес — указывай его (`expectedPath: '/cabinet'`). Без `expectedPath` поведение
прежнее (так работает `apps/aboi-e2e`).

### Ручная проверка через Browser pane: смена email в открытой сессии требует явный sign-out

При ручной проверке dev-session роута агентом через Claude Browser pane (preview-инструменты,
не Playwright e2e) — повторный переход на `/api/auth/dev-session?email=...` с **другим** email
в рамках уже открытой сессии **не перезаписывает** cookie: браузер продолжает слать старую
сессию (например, от предыдущей проверенной роли), хотя запрос возвращает успешный редирект
(307) и в БД действительно создаётся новая запись `Session` для нового пользователя. Прямая
проверка `GET /api/auth/get-session` в этот момент покажет старого пользователя, а не нового —
из-за чего агент тихо продолжает тестировать под неверной ролью и получает
необъяснимые расхождения в правах доступа.

**Решение** — явный `sign-out` перед каждой сменой роли в рамках одной проверки:

```typescript
// Перед повторным вызовом /api/auth/dev-session с другим email
await fetch(`${baseURL}/api/auth/sign-out`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: '{}',
})
// Только теперь переходить на /api/auth/dev-session?email=<другая-роль>
```

## `genericOAuth` не регистрируется без обоих `OIDC_CLIENT_ID`/`OIDC_CLIENT_SECRET` — ломает тест на редирект на Ключницу

### Проблема

Приложения, подключающие Better Auth плагин `genericOAuth` (провайдер `letar-auth`, редирект на
Ключницу `auth.letar.best`) условно — по образцу `apps/studio/src/lib/auth.ts`:

```typescript
genericOAuth({
  config: process.env.OIDC_CLIENT_ID && process.env.OIDC_CLIENT_SECRET
    ? [{ providerId: 'letar-auth', clientId: ..., clientSecret: ..., ... }]
    : [],
})
```

Если оба `OIDC_CLIENT_ID`/`OIDC_CLIENT_SECRET` в `.env.staging` пустые — плагин регистрируется
с пустым списком провайдеров, и весь его OAuth-эндпоинт **не появляется вовсе** (это не «редирект
не заходит», а «редиректа нет вообще, кнопка «Войти» никуда не ведёт»). Заполнить оба пустыми
строками по аналогии с `archetest`/`driving-school` (где на staging «OAuth-провайдеры по-настоящему
не заходят — оставить пустыми, тесты используют только dev-session») здесь неверно: то правило
верно только для приложений, у которых e2e **не проверяет** сам факт редиректа.

`apps/studio-e2e/src/02-auth-redirect.spec.ts:29` именно это и проверяет — кликает «Войти» и ждёт
`page.waitForURL(/auth\.letar\.best/)`. С пустыми credentials эндпоинта нет, редиректа не
происходит, тест падает по таймауту (упало при первом staging-прогоне studio, 2026-08-06).

### Решение — переиспользовать прод-клиент, не заводить staging-клиент в auth-hub

```bash
# apps/studio/.env.staging.example
OIDC_CLIENT_ID=studio-prod
OIDC_CLIENT_SECRET=change-me   # реальное прод-значение, см. .env.local/.env.docker.enc
OIDC_DISCOVERY_URL=https://auth.letar.best/api/auth/.well-known/openid-configuration
```

Это безопасно именно для теста такого рода: auth-hub сверяет `redirect_uri` с зарегистрированным
клиентом **только на этапе callback**, после того как пользователь ввёл код — не на этапе
начального редиректа. `02-auth-redirect.spec.ts` дальше начального ухода на `auth.letar.best` не
идёт, поэтому несовпадение `redirect_uri` прод-клиента со staging-доменом здесь не всплывает.
Заводить отдельный staging `oauthApplication` в auth-hub не нужно. Значения secret не путешествуют
по agent-mail/чатам — берутся из `.env.local`/`.env.docker.enc` (sops) того же приложения.

### Проверено на других приложениях с genericOAuth — сейчас не задето

`archetest` (нет `.env.staging.example`, `safety-net.spec.ts` использует только dev-session, без
проверки редиректа на `auth.letar.best`) и `driving-school` (`.env.staging.example` намеренно
держит OIDC-переменные пустыми, ни один тест в `driving-school-e2e` не проверяет факт ухода на
`auth.letar.best`) этим багом не затронуты — у них просто нет теста, который бы его поймал. Если в
будущем к любому из них добавится тест по образцу `02-auth-redirect.spec.ts` (проверка
`waitForURL(/auth\.letar\.best/)`), тот же самый пустой-env паттерн его сломает — перед добавлением
такого теста сначала заполнить `OIDC_CLIENT_ID`/`OIDC_CLIENT_SECRET` прод-значениями по образцу
`studio`, а не копировать комментарий «оставить пустыми» из `driving-school`.

## Unscoped/тривиальный assertion — ловит не то под параллельной нагрузкой

### Проблема: локатор формально «работает», но матчит чужой элемент

Три конкретных паттерна независимо ловили ложные срабатывания в одной и той же сессии починки
`domwellbes-e2e` под `--workers=12` — на странице одновременно оказываются несколько похожих
виджетов/таблиц, и локатор без явного скоупа резолвится в первый попавшийся, а не в нужный:

1. **`getByText()` по умолчанию — case-insensitive substring match.** Совпадёт с любым текстом,
   который просто содержит искомую подстроку где угодно на странице (заголовок соседней карточки,
   часть более длинной фразы) — не только с искомым элементом.
2. **`getByRole('row')` матчит строки ЛЮБОЙ таблицы на странице.** Если на экране несколько
   `Table.Root` (например основной список + карточка сводки со своей мини-таблицей), локатор без
   скоупа на конкретный `Table.Root` находит совпадения во всех сразу.
3. **`.first()` на локаторе без явного скоупа** может поймать элемент другого экземпляра того же
   компонента — например второй открытый `Select` на странице (см. следующий раздел про Zag.js).

```typescript
// ❌ Матчит подстроку где угодно на странице — не обязательно нужный элемент
await expect(page.getByText('Черновик')).toBeVisible()

// ❌ Строки любой таблицы на странице, не только основной
await expect(page.getByRole('row', { name: /Иванов/ })).toBeVisible()

// ✅ Скоуп к конкретному контейнеру — например карточка по заголовку внутри неё
const card = page.locator('.chakra-card__root', {
  has: page.getByRole('heading', { name: 'Активные сделки' }),
})
await expect(card.getByRole('row', { name: /Иванов/ })).toBeVisible()
await expect(card.getByText('Черновик', { exact: true })).toBeVisible()
```

**Правило:** прежде чем писать `getByText`/`getByRole('row')`/`.first()`, спроси — может ли на
этой странице оказаться второй похожий виджет/таблица (даже скрытый, даже в другой вкладке DOM,
если она не размонтируется)? Если да — скоупь локатор к контейнеру конкретного экземпляра
(`data-testid`, заголовок через `{has: ...}`, `aria-controls`, см. ниже) и добавляй
`{ exact: true }` к `getByText`, а не полагайся на порядок в DOM.

## Zag.js `Select` (Chakra UI v3) — правильный скоуп опций при нескольких Select на странице

### Проблема: `:visible`-фильтр без скоупа на конкретный триггер ненадёжен

Каждый `Select` на базе Zag.js (используется в Chakra UI v3 `Select` и любых обёртках над ним,
включая `@letar/forms` `Field.Select`) — отдельный инстанс со своим React `useId()`
(`select:<uid>:option:<value>`). После выбора опции в одном Select его контент **не
размонтируется сразу** — Zag закрывает его через CSS-переход, и в течение этого перехода
закрывающийся `role="option"` какое-то время всё ещё удовлетворяет `:visible` (непустой
bounding box, `display`/`visibility` ещё не проставлены браузером). Локатор вида
`page.getByRole('option').first()` без скоупа на конкретный листбокс может поймать именно этот
транзитно-видимый чужой элемент — а к моменту реального клика он уже гарантированно скрыт
насовсем, тест виснет до глобального таймаута на элементе, который никогда не станет видимым.

### Решение — скоуп через `aria-controls` триггера

Триггер Zag.js Select **всегда** несёт атрибут `aria-controls`, равный `id` его собственного
`role="listbox"`-контента — независимо от того, открыт Select в данный момент или нет (см.
`node_modules/.bun/@zag-js+select@<версия>/node_modules/@zag-js/select/dist/select.connect.mjs`,
`trigger`/`getTriggerProps` — на момент находки строки ~152-159 и ~371-372, версия и номера строк
могли обновиться, сверяй актуальный файл). Это единственный надёжный способ скоупить опции при
нескольких `Select` на одной странице — привязка к самому триггеру, а не к «видимому сейчас»
состоянию DOM.

Готовый рабочий хелпер (можно переиспользовать по образцу) —
`apps/domwellbes-e2e/src/helpers/chakra-tabs-select.helpers.ts` `selectFirstChakraOption`:

```typescript
export async function selectFirstChakraOption(page: Page, trigger: Locator): Promise<void> {
  const controlsId = await trigger.locator('[aria-controls]').first().getAttribute('aria-controls')
  if (!controlsId) {
    throw new Error('selectFirstChakraOption: у триггера нет aria-controls — не Zag.js Select?')
  }
  const option = page.locator(`[id="${controlsId}"]`).getByRole('option').first()

  // toPass — не просто ретрай клика: если открытие listbox не удалось с первого раза
  // (гонка гидратации, см. раздел «Гонка гидратации» выше), встроенный ретрай Playwright
  // повторяет только сам клик по опции, триггер повторно не кликается — зависшее закрытое
  // состояние никогда не открывается заново. toPass переоткрывает триггер на каждой попытке.
  await expect(async () => {
    await trigger.click()
    await expect(option).toBeVisible({ timeout: 2000 })
  }).toPass({ timeout: 20000 })
  await option.click()
}
```

Известная опция (не первая по списку, а конкретная по названию) — тот же принцип скоупа,
проще реализация (не нужен fallback на "первую"):

```typescript
export async function selectChakraOption(page: Page, trigger: Locator, label: string): Promise<void> {
  await trigger.click()
  await page.getByRole('option', { name: label, exact: true }).click()
}
```

Полный разбор регрессии и починки (2026-09-15, включая историю первой неудачной попытки фикса
через одиночный `:visible`-скоуп без `toPass`) — `apps/domwellbes/PLAN_TESTING.md`, раздел
«⚠️ регрессия и починка 2026-09-15» (частное приложение, только для контекста находки — сам
паттерн выше не привязан к конкретному бизнес-приложению).

## Чеклист перед написанием E2E тестов

- [ ] **Скаффолд нового сьюта — через генератор**, не копипастой:
      `nx g @letar/generators:e2e-suite <app>` (порт берётся из `apps/<app>/.env`, либо передай
      `--port=<число>` явно). Создаёт `apps/<app>-e2e` со всей конвенцией (package.json, tsconfig,
      eslint, playwright.config.ts, `.gitignore` для `playwright/.auth/`, стартовый smoke-тест).
      См. `libs/generators/README.md`.
- [ ] Click перед fill для всех input полей
- [ ] Глобальные селекторы для Portal компонентов
- [ ] Placeholder/test-id для полей форм
- [ ] return перед redirect в Server Actions
- [ ] Regex с `\/?` для URL с trailing slash
- [ ] Правильные пути к тестовым ресурсам
- [ ] Достаточные таймауты для ожиданий
- [ ] Учитывай proxy.ts (не middleware.ts) в Next.js 16
- [ ] `storageState: undefined` для тестов неавторизованного доступа
- [ ] Точные селекторы при множественных совпадениях текста

---

## Electron тестирование (Animatrona)

### Обзор

Electron приложение Animatrona тестируется через Playwright с использованием `electron-playwright-helpers`. Требует **production build**.

### Подготовка окружения

```bash
# 1. Собрать production build (обязательно!)
nx build:win animatrona

# 2. Создать тестовые видео
nx fixtures:create animatrona-e2e

# 3. Запустить тесты
nx e2e animatrona-e2e -- --project=electron
```

### Критичные особенности

#### 0. `shikimori.mock.ts` (`page.route()`) НЕ мокает запросы из main-процесса

`apps/animatrona-e2e/helpers/shikimori.mock.ts` перехватывает GraphQL-запросы к Shikimori через
`page.route()` — это работает **только** для сетевого стека рендерера (Chromium page context).
Часть Shikimori-вызовов (например, весь пайплайн импорта из Рутрекера —
`main/services/rutracker/rutracker-import.ts` → `main/services/shikimori/client.ts`) идёт из
**main-процесса** через `fetch`/`net.fetch`, а не из страницы — `page.route()` их не видит,
запрос реально уходит в интернет.

Для сценариев, где Shikimori-вызов гарантированно происходит из main-процесса:

- **Мокать успешный ответ пока нельзя** без dedicated test-mode hook в main (переменная
  окружения, которая подменяет клиент на фикстуру) — такого хука сейчас нет.
- **Единственный доступный без правки прод-кода seam** — `session.webRequest.onBeforeRequest`
  через `ctx.app.evaluate()`, но он умеет только `cancel`/`redirect`, не подмену тела ответа.
  Годится только для детерминированного тестирования ветки ошибки (см.
  `apps/animatrona-e2e/src/03-import/rutracker-import.electron.spec.ts`,
  `blockShikimoriNetwork()`).
- **Happy-path без реальной сети** для main-процессных вызовов Shikimori пока не покрыт нигде в
  сьюте — тестируется либо через реальный сетевой запрос (см. следующий пункт), либо требует
  добавления test-mode hook.

Перед тем как писать тест на Shikimori-сценарий — проверь, из какого процесса (main или
renderer) реально идёт вызов, прежде чем полагаться на `shikimori.mock.ts`.

#### 0.1 Тесты с реальной сетью — TUN-VPN может ронять Electron-специфичный сетевой стек

Если пишешь тест, который намеренно бьёт в реальный внешний API (например, для диагностики
сетевого бага) — учти [electron-net-fetch-tun-vpn.md](electron-net-fetch-tun-vpn.md): под
TUN-режимом VPN (Clash и т.п.) `net.fetch` (Chromium) и обычный `fetch`/сокет Node.js могут
проходить по-разному для одного домена. Если main-процессный код использует `net.fetch` — тест
может падать локально у одних разработчиков и проходить у других не из-за флейка, а из-за
разных сетевых условий.

#### 1. `app://` протокол НЕ работает для навигации

```typescript
// ❌ НЕ РАБОТАЕТ — Windows показывает системный диалог
await page.goto('app://./player')

// ✅ РАБОТАЕТ — используй UI навигацию
const nav = page.getByRole('navigation')
await nav.getByRole('link', { name: /плеер/i }).click()
```

#### 2. Изоляция user-data-dir

```typescript
// Каждый тест использует уникальную директорию
const userDataDir = path.join(os.tmpdir(), `animatrona-test-${Date.now()}`)

const app = await electron.launch({
  args: ['--user-data-dir=' + userDataDir, mainPath],
})
```

#### 3. Splash screen → Main window

```typescript
// Хелпер ждёт закрытия splash и появления main window
await waitForMainWindow(ctx, 60000) // 60 сек таймаут
```

#### 4. Stubbing native dialogs

```typescript
import { stubSelectFolderDialog } from '../../helpers/electron.helpers'

// До клика на кнопку, которая открывает диалог
await stubSelectFolderDialog(ctx.app, getFixturesPath('anime-folder'))

// Теперь клик откроет "диалог" и сразу вернёт stubbed путь
await page.getByRole('button', { name: 'Выбрать папку' }).click()
```

### Два режима тестирования

| Режим                              | Суффикс          | Когда использовать              |
| ---------------------------------- | ---------------- | ------------------------------- |
| **Dev** (`.dev.spec.ts`)           | HTTP сервер      | Разработка UI, быстрые итерации |
| **Electron** (`.electron.spec.ts`) | Production build | Перед релизом, CI/CD            |

### Структура тестов

```
apps/animatrona-e2e/src/
├── 01-smoke/        # Запуск app, базовая навигация
├── 02-library/      # Библиотека (dev режим)
├── 03-import/       # Import wizard (electron)
├── 04-player/       # Плеер (electron)
└── 05-integration/  # Полные user flows
```

### Чеклист для Electron тестов

- [ ] Production build свежий и существует
- [ ] Тестовые fixtures созданы
- [ ] НЕ использовать `page.goto('app://...')` — только UI навигация
- [ ] Уникальный `user-data-dir` для каждого теста
- [ ] `waitForMainWindow()` после запуска app
- [ ] Stubbing диалогов ДО действия, которое их вызывает
- [ ] Один воркер (`workers: 1`) для стабильности
- [ ] Достаточные таймауты (120 сек для FFmpeg операций)

### Полезные команды

```bash
# Только smoke тесты
nx e2e animatrona-e2e -- --project=smoke

# С UI Playwright
nx e2e animatrona-e2e -- --ui

# Headed режим
nx e2e animatrona-e2e -- --headed

# По grep паттерну
nx e2e animatrona-e2e -- --grep "Import"
```

→ Подробная документация: `apps/animatrona-e2e/README.md`

---

## Архив. E2E-ранер на s1

> В [режиме только s2](deployment.md#временный-режим-только-s2-с-13-декабря-2026)
> описания s1 и s3 относятся к прежней инфраструктуре. К прежним адресам не подключайся.

> ⚠️ До 2026-09-19 раннер и staging жили на старом s3 (188.127.235.141) — он отключён. Теперь они на
> **s1**, домены — `<app>-stage.s1.letar.best`. Новый s3 (185.130.251.234) — хранилище/media/IPFS/
> GlitchTip, e2e там нет. Ключ роли в коде (`libs/infra-config`, deploy-mcp, dashboard-agent)
> переименован `s3` → `s1` 2026-09-19 (PLAN-INFRA-7.md §188); `server: "s3"` в deploy-инструментах отвергается.

Все E2E-прогоны переезжают с локальной машины на выделенный сервер s1.

### Инфраструктура

| Сервис         | Контейнер            | Порт на хосте        | Статус                   |
| -------------- | -------------------- | -------------------- | ------------------------ |
| PostgreSQL E2E | `e2e-postgres`       | 5499                 | ⛔ остановлен 2026-08-07 |
| Redis E2E      | `e2e-redis`          | 6380                 | живой, требует пароль    |
| Репозиторий    | `/home/deploy/letar` | —                    | —                        |
| Playwright     | Chromium headless    | установлен глобально | —                        |

Compose-файл: `/opt/e2e-infra/docker-compose.yml`.

⚠️ **Этот файл лежит вне git** — конфиг живого сервиса существует в одном экземпляре на одной
машине, без ревью и без восстановления из репозитория. Известный пробел, PLAN-INFRA §53.

`e2e-redis` **требует пароль** (`--requirepass` в `command:` того же compose-файла). Строка
подключения — `redis://:<пароль>@172.17.0.1:6380`, пароль берётся из `.env.staging` приложения.
Беспарольный `redis://172.17.0.1:6380` не сработает.

⚠️ **Не переводи `e2e-redis` на `127.0.0.1`.** Staging-контейнеры ходят в него через хост-гейтвей
`172.17.0.1`, loopback-привязка их отрежет. На s1 этот приём вообще неприменим — защиту держит
default-deny в `DOCKER-USER`/`INPUT` (см. [firewall.md](/.claude/docs/firewall.md), PLAN-INFRA §49).

### Запуск — через `run_e2e`, а не по SSH

Прогон запускает `dashboard-agent` на s1 (`POST /api/e2e/run`, обёртка — `run_e2e` в `deploy-mcp`).
Он передаёт `BASE_URL=https://<app>-stage.s1.letar.best`, и Playwright бьёт **в поднятый
staging-контейнер приложения**, а не в локально стартующий `nx dev`.

```
run_e2e({ app: "<app>", baseUrl: "https://<app>-stage.s1.letar.best" })
```

Держится это на `webServer.reuseExistingServer: true` в каждом `playwright.config.ts` (есть у всех
23 сьютов): раз `baseURL` уже отвечает, свой dev-сервер Playwright не поднимает.

⚠️ **Потеря `BASE_URL` не роняет прогон, а делает его ложным.** Без переменной Playwright молча
поднимает `nx dev` против локальной БД, тесты зеленеют — но проверяют не то. Прецеденты: `aboi`
2026-07-19 (ложный localhost-прогон дал совсем другой набор отказов) и регрессия `--preserve-env`
в `sudo -u deploy` 2026-07-11. Подробнее — раздел «⛔ `nx e2e <app>-e2e` зависает намертво…» выше.

### ⚠️ Лежащий staging выглядит как `Timed out waiting 120000ms from config.webServer`

Диагностика, которая сбивает с толку каждый раз. `webServer.url` — это **тот же `baseURL`**, то
есть staging-домен:

```ts
const baseURL = process.env['BASE_URL'] || 'http://localhost:3014'
webServer: { command: 'bun nx dev auth-hub', url: baseURL, reuseExistingServer: true, timeout: 120_000 }
```

Если staging не ответил на стартовую проверку, `reuseExistingServer` честно отрабатывает своё
«не отвечает — запускаю» и стартует локальный `nx dev`. Но ждёт-то Playwright ответа по
**`url`**, а локальный дев-сервер поднимается на `localhost:<порт>` и staging-домен отвечать не
заставит **никогда**. Итог гарантирован: ровно 120 секунд ожидания и таймаут `webServer`.

Сообщение указывает на дев-сервер, а причина — в недоступном staging. Читается как «Playwright не
смог поднять приложение», хотя поднял он его успешно.

**Как отличить за одну команду** — прежде чем лезть в конфиг Playwright:

```bash
curl -sS -o /dev/null -w '%{http_code}\n' https://<app>-stage.s1.letar.best/
```

Побочный эффект: после такого падения на хосте остаётся осиротевший `next dev`, и следующий прогон
падает уже с `EADDRINUSE` на dev-порту приложения. Это следствие, а не отдельная проблема — убить
процесс и разбираться с первым падением.

Найдено 2026-08-07 при попытке подтвердить, что `e2e-postgres` не используется (PLAN-INFRA §53):
падение сначала приняли за регрессию от остановки БД, но повторный прогон **после полного отката**
дал ту же ошибку — то есть проблема была там и раньше.

### Настройка нового приложения для E2E

Каркас сьюта генерируется, руками его собирать не нужно:

```bash
nx g @letar/generators:e2e-suite <app>
```

Дальше приложению нужен **свой staging-контур на s1** — `docker-compose.staging.yml` с собственной
БД (порты 5454+) и `.env.staging`. Образец — любое уже подключённое приложение, например
`apps/archetest/docker-compose.staging.yml`.

⛔ **Схема «одна общая e2e-БД на 5499 + `.env.local`» больше не применяется.** Так было до перехода
на staging-контур: приложение поднималось на раннере через `nx dev` и ходило в общий `e2e-postgres`.
Схема плоха тем, что тестировала dev-сборку вместо той, что поедет в прод, и делила состояние между
приложениями. Сам `e2e-postgres` остановлен 2026-08-07 (PLAN-INFRA §53) — 24 дня без единого
обращения. Если увидишь в `.env.local` строку вида `postgresql://e2e:e2e@localhost:5499/...` — это
остаток той схемы, а не рабочая настройка.

> `DEV_SESSION_TOKEN` при этом **общий для всех приложений**, а не свой на каждое — см. раздел ниже,
> это отдельная и до сих пор актуальная грабля.

### Особенности s1-ранера

- `ELECTRON_SKIP_BINARY_DOWNLOAD=1` — обязателен при `bun install` (Electron не нужен на сервере)
- `bun` симлинкован через `/root/.bun/` — `/root` должен быть доступен для deploy (`chmod o+x /root`)
- Playwright system deps установлены от root, браузер — от deploy пользователя

### `DEV_SESSION_TOKEN` — общий секрет для ВСЕХ приложений, не per-app

**Не генерируй свой `DEV_SESSION_TOKEN` для нового приложения** — `dashboard-agent` на s1
передаёт в `nx e2e <app>-e2e` через `POST /api/e2e/run` **один и тот же** токен из **своего
собственного окружения** (`--preserve-env=BASE_URL,DEV_SESSION_TOKEN`), а не читает
`.env.staging`/`.env.local` конкретного приложения. Если сгенерировать уникальный токен per-app
(естественная на вид идея — «свой секрет для своего приложения») — `global-setup.ts` получит от
раннера чужой (общий) токен, `createDevSessionRoute` сравнит его со своим `DEV_SESSION_TOKEN` и
отклонит с 403 — тест упадёт на `dev-session не установил cookie`.

**Правильно:** взять уже существующее значение `DEV_SESSION_TOKEN` из окружения `dashboard-agent`
на s1 (тот же токен, что и у всех остальных приложений с dev-session e2e — например
`grandslamcup`) и прописать его в `.env.staging` нового приложения. Менять общий токен — только
синхронно во всех `.env.staging` + в самом окружении `dashboard-agent`, никогда по отдельности.

Прецедент: `auth-hub-e2e` (§18.6 Сессия J, 2026-07-14) — первый прогон падал именно из-за
уникального токена, сгенерированного по аналогии с `AUTH_SECRET`/`DEV_SESSION_TOKEN` из раздела
выше («Настройка нового приложения для E2E»). Тот раздел описывает **dev-server** паттерн
(локальный `nx dev`, свои секреты нормальны); staging-docker паттерн (`docker-compose.staging.yml`

- `run_e2e` через dashboard-agent) — это другой контур, где `DEV_SESSION_TOKEN` уже общий.

### Комментарии в `docker-compose.staging.yml`/`.production.yml`: НЕ между `ports:` и портом

`deploy-affected.sh` резолвит `DB_PORT` через `grep -A 1 "ports:"` — берёт буквально следующую
строку после `ports:`. Комментарий, вставленный между `ports:` и первой записью (`- '5455:5432'`),
перехватывает эту позицию — `DB_PORT` остаётся пустым, скрипт падает на дефолтный `5432`
(`Can't reach database server at localhost:5432`, хотя контейнер реально слушает другой порт).
Комментарии, поясняющие выбор порта, должны стоять НАД блоком `ports:`, не внутри него.

- `nx zenstack:generate` не работает без предварительной сборки `libs/zenstack-form-plugin` — используй уже сгенерированные файлы из репо

### Обновление репозитория

```bash
ssh deploy@"${VERIFIED_RUNNER_HOST:?}"
cd /home/deploy/letar
GIT_SSH_COMMAND="ssh -i /home/deploy/.ssh/id_ed25519" git pull --recurse-submodules
ELECTRON_SKIP_BINARY_DOWNLOAD=1 bun install --frozen-lockfile
```

### Cron (ежедневный прогон)

```bash
# /etc/cron.d/e2e-runner
0 2 * * * deploy cd /home/deploy/letar && nx run-many --target=e2e --parallel=3
```

### Ловушки свежего s1 (2026-09-19, после разноса s3)

⚠️ **Staging-БД на новом сервере пусты.** `run_e2e` без предшествующего `deploy_app(staging, seed:true)`
даёт десятки «элемент не найден» (пример: archetest — 15 падений `quiz-option`), хотя приложение
живо. Порядок перед первым прогоном на чистом сервере: `deploy_app(staging, seed: true)` → `run_e2e`.

⚠️ **`.last-e2e-status/reports/` должен принадлежать `deploy`.** Агент пишет статус от root, Playwright —
от `deploy`; после первого запуска на чистом сервере отчёт падает с `EACCES` при том, что тесты
зелёные. Лечение: `chown -R deploy:deploy /home/deploy/letar/.last-e2e-status`.

⚠️ **Пробу `pgrep -f "nx e2e"` внутри своей `ssh`-команды не писать** — `pgrep` находит командную
строку самого `sh -c` и вечно отвечает «идёт». Смотри `ps -eo args | grep -E "playwright.* test"` или
итоговый `.last-e2e-status/<app>.json`.

⚠️ **Отказ гейта «e2e прогонялся на X, а деплоится Y» — читай, а не считай багом.** Гейт
сравнивает коммит из `.last-e2e-status/<app>.json` (s1) с **`origin/main`** чекаута deploy-mcp после
`git fetch` — не с локальным `HEAD` (это чинилось ещё 2026-07-29, `f3975a520`; первая версия этой
заметки от 2026-09-19 ошибочно утверждала обратное). Непушнутые локальные коммиты в сравнении не
участвуют. Расхождение X≠Y значит, что в `origin/main` между ними появилось изменение, которое
`nx affected` считает затрагивающим приложение — например bump submodule приложения (в `git diff`
он виден как путь `apps/<app>`). Текст отказа теперь сам называет оба полных SHA, источник
каждого и первые изменённые пути, плюс готовую команду `git diff --stat X..Y`. Лечение —
повторить `deploy_app(staging)` → `run_e2e` на текущем `origin/main`.

⚠️ **`run_e2e` принимает ровно `app`, `baseUrl`, `project`, `grep`, `workers`.** Произвольных флагов
Playwright (`extraArgs`) нет. Раньше схема была нестрогой, и zod молча выбрасывал неизвестный ключ:
запрос «`--project=… --grep …`» через несуществующий `extraArgs` (2026-09-19) превращался в прогон
всего набора — лог агента показывал `nx e2e <app>-e2e -- --reporter=json` без единого фильтра.
Теперь схема строгая (`z.strictObject`) — неизвестный аргумент даёт `Input validation error`, а ответ
инструмента печатает применённые фильтры («Фильтры: … / не заданы — идёт весь набор»). Сам
`dashboard-agent` фильтры пробрасывает верно: `nx e2e <app>-e2e -- --project=X --grep "Y"` через
executor `@nx/playwright:playwright` формирует `playwright test --project=X --grep=Y` (проверено
`--list` локально, 1 тест из 64).

⚠️ **Красный e2e после переноса форм на `@letar/forms`** — почти всегда устаревшие селекторы:
автосгенерированные id (`_R_…`) вместо ручных `#email`/`#login-email`. Библиотека не виновата.
Искать поля по `autocomplete`/`type`/`getByLabel`, не по id.
