# Changelog

Все изменения библиотеки @letar/auth документируются в этом файле.

Формат основан на [Keep a Changelog](https://keepachangelog.com/ru/1.0.0/),
версионирование следует [Semantic Versioning](https://semver.org/lang/ru/).

## [Unreleased]

## [0.18.2] - 2026-12-11

- Восстановлена проверка типов инициализации OAuth Provider 1.7.30 с Bun.

## [0.18.1] - 2026-12-11

- Общий почтовый вход и синхронизация вкладок переэкспортируются из `@letar/email-auth`.
- Вход сообщает браузеру о завершении попытки по ссылке с другого устройства.

## [0.18.0] - 2026-12-11

### Added

- Плагин `emailSignIn` и PostgreSQL-хранилище для входа по ссылке или коду из одного письма.
- `AuthSessionSync` и сигнал смены сессии для обновления открытых вкладок приложения.

## [0.17.1] - 2026-10-16

### Fixed

- Исправлены SVG логотипов ВКонтакте и Яндекса: знаки центрированы на круглом фоне одинакового размера.

## [0.17.0] - 2026-09-27

### Added

- `withCredentialAccountIssuer()` / `CREDENTIAL_ACCOUNT_ISSUER` в `@letar/auth/server` — хук `databaseHooks.account.create.before`, проставляющий `issuer = 'local:credential'` credential-аккаунту (сброс пароля создавал его с NULL, см. `.claude/docs/better-auth-1.7-account-issuer-field.md`).

### Changed

- `createAuth`/`createAuthAsync` оборачивают `profile.databaseHooks` этим хуком автоматически.

## [0.16.0] - 2026-09-21

### Changed

- **`assertAuthOk`: английский `message` Better Auth больше не перекрывает локализованный текст
  формы.** Раньше `result.error.message` бросался раньше `defaultMessage`, и на `/login`
  пользователь видел «Invalid email or password». Теперь приоритет: `messages[code]` →
  серверный `message` с кириллицей (сервер локализовал сам) → `defaultMessage` (если у ошибки
  есть `code` — `message` там английская заготовка каталога Better Auth) → серверный `message`
  (ошибка без `code`: rate-limit и т. п. не маскируется под «Неверный пароль») → «Произошла ошибка».
  Второй аргумент по-прежнему принимает строку.

### Added

- `assertAuthOk(result, { defaultMessage?, messages? })`, `resolveAuthErrorMessage(error, options)`,
  `AssertAuthOkOptions`, `AUTH_ERROR_MESSAGES_RU` (готовый словарь кодов для ru-приложений;
  подключается явно — многоязычные берут тексты из своего i18n). `AuthResultLike.error.status`.

## [0.15.3] - 2026-09-17

### Added

- **Регрессионный тест на TODO из `create-dev-session-route.ts`**: сессия, созданная фабрикой,
  теперь прогоняется через настоящий `betterAuth().api.getSession()` (не мок) поверх
  `memoryAdapter` из самого better-auth — если формат подписи cookie или её имя разойдутся с
  реальным Better Auth в будущей версии, тест упадёт первым, а не бэкдор молча перестанет
  работать в проде/на staging незамеченным. Поводом послужила проверка domwellbes: сообщённый
  «сломанный dev-session bypass» на деле оказался тем, что `/admin/` (с завершающим слэшем)
  безусловно отдаёт 308 на канонический `/admin` — обычная нормализация Next.js, не связанная с
  аутентификацией; `fetch(..., {redirect:'manual'})` в браузере намеренно скрывает статус/Location
  таких ответов (`type: 'opaqueredirect'`), что и было принято за редирект на `/sign-in`.

## [0.15.2] - 2026-09-15

### Added

- **`HubProviderAuthProfile`: новые необязательные поля `disabledPaths` и
  `revokeSessionsOnPasswordReset`** (PLAN_EMAIL_CODE.md Фаза A, auth-hub) — пробрасываются в
  верхнеуровневые опции `betterAuth()` (`disabledPaths`) и в `emailAndPassword` соответственно.
  Оба необязательны и по умолчанию отсутствуют в итоговом конфиге — существующие потребители не
  затронуты.

## [0.15.1] - 2026-09-15

### Fixed

- **README: задокументировано, что `ResendVerificationButton` принимает `authClient` напрямую —
  адаптер не нужен.** Найдено при переносе auth-страниц aboi на `@letar/forms`: 9 приложений
  (aboi ×2, domwellbes ×2, dsperevod ×2, svoichuzhie ×3) независимо завели дословно одинаковый
  `const resendClient = useMemo(() => ({ sendVerificationEmail: ... }), [])`, хотя
  `ResendCapableAuthClient` — узкий структурный тип именно ради того, чтобы полный клиент Better
  Auth (включая `createAuthClientWithOAuth`) в него укладывался без обёртки: `auth-hub` и
  `domwellbes/cabinet` уже передавали `authClient` напрямую и типчекались чисто. Адаптеры убраны
  из всех 9 мест, `nx typecheck:tsgo`/`nx lint` зелёные на всех пяти затронутых приложениях
  (aboi, domwellbes, dsperevod, svoichuzhie, auth-hub). Изменений в самом компоненте нет — только
  README получил явный пример и предупреждение.

## [0.15.0] - 2026-09-15

### Added

- **Код из письма + уведомление других вкладок — общий серверный слой** (Фаза 0
  `PLAN_EMAIL_CODE.md`, R1–R6): `createVerificationStreamToken`/`readVerificationStreamToken`
  (`./server`) — подписанный HMAC-SHA256 токен SSE-потока подтверждения email вместо email в URL
  (ключ HMAC производный от `secret`, не сам `secret`); `verificationStreamCookie()` — Better
  Auth плагин, ставящий httpOnly-cookie с этим токеном после `/sign-up/email` и
  `/send-verification-email` (⚠️ должен стоять в `plugins` до `nextCookies()`);
  `createVerificationStreamRoute(options)` — фабрика Next.js Route Handler для самого SSE-потока
  (401 без валидной cookie, не 404 для неизвестного email — иначе роут превращается в оракул
  «есть ли аккаунт»); `createEmailCodeOptions(deps)`/`EMAIL_CODE_DEFAULTS`/
  `EMAIL_CODE_DISABLED_PATHS`/`createEmailVerificationCode` — общая сборка опций плагина
  `emailOTP` и хелпер R2 (код создаётся через `auth.api.createVerificationOTP` внутри
  `sendVerificationEmail` приложения, не через встроенный `sendVerificationOnSignUp` плагина —
  `overrideDefaultEmailVerification` не работает из-за `defu`-склейки опций в `runPluginInit`
  better-auth). Оба приложения-потребителя (auth-hub, приватный пилот) реализуют по этому слою
  свою Фазу A/аналог — сам этот слой ничего не меняет в существующих потребителях `@letar/auth`.

## [0.14.0] - 2026-09-14

### Added

- **`assertAuthOk(result, defaultMessage?)`, `AuthResultLike`** (`@letar/auth/client`) —
  throw-bridge между Better Auth `authClient.*` (`{ data, error }`, не бросает) и контрактом
  `@letar/forms` (`onSubmit` обязан бросать). Структурный тип по образцу
  `ResendCapableAuthClient` — не завязан на полный тип клиента. Заведён проактивно перед
  миграцией auth-страниц aboi/dsperevod/studio/svoichuzhie на `@letar/forms` (после domwellbes —
  четвёртый независимый потребитель одного и того же паттерна, дублировать его ещё 4 раза не
  имело смысла). Не заменяет ветвление по `result.error.code` (например показ кнопки повторной
  отправки письма при `EMAIL_NOT_VERIFIED`) — только устраняет финальный
  `if (result.error) throw new Error(...)`. См. `libs/forms/docs/server-errors.md`
  §«Better Auth — throw-bridge».

## [0.13.0] - 2026-08-31

### Added

- **`createLazyPrismaAuthClient(PrismaClientCtor, options?)`** — ленивая `Proxy`-обёртка нативного
  `PrismaClient` для `prismaAdapter()`. Вынесено после пятого дословного дубля кода в
  `dashboard`/`mandala`/`svoichuzhie`/`dsperevod`/`domwellbes` — все пять приложений столкнулись с
  несовместимостью ZenStack v3 ORM-клиента (Kysely под капотом) и better-auth `prismaAdapter()`
  независимо друг от друга. `@prisma/adapter-pg` добавлен в `dependencies`.

## [0.12.3] - 2026-08-28

### Fixed

- **`createDevSessionRoute`: credential-аккаунт создавался с полями, которые Better Auth 1.7+ не
  распознаёт при входе.** `accountId` был равен email вместо `user.id`, поле `issuer` не
  заполнялось вовсе — `internal-adapter.mjs` (`findAccountByKey`/`findCredentialAccount`) ищет
  credential-аккаунт строгим совпадением `providerId+issuer+accountId`, где `accountId` — id
  пользователя, а `issuer` — `'local:credential'` (то же самое, что сам Better Auth пишет при
  `/sign-up/email`). Раньше это работало только потому, что до 1.7 issuer не проверялся;
  апгрейд молча сломал реальный вход по email+паролю для e2e-фикстур на staging (не dev-session
  cookie-обход, а честный `/sign-in/email` — например `10-auth.spec.ts` в svoichuzhie). Заодно
  проверка на существующий аккаунт теперь матчится по тем же (корректным) полям — старая,
  созданная до фикса запись с неверным `accountId`/`issuer` больше не считается «уже
  существующей» и не блокирует создание правильной. См.
  `.claude/docs/better-auth-1.7-account-issuer-field.md`.

## [0.12.2] - 2026-08-27

### Changed

- **`createLogoutAction`: `oidcLogout.issuer` вместо ручного `endSessionUrl`.** Восемь приложений
  (aprel8008, archetest, animatrona-tracker, dashboard, domwellbes, grandslamcup, kami, time)
  собирали URL RP-Initiated Logout вручную с опечаткой в пути (`/oauth2/endsession` вместо
  реально зарегистрированного `@better-auth/oauth-provider` `/oauth2/end-session`). Новый
  `issuer` выводит `end_session_endpoint` автоматически
  (`${issuer}/api/auth${OIDC_END_SESSION_PATH}`, константа экспортирована); `endSessionUrl`
  оставлен как `@deprecated` для обратной совместимости. См.
  `.claude/docs/better-auth-oauth-provider-schema-drift.md`.

## [0.12.0] - 2026-08-25

### Changed

- **Миграция на Better Auth 1.7: `oidcProvider`/`genericOAuthClient` убраны из ядра пакета.**
  Обычный `bun update` в пределах существовавшего `^1.6.x` диапазона поднял `better-auth` до
  `1.7.1` через `bun.lock` (caret на 1.x.x это допускает) и сломал сборку каждого приложения,
  импортирующего `@letar/auth/server` — `better-auth/plugins/oidc-provider` перестал существовать.
  - **Сервер** (`create-auth/index.ts`, hub-provider режим): `oidcProviderPlugin` из ядра заменён
    на `oauthProvider` из нового пакета `@better-auth/oauth-provider`, добавлен обязательный для
    него `jwt()`-плагин. `OidcProviderConfig.requirePKCE` удалён — PKCE теперь всегда обязателен
    (OAuth 2.1), опция отключить исчезла из самого better-auth.
  - **Клиент** (`create-auth-client.ts`): `genericOAuthClient()` убран без замены в апстриме —
    провайдеры генерик-OAuth (Yandex, Ключница/`letar-auth`, Shikimori) теперь входят через
    `signIn.social({ provider })`. `createAuthClientWithOAuth()` сохраняет прежний публичный API
    (`signIn.oauth2({ providerId, ... })`) как тонкий алиас над `signIn.social`, чтобы не
    переписывать вызовы во всех потребителях (`createSignInWithLetarAuth` и 2 прямых вызова в
    `animatrona-tracker`).
  - Новая зависимость `@better-auth/oauth-provider` — в корневом `package.json` и в
    `peerDependencies` этой библиотеки.
  - Разбор класса проблемы —
    [better-auth-1.7-oidc-provider-removed.md](/.claude/docs/better-auth-1.7-oidc-provider-removed.md).
  - ⚠️ Реальный OIDC-флоу через новый `oauthProvider` (login → consent → токен → discovery) на
    auth-hub/Ключнице не прогнан живьём в этой сессии — только typecheck/lint/test библиотеки и
    живой рендер одного приложения-потребителя (aboi, standalone-режим, `oauthProvider` не
    затронут). Проверить живым входом через Ключницу перед следующим деплоем auth-hub.

## [0.11.3] - 2026-07-28

### Changed

- **`ResendVerificationButton` переиспользует `useResendCountdown` из `@letar/pin-auth/client`**
  вместо заинлайненного дубликата cooldown-логики (хвост Этапа 1 из корневого `PLAN.md`, отложенный
  ранее из-за отсутствия cross-lib резолва по имени пакета на уровне `libs/`). Резолв работает через
  обычный `bun install` workspace-симлинк (`libs/auth/node_modules/@letar/pin-auth`) + `exports`
  пакета — ручной `paths`-маппинг в tsconfig не потребовался, Nx сам подхватил зависимость в граф.
  Поведение компонента не изменилось (тот же контракт `ResendVerificationButtonProps`).

## [0.11.2] - 2026-07-21

### Fixed

- **`createAuthClient`/`createAuthClientWithOAuth` — тот же класс бага build-time `NEXT_PUBLIC_*`,
  что чинили в `dsperevod`/`svoichuzhie` (см. 0.11.1 выше и `authClient` в этих приложениях)**,
  но в самой общей фабрике: дефолт был `baseURL ?? process.env.NEXT_PUBLIC_APP_URL` — если
  `NEXT_PUBLIC_APP_URL` не передан как build ARG в `Dockerfile.production` (обычная практика в
  этом монорепо), в бандле навсегда остаётся `undefined`. Затрагивало 9 приложений, вызывающих
  фабрику без явного `baseURL` (`animatrona-tracker`, `aprel8008`, `archetest`, `auth-hub`,
  `dashboard`, `grandslamcup`, `mandala`, `studio`, `time`) — не проверялось живьём на всех,
  теоретический риск, не подтверждённый инцидент. Новый `resolveClientBaseURL()`:
  явный параметр → `NEXT_PUBLIC_APP_URL` → `window.location.origin` (runtime, не зависит от
  build-time переменных вообще). Обратная совместимость полная — сигнатуры функций не изменились.

## [0.11.1] - 2026-07-21

### Added

- **`createDevSessionRoute` — опциональный query-параметр `password`** (PLAN.md §18.7 batch2,
  найдено на `svoichuzhie` `10-auth.spec.ts:48`). Dev-session bypass создавал только `User`+
  `Session`, без единой записи `Account` — фикстуры, заведённые этим путём, физически не могли
  пройти реальный `/sign-in/email` (Better Auth ищет `providerId='credential'` и не находит ни
  одной `Account`, лог `"Credential account not found"`). Теперь при передаче `password` роут
  дополнительно создаёт (idempotent, не трогает уже существующую запись) `Account` с
  `providerId: 'credential'` и хешем через `hashPassword` из `@better-auth/utils/password` (тот же
  формат, что и дефолтный scrypt Better Auth). Обратная совместимость: без `password` в query —
  поведение не меняется, `account` в `DevSessionPrismaClient` опционален.

## [0.11.0] - 2026-07-17

### Added

- `SocialProvidersList`/`SocialProviderForm` (`@letar/auth/client`) + `createSocialProviderActions`
  (`@letar/auth/server`) — self-service админка Tier 2 OAuth-провайдеров (§Этап 8 корневого
  PLAN.md). Извлечено из трёх дословно продублированных реализаций (dsperevod → aboi →
  driving-school), по тому же приёму, что и `AuthModeSettings`. Presentational-компоненты на
  чистом React (без `@letar/forms`), server action-фабрика структурно типизирована (не завязана
  на конкретный Prisma-клиент/auth-guard).
- `tryGetEncryptionKey()` (`@letar/auth/server`) — как `getEncryptionKey()`, но возвращает `null`
  вместо исключения при отсутствующем/невалидном `AUTH_ENCRYPTION_KEY`. Для приложений, где
  строгий fail-fast недопустим (уже работающий в проде Tier2-соц-вход на env-переменных).

## [0.9.0] - 2026-07-16

### Added

- `AuthModeSettings`/`AuthModeRequestForm` (`@letar/auth/client`) — Tier 1/Tier 2 informed-consent
  UI (§2.3/Этап 8 корневого PLAN.md). Извлечено из трёх дословно продублированных реализаций
  (dsperevod → aboi → driving-school) в переиспользуемый компонент; data-fetching остаётся в
  приложении, переиспользуется презентационная часть + чекбокс-форма запроса перехода.

## [0.8.2] - 2026-07-11

### Fixed

- `createDevSessionRoute` ставил cookie сессии под именем `better-auth.session_token` без
  `__Secure-` префикса и без атрибута `Secure`. Better Auth сам вычисляет имя cookie через
  `createCookieGetter` (`better-auth/dist/cookies/index.mjs`): если `baseURL`, переданный в
  `betterAuth()`, начинается с `https://` (обычный случай для staging/prod), реальное имя cookie —
  `__Secure-better-auth.session_token`, а без `Secure`-атрибута браузер по спецификации
  (`__Secure-` prefix requirement, RFC 6265bis) вообще не примет такую cookie. Session-lookup
  (`getSession()`) искал cookie под правильным именем и не находил её под нашим — сессия
  создавалась и валидна в БД, но `/admin` редиректил на `/sign-in`. Найдено BlackCove на живом
  staging-прогоне grandslamcup (после фикса 0.8.1 редирект на `0.0.0.0` был устранён, но
  `03-admin.spec.ts` всё ещё падал по этой второй причине).

  Добавлена новая опция `useSecureCookies?: boolean` (по умолчанию —
  `process.env.BETTER_AUTH_URL?.startsWith('https://')`, тот же источник, что обычно передают
  как `baseURL` в `betterAuth()`), которая повторяет логику Better Auth: добавляет `__Secure-`
  префикс к имени cookie и атрибут `Secure` к `Set-Cookie`.

## [0.8.1] - 2026-07-11

### Fixed

- `createDevSessionRoute` строил редирект от `request.url` — за Docker port-forward и NPM
  reverse-proxy это резолвится во внутренний bind-адрес контейнера (`http://0.0.0.0:<port>/...`,
  Next.js standalone слушает `0.0.0.0`), а не в клиентский host:port. Cookie сессии устанавливалась
  корректно, но браузер получал 307 на несуществующий `0.0.0.0` → `ERR_CONNECTION_REFUSED`. Найдено
  BlackCove на живом staging-прогоне grandslamcup. Теперь base URL резолвится из заголовков
  `x-forwarded-host`/`host` (`x-forwarded-proto` для схемы), с фолбэком на `request.url`, если
  заголовки отсутствуют.

## [0.8.0] - 2026-07-11

### `createDevSessionRoute` — переиспользуемый dev-only логин без OIDC для staging-e2e

**Added:**

- `createDevSessionRoute(options)` — фабрика Next.js route handler'а, создающего Better Auth
  сессию без пароля/OIDC для e2e-тестов и preview-аудита. Извлечено из grandslamcup (первого
  приложения со staging-e2e пайплайном, §18 PLAN.md) в общую библиотеку, чтобы следующие
  приложения не копипастили и не переизобретали защиту.
- Двойная защита от случайного открытия на реальном проде: явный флаг
  `process.env.ALLOW_DEV_SESSION === 'true'` + секретный `DEV_SESSION_TOKEN` (constant-time
  сравнение). `NODE_ENV === 'production'` НЕ используется как индикатор — production-билд
  Next.js (`next build`/`next start`, которым собирается и staging-образ) всегда выставляет
  `NODE_ENV=production` независимо от реального окружения, поэтому старая проверка была
  структурно сломана на staging.
- `DevSessionPrismaClient`, `CreateDevSessionRouteOptions` — публичные типы.

## [0.3.0] - 2026-05-30

### ResendVerificationButton + UX при SMTP-ошибке (Этап 1.4 auth-унификации)

**Added:**

- `ResendVerificationButton` — кнопка повторной отправки письма email-верификации
  - Тонкая обёртка над `authClient.sendVerificationEmail` (клиент передаётся пропом)
  - Встроенный cooldown с обратным отсчётом «Отправить повторно через {n} с»
  - **§13.4:** cooldown запускается ТОЛЬКО при успешной отправке; при ошибке кнопка
    остаётся доступной, пользователю показывается нейтральное сообщение (без деталей SMTP)
  - Колбэки `onSent` / `onError`
- `ResendCapableAuthClient`, `ResendVerificationButtonProps` — публичные типы

## [0.2.0] - 2026-01-19

### OAuth привязка аккаунтов + VK авторизация

Добавлены компоненты и хелперы для страницы управления связанными OAuth аккаунтами.

**Added:**

- `VKIcon` — SVG иконка ВКонтакте для OAuth кнопок
- `ConnectedAccountsList` — клиентский компонент для управления привязанными OAuth аккаунтами
  - Отображение статуса каждого провайдера (привязан/не привязан)
  - Кнопки привязки/отвязки аккаунтов
  - Карточка Email + пароль со статусом
  - Поддержка кастомного Telegram виджета через `telegramWidget` prop
  - Кастомные иконки через `providerIcons` prop
- `AccountCard` — карточка отдельного провайдера
- `createUnlinkAccountAction` — фабрика Server Action для отвязки OAuth аккаунтов
  - Проверка авторизации
  - Валидация: нельзя отвязать последний способ входа
  - Автоматическая revalidatePath
- `AccountBase` тип — базовый интерфейс для связанного аккаунта
- `UnlinkAccountResult` тип — результат операции отвязки

**Changed:**

- Расширен тип `OAuthProvider` — добавлен `'vk'`
- Обновлены `defaultProviderIcons` и `defaultProviderLabels` для VK
- Добавлен VK в `socialProviders` (Better Auth native provider)

**Technical:**

- Добавлен `"lib": ["ESNext", "DOM"]` в tsconfig.lib.json для поддержки DOM типов

---

## [0.1.0] - 2026-01-10

### Начальный релиз

**Added:**

- `createAuthClient` — создание базового Better Auth клиента
- `createAuthClientWithOAuth` — клиент с поддержкой genericOAuth (Yandex и др.)
- `OnlyFor` — компонент условного рендеринга по роли
- `SessionProvider` — провайдер сессии для React
- `createSessionHelpers` — хелперы для работы с сессией (getSession, getCurrentUser)
- `createAuthGuards` — guard функции для защиты роутов (requireAuth, requireRole, requireAdmin)
- `createAuthChecks` — функции проверки без редиректов (isAuthenticated, hasRole, isAdmin)
- Иконки провайдеров: `GoogleIcon`, `YandexIcon`, `GitHubIcon`, `TelegramIcon`
- `OAuthButtons` — компонент с кнопками OAuth провайдеров

---

**Последнее обновление:** 2026-01-19
