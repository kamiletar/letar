# @letar/e2e-testing

Общие хелперы для Playwright `global-setup.ts` приложений монорепо.

## Изменения 0.2.1

`fillWithHydrationRetry` ограничивает `fill` и `toHaveValue` каждой попытки одной
секундой (или четвертью общего бюджета для короткого таймаута). Вложенная проверка
больше не расходует весь бюджет `toPass` до повторного ввода. Браузерная регрессия
`mugcup-e2e/src/hydration-retry.spec.ts` намеренно сбрасывает первый ввод.

`checkWithHydrationRetry` и `setInputFilesWithHydrationRetry` используют такой же бюджет для
вложенных действий и проверок. Регрессии без сервера запускаются через `nx e2e @letar/e2e-testing`.

## Проблема

Staging-раннер (s3, `run_e2e`) физически не имеет доступа к `DATABASE_URL` приложения — прямая
запись тестовых пользователей в БД из `global-setup.ts` работает только локально/в CI. Для
staging используется отдельный staging-only роут `/api/auth/dev-session` (`createDevSessionRoute`
из `@letar/auth/server`) — логин без пароля/OIDC по секретному токену (`DEV_SESSION_TOKEN`,
только `.env.staging`, см. `.claude/rules/env-files.md`).

Этот паттерн уже реализован в нескольких приложениях (`driving-school-e2e`, `svoichuzhie-e2e`) —
`@letar/e2e-testing` выносит общую часть, чтобы не копировать её в каждое следующее.

## API

- `upsertCredentialAccount(db, { userId, hashedPassword })` — создаёт/обновляет Better Auth
  credential-`Account` (providerId `'credential'`, accountId = `userId`, issuer
  `'local:credential'` — Better Auth 1.7+ ищет аккаунт строгим совпадением всех трёх, см.
  `.claude/docs/better-auth-1.7-account-issuer-field.md`). `db` — минимальная структурная форма
  `{ account: { upsert } }`, подходит generated Prisma-клиент любого приложения без явного
  приведения типа. Хеширование пароля — на вызывающей стороне (bcrypt/scrypt в зависимости от
  того, чем приложение хеширует пароли при регистрации), функция принимает уже готовый хеш.

  ```ts
  import { upsertCredentialAccount } from '@letar/e2e-testing'

  const hashedPassword = await hash(data.password, 12) // или Better Auth scrypt-формат
  await upsertCredentialAccount(db, { userId: user.id, hashedPassword })
  ```

- `storagePaths(e2eRoot, filename)` — пути для записи `storageState` (config-директория + CWD).
- `requireDevSessionToken()` — читает `DEV_SESSION_TOKEN` из окружения, бросает понятную ошибку
  вместо непрозрачного 403 при пустом значении.
- `openDevSessionPage({ browser, baseURL, token, redirect, email?, locale?, prepare? })` — открывает страницу под dev-session в **отдельном контексте** (гость в основном `page`, админ рядом), проверяет `response.ok()` и финальный pathname, а не `waitForURL`; при неудаче сам закрывает контекст, при успехе контекст закрывает вызывающий (`page.context().close()`). `prepare` — подготовка страницы до логина (например согласие на cookie). Для одной роли на весь набор проще `devSessionLogin` + `storageState`.
- `devSessionLogin(options)` — логинится через `/api/auth/dev-session`, опционально делает
  дополнительный переход (`postLoginPath`) для триггера серверных побочных эффектов, сохраняет
  `storageState`.
- `clickWithHydrationRetry(clickTarget, waitFor, firstTimeoutMs?, retryTimeoutMs?)` — клик,
  устойчивый к гонке гидратации React у controlled-компонентов (например Chakra
  `Checkbox.Root`). Если клик по нативному элементу физически происходит до того, как React
  навесил обработчик во время гидратации, состояние откатывается назад без ошибки
  actionability. Хелпер кликает, коротко ждёт условие (`waitFor.state`: `'enabled'` или
  `'visible'` у `waitFor.locator`), и если оно не наступило — кликает ещё раз и ждёт дольше
  (к этому моменту гидратация уже гарантированно завершена). Найдено 2026-07-29 в archetest на
  controlled-чекбоксе согласия. Использовать, когда ожидаемый эффект клика виден на ДРУГОМ
  элементе (например кнопка становится enabled).

  ```ts
  import { clickWithHydrationRetry } from '@letar/e2e-testing'

  const startButton = page.getByRole('button', { name: 'Начать тест' })
  const consentCheckbox = page.locator('[data-part="control"]').first()
  await clickWithHydrationRetry(consentCheckbox, { locator: startButton, state: 'enabled' })
  ```

- `fillWithHydrationRetry(locator, value, timeoutMs?)` — заполняет controlled-инпут с ретраем до
  подтверждения значения через `toHaveValue()`. Тот же класс гонки, что и у `clickWithHydrationRetry`,
  но применительно к тексту: `.fill()` может сработать до навешивания `onChange` во время
  гидратации, либо соседний `.fill()`/клик в той же форме триггерит re-render, откатывающий уже
  введённое значение. Найдено 2026-08-08 в aboi (WebKit), затем независимо переоткрыто в
  svoichuzhie — обе локальные копии консолидированы сюда 2026-08-09.

  ```ts
  import { fillWithHydrationRetry } from '@letar/e2e-testing'

  await fillWithHydrationRetry(page.locator('#email'), 'user@example.com')
  ```

- `fillStable(fields, timeoutMs?)` — заполняет несколько полей одной формы и выходит, только когда
  **все** держат значение одновременно. WebKit сбрасывает ранее заполненный controlled-инпут при
  заполнении соседнего поля — последовательные `fillWithHydrationRetry` по каждому полю (даже с
  повторным проходом перед сабмитом) этого не гарантируют: последний `fill()` может стереть первое
  поле. Найдено 2026-08-08 в aboi, переоткрыто в domwellbes (2026-09-23) и dsperevod — все три
  ручных обхода сведены сюда 2026-09-24. Для одного поля (гонка гидратации) хватает
  `fillWithHydrationRetry`.

  ```ts
  import { fillStable } from '@letar/e2e-testing'

  await fillStable([
    [page.locator('#email'), email],
    [page.locator('#password'), password],
  ])
  ```

- `checkWithHydrationRetry(clickTarget, checkboxLocator, timeoutMs?)` — устанавливает
  checked-состояние controlled-чекбокса с ретраем, идемпотентным относительно уже достигнутого
  состояния (перед каждой попыткой проверяет `isChecked()`, кликает только если ещё не checked —
  в отличие от `clickWithHydrationRetry` здесь повторный клик был бы неверен, он снял бы уже
  выставленную галочку). `clickTarget` — обычно `[data-part="control"]` (Zag.js вешает toggle
  именно на control-часть, не на `<label>` целиком). Найдено 2026-08-09 в svoichuzhie,
  подтверждено трейсом на staging.

  ```ts
  import { checkWithHydrationRetry } from '@letar/e2e-testing'

  const control = footer.locator('[data-part="control"]').first()
  const checkbox = footer.locator('input[type="checkbox"]').first()
  await checkWithHydrationRetry(control, checkbox)
  ```

- `setInputFilesWithHydrationRetry(fileInput, files, waitFor, timeoutMs?)` — устанавливает файлы
  на `<input type="file">` с ретраем до подтверждения побочного эффекта. `setInputFiles()`
  диспатчит трастовые `input`/`change` сразу, физически проставляя `input.files` — но если React
  ещё не навесил `onChange` (гидратация не завершилась), событие тихо теряется точно так же, как
  и у `fillWithHydrationRetry`. Повторный `setInputFiles()` с теми же файлами идемпотентен, ретрай
  безопасен. ⚠️ Клик по скрытому `<input type="file">` через `page.waitForEvent('filechooser')` +
  клик по видимому контейнеру-триггеру **не решает** эту гонку — сам клик по ещё не
  гидрированному контейнеру тоже теряется (90с таймаут на `filechooser` вместо потерянного
  `change`). Найдено 2026-09-22 в domwellbes на Dropzone-паттерне (скрытый input + div-триггер).

  ```ts
  import { setInputFilesWithHydrationRetry } from '@letar/e2e-testing'

  const fileInput = page.locator('input[type="file"]')
  const parseButton = page.getByRole('button', { name: 'Разобрать файл' })
  await setInputFilesWithHydrationRetry(
    fileInput,
    { name: 'quote.xlsx', mimeType: '...', buffer },
    { locator: parseButton, state: 'enabled' },
  )
  ```

  ⚠️ **Не годится, если компонент дизейблит сам `<input>` на время загрузки** (например
  `ImageUploadField` из `@letar/image-upload`, где `Dropzone` получает `disabled={isLoading}`).
  Повторный `setInputFiles()` внутри ретрая упирается в actionability-проверку Playwright
  («элемент должен быть enabled») и виснет в ожидании, съедая весь `timeoutMs` вместо того, чтобы
  дать первой загрузке время завершиться — итог стабильный `Timeout ...ms exceeded`, не флейк.
  Проверено на `mandala` (2026-09-22, 2/2 падений) — для таких Dropzone нужен одноразовый
  `setInputFiles()` без ретрая, см. `.claude/docs/e2e-testing.md` § «networkidle в dev-режиме
  Next.js».

## Пример

```ts
// apps/my-app-e2e/src/global-setup.ts
import { devSessionLogin, requireDevSessionToken, storagePaths } from '@letar/e2e-testing'
import { resolve } from 'path'

const E2E_ROOT = resolve(__dirname, '..')
const BASE_URL = process.env['BASE_URL'] || 'http://localhost:3000'

async function stagingGlobalSetup() {
  const token = requireDevSessionToken()
  await devSessionLogin({
    baseURL: BASE_URL,
    email: 'e2e-admin@my-app.test',
    redirect: '/admin',
    token,
    paths: storagePaths(E2E_ROOT, 'admin.json'),
  })
}

export default async function globalSetup() {
  if (process.env['DEV_SESSION_TOKEN']) {
    return stagingGlobalSetup()
  }
  // локальный/CI-флоу — прямая запись в БД, без изменений
}
```

## Приложение приложения

В `apps/<app>/src/app/api/auth/dev-session/route.ts`:

```ts
import { prisma } from '@/lib/db'
import { createDevSessionRoute } from '@letar/auth/server'

export const GET = createDevSessionRoute({
  prisma,
  authSecret: process.env.BETTER_AUTH_SECRET ?? '',
  defaultEmail: 'e2e-admin@my-app.test',
  defaultRedirect: '/admin',
  buildUserData: (email) => ({ role: email.includes('admin') ? 'ADMIN' : 'USER' }),
})
```
