# Changelog

Формат основан на [Keep a Changelog](https://keepachangelog.com/ru/1.0.0/).

## 0.9.4 — 2026-12-27

- Обновлены зависимости `@simplewebauthn/browser` до `14.2.0`, `@simplewebauthn/server` до `14.2.1` (LT-522).

## 0.9.3 — 2026-12-27

- Обновлены зависимости `geoip-lite` до `2.0.3` (LT-522).

## [Unreleased]

## [0.9.2] - 2026-12-12

### Fixed

- Ключница завершает сессию текущего браузера при выходе через доверенный интерфейс Time.

## [0.9.1] - 2026-12-12

### Fixed

- После подтверждения выхода через Ключницу Chromium возвращается на зарегистрированный адрес приложения.

## [0.9.0] - 2026-12-11

### Added

- Одно письмо для входа по ссылке или шестизначному коду. Вход и выход обновляют соседние вкладки Ключницы.
- Почтовый вход продолжает подписанный OIDC-запрос с исходными state и PKCE после создания сессии.

### Changed

- Старые magic links действуют до окончания их срока. Новые письма выдаёт общий сценарий входа.

### Fixed

- Регистрация ключа доступа использует общий challenge с двухминутным сроком. Next-маршруты и реплики читают его из PostgreSQL, использование одноразовое.

## [0.8.5] - 2026-10-23

### Fixed

- Сид обрезает пробелы и `` у секретов OIDC-клиентов: CRLF в `.env.docker` давал хеш с лишним символом и ошибку `invalid client_secret` (LT-074).
- Новое значение `OIDC_PAGES_SECRET` (прежнее попало в лог сессии).

## [0.8.4] - 2026-10-22

### Added

- OIDC-клиент `pages-prod` для своего сервиса страниц (`pages.letar.best`, LT-073); секрет `OIDC_PAGES_SECRET` в `.env.docker.enc`.

## [0.8.3] - 2026-10-16

### Fixed

- Проверка дополнительных способов входа работает через staging-прокси без подмены IP. Геофильтр RU/US и неизвестной страны проверяется отдельно на серверной странице, определение страны — на известных IP. Доверие к заголовкам запросов не изменено.

## [0.8.2] - 2026-10-16

### Fixed

- Текст и иконки способов входа выровнены по левому краю с одинаковыми отступами.
- Исправлено положение знаков ВКонтакте и Яндекса внутри круглых логотипов.

## [0.8.1] - 2026-10-16

### Changed

- «Продолжить с почтой» стоит первой кнопкой, перед ВКонтакте и Яндексом.

## [0.8.0] - 2026-10-16

### Changed

- Единая точка входа и регистрации: ВКонтакте, Яндекс и Почта на компактном первом экране.
- Почта раскрывается после выбора; ссылка и пароль переключаются вкладками с сохранением адреса.
- Новые аккаунты создаются после входа через провайдера или подтверждения ссылки; ошибка пароля больше не запускает регистрацию.
- `/sign-up` продолжает единый вход с исходными параметрами; другие OAuth-провайдеры, геофильтр и ключи доступа сохранены.

### Fixed

- Сбой почтового провайдера больше не выдаётся за успешную отправку ссылки. Добавлены повторная отправка, исправление адреса, срок ссылки и сообщения о сетевом сбое.
- Внутренние ошибки входа не раскрываются пользователю; для неизвестной и неверной пары почта/пароль используется одинаковая ошибка.

### Added

- [UX-исследование и протокол проверки с людьми](../../.claude/docs/auth-hub-unified-entry-ux.md), unit-тесты критических действий и публичный Playwright-прогон без admin-сессии.

## [0.7.25] - 2026-09-24

### Fixed

- Реестр кеша Emotion (`EmotionRegistry` из `@letar/chakra-provider/next`) в корневом провайдере: стили SSR уходят в поток через `useServerInsertedHTML`, а не инлайн-`<style>` перед элементами. Инлайн-стиль позднего потокового сегмента ломал гидратацию (плавающая ошибка React #418).

## [0.7.24] - 2026-09-22

### Changed

- Inter переведён с `next/font/google` на `next/font/local` — сборка больше не ходит в сеть за
  шрифтом при каждом прогоне (хрупкость загрузчика, разбор на domwellbes —
  `apps/domwellbes/src/app/fonts/README.md`). Ось `wght` сужена до 400–700 (реально используемые
  начертания), ось `opsz` оставлена вариативной. Рецепт и лицензия — `src/app/fonts/README.md`.

## [0.7.23] - 2026-09-22

### Fixed

- seed: localhost-redirect OIDC-клиента `animatrona-tracker-prod` указывал на порт 3010, а
  dev-порт приложения с 2026-09-09 — 3009 (`c52b2ce1a`). Локальный вход в трекер падал бы с
  `invalid redirect_uri`. Вступает в силу после re-seed боевого auth-hub (локальные приложения
  ходят в прод-Ключницу).

## [0.7.22] - 2026-09-15

### Added

- Сброс пароля кодом из письма (PLAN_EMAIL_CODE.md, Фаза A.4): `/forgot-password` — шаг 1
  (email → `requestPasswordReset`, всегда нейтральный ответ, не выдаёт наличие аккаунта), шаг 2
  (код + новый пароль → `resetPasswordWithCode`, разбор кодов ошибок Better Auth). Резолв
  привязанного email (Этап 8.5) на обоих шагах — код отправляется и проверяется по основному
  адресу владельца, даже если он вошёл по дополнительному. Ссылка «Забыли пароль?» на `/sign-in`.
- e2e-покрытие Фазы A (`apps/auth-hub-e2e`): регистрация → неверный код → ошибка; подтверждение
  email в БД (симуляция ссылки из письма на другом устройстве) → SSE переключает экран без
  перезагрузки; `/forgot-password` не выдаёт наличие аккаунта.

### Fixed

- Автосабмит кода при заполнении 6-й цифры не срабатывал: `Form.Field.Auto` с
  `meta.ui.fieldType` не прокидывает произвольные props (`onComplete`) в `renderFieldByType` —
  заменено на явный тег `Field.PinInput` в `verify-email-code.tsx` (баг библиотеки
  `@letar/forms`, задокументирован в `.claude/docs/letar-forms-field-auto-fieldtype-drops-extra-props.md`,
  не исправлен в самой библиотеке — вне scope этой задачи).

## [0.7.21] - 2026-09-15

### Added

- Регистрация показывает инлайн-ввод 6-значного кода вместо «Проверьте почту» (PLAN_EMAIL_CODE.md,
  Фаза A.2/A.3): `verify-email-code.tsx` (`useEmailCodeVerification` + `EmailCodePanel` из
  `@letar/pin-auth/client`), автосабмит на шестой цифре, «Отправить код повторно» с отсчётом.
- Кросс-вкладочное определение «подтверждено по ссылке в другой вкладке/на другом устройстве»
  (`verified-elsewhere.tsx`) через SSE-поток `/api/auth/verification-stream`.
- Ссылки `/sign-in` ↔ `/sign-up` сохраняют query-строку — не теряют OIDC-параметры при переходе
  между входом и регистрацией.

### Changed

- `register-form.tsx` переведён с ручного `useActionState` на `AuthHubForm` (`.claude/rules/forms.md`).
- `register.action.ts`: ошибки разбираются по стабильному `body.code`, не по тексту `message`.

## [0.7.20] - 2026-09-09

### Changed

- Ручная проверка `TELEGRAM_WEBHOOK_SECRET` в `telegramWebhook` (better-auth плагин) заменена
  на общую `verifySharedSecret` из `@letar/api-server` (та же fail-closed логика, что уже
  используется в cron-эндпоинтах). Поведение не изменилось.

### Fixed

- `auth-hub-e2e`: локаторы `input[name="email"/"password"]` на `/sign-in` не находили поля после
  перехода форм на `@letar/forms` (не выставляет нативный `name`, только `data-field-name`) —
  падало 2 теста из 10 на staging-гейте. Локаторы переведены на `[data-field-name="..."]`
  (паттерн `domwellbes-e2e`), email на `/sign-in` уточнён через `autocomplete="username webauthn"`
  (два поля с одинаковым `data-field-name` — LoginForm и MagicLinkForm). См. PLAN.md §18.7.1.
- `package.json`: `@letar/auth`, `@letar/email`, `@letar/forms` не были объявлены ни в
  `dependencies`, ни в `nx.implicitDependencies`, хотя реально импортируются — граф Nx не видел
  эти рёбра. Добавлены в `dependencies` (`workspace:*`).

## [0.7.17] - 2026-09-01

### Fixed

- `Table.Root` внутри `Card.Body` в `/admin/clients` и `/admin/users` вызывал горизонтальный
  скролл всей страницы на узких экранах вместо локального скролла таблицы — добавлен
  `overflowX="auto"` на `Card.Body`. Тот же класс бага, что закрыт в domwellbes.

## [0.7.16] - 2026-08-28

### Changed

- `getUserInfo` VK ID-провайдера вынесен в общую фабрику `createVkGetUserInfo` (`@letar/auth`) —
  был дословным дублем с driving-school. Поведение не изменилось.

## [0.7.15] - 2026-08-28

### Fixed

- Привязка VK-аккаунта на `/profile/connected-accounts` не работала целиком — четыре наслоённых
  бага: несуществующий роут `/api/auth/signin/{provider}` → неподдерживаемый PKCE у legacy VK API
  → принудительный переезд VK на VK ID (`socialProviders.vk`, нативный провайдер Better Auth 1.7)
  → молчаливый провал явной линковки (`EMAIL_DOES_NOT_MATCH`), пофикшен через
  `account.accountLinking.allowDifferentEmails: true`. Подробности — `PLAN_COMPLETED.md`.

## [0.7.13] - 2026-08-25

### Fixed

- `nx typecheck:tsgo auth-hub` был красным: better-auth 1.7 зарезервировал ключ `vk` в
  `socialProviders` под собственный OAuth 2.1/PKCE-провайдер, несовместимый со старым кастомным
  VK-провайдером (VK API 5.131). Перенёс VK из `socialProviders` в `genericOAuth` — тот же фикс,
  что уже применён в driving-school.

## [0.7.12] - 2026-08-25

### Fixed

- `redirectUrls` всех 9 OIDC-клиентов в `prisma/seed.ts` указывали несуществующий путь
  `/api/auth/oauth2/callback/<id>` вместо реального `/api/auth/callback/<id>` — `oauthProvider()`
  отклонял бы `redirect_uri` любого hub-client в проде. Найдено живой проверкой OIDC-флоу
  (better-auth 1.7 миграция), исправлено для всех клиентов.
- `createAuthClientWithOAuth` (`libs/auth`) терял `useSession`/`signOut`/`signIn.social` из-за
  spread над Proxy-клиентом better-auth без `ownKeys`-трапа — ломало любой hub-client, вызывающий
  `useSession()`. Исправлено в `libs/auth`.

## [0.7.11] - 2026-08-25

### Changed

- `login-form.tsx` и `magic-link-form.tsx` переведены с нативного `<form>` + ручного
  `FormData`/`useState` на `@letar/forms` (`AuthHubForm`) — соответствие правилу
  `.claude/rules/forms.md`. Поведение форм не изменилось.

## [0.7.10] - 2026-08-25

### Fixed

- Кнопка «Отправить ссылку для входа» (и остальной интерактив `/sign-in`, `/oauth/consent`)
  переставала реагировать на клики у части пользователей — в консоли `Minified React error #418`
  (`args[]=HTML`, hydration mismatch на корне дерева). `build`/`dev` не имели явного таргета в
  `project.json` → бандлер по умолчанию (Turbopack, Next.js 16) сталкивался с известным
  несовпадением SSR/CSR у `ColorModeProvider`/Emotion `Global`. Добавлен `--webpack` override
  по образцу `mandala`/`studio`/`dashboard`/`driving-school`. Разбор —
  [.claude/docs/nextjs16-turbopack-default-emotion-hydration.md](/.claude/docs/nextjs16-turbopack-default-emotion-hydration.md).

## [0.7.9] - 2026-08-25

### Fixed

- Подсказки валидации форм (`z.string().min/max`) показывались на английском —
  `FormI18nProvider` из `@letar/forms` не был подключён. Добавлен `FormI18nProvider locale="ru"`
  в `src/app/layout.tsx` (auth-hub не под next-intl, `<html lang="ru">` захардкожен). Разбор
  класса бага —
  [.claude/docs/letar-forms-missing-i18nprovider-english-hints.md](/.claude/docs/letar-forms-missing-i18nprovider-english-hints.md).

## [0.7.6] - 2026-08-20

### Fixed

- **Провал первого передеплоя после 0.7.5:** `MODULE_NOT_FOUND` на `@swc/helpers` в standalone
  output, контейнер в crash-loop (прод не пострадал — zero-downtime rollout откатился сам).
  Известный класс бага трейсинга Next.js (`.claude/docs/nextjs-standalone-tracing.md`), уже
  чинили в aboi/time тем же паттерном. Добавлен сужённый глоб
  `../../node_modules/.bun/@swc+helpers*/node_modules/@swc/helpers/**/*` в
  `outputFileTracingIncludes` (`next.config.ts`).

## [0.7.5] - 2026-08-20

### Fixed

- **«Ошибка входа: Неизвестная ошибка» при повторном входе под другим аккаунтом (account
  chooser, `prompt=login`):** плагин `oidc-provider` в `better-auth` вешает глобальный
  `after`-хук, который при `prompt=login` пытается сам довершить OIDC-flow внутренним вызовом
  `authorize(ctx)`. Тот требует `ctx.request` (сырой `Request`), которого нет при вызове
  `auth.api.signInEmail()` как обычной функции из Server Action — хук падает с OAuth2-формой
  ошибки (`{error, error_description}`, не `{code, message}`) уже ПОСЛЕ успешного создания
  сессии. `login.action.ts` не распознавал эту форму и показывал «Неизвестная ошибка», хотя
  пользователь уже вошёл. Подтверждено логами прод-инцидента: `createdAt` новой сессии в Redis
  совпадает по времени с ошибкой. Теперь этот конкретный сигнатурный случай (`error ===
  'invalid_request'` && `error_description === 'request not found'`) считается успехом —
  редирект на `redirectTo` (для OIDC-входа это абсолютный URL на `/api/auth/oauth2/authorize`)
  завершает flow штатным HTTP-переходом.

## [0.7.3] - 2026-07-30

### Fixed

- **Хрупкий парсинг ошибок Better Auth:** `login.action.ts` матчил текст сообщения об ошибке
  (`message.includes('invalid')` и т.п.) для маршрутизации «вход vs авторегистрация» — смена
  текстов ошибок в апстриме молча увела бы пользователей в signup. Переведено на стабильные
  `body.code` (`INVALID_EMAIL_OR_PASSWORD`, `EMAIL_NOT_VERIFIED`, `USER_ALREADY_EXISTS[_USE_ANOTHER_EMAIL]`,
  `PASSWORD_TOO_SHORT`/`PASSWORD_TOO_LONG`) из `@better-auth/core/error/codes`.

### Added

- **Vitest-инфраструктура:** `vitest.config.ts` + `tsconfig.spec.json`, первый unit-тест
  `resolve-login-email.spec.ts` (4 кейса резолва linked-email).
- **E2e: вход по linked-email** — `apps/auth-hub-e2e/src/04-linked-email-login.spec.ts` +
  `helpers/db.helpers.ts` (прямой доступ к dev-БД через CJS-wrapper generated-клиента).

### Docs

- `.claude/docs/ui-components.md` — задокументировано, что консольное предупреждение
  «Encountered a script tag» от `ColorModeProvider`/`next-themes` безвредно и сайт-wide, не баг
  конкретной страницы (ошибочно связывалось с Telegram-виджетом).

## [0.7.2] - 2026-07-30

### Fixed

- **Telegram API через tg-proxy (обход блокировки s1/s2):** `sendBotMessage()` в
  `src/lib/telegram/plugin.ts` хардкодил `https://api.telegram.org`, заблокированный провайдером ДЦ
  на s1/s2 — уведомления о привязке/отвязке Telegram-аккаунта зависали. Переведён на
  `TELEGRAM_API_ROOT` с дефолтом `https://tg-proxy.letar.best`.

## [0.6.5] - 2026-07-16

### Fixed

- **GET-утечка пароля в URL до hydration:** `method="post"` на `sign-in`/`sign-up`/
  `change-password` формах. Найдено на `/sign-in` (v0.6.4), аудит расширил скоуп на весь
  монорепо (aboi/dsperevod/svoichuzhie) и на саму библиотеку `@letar/forms` (оба корневых
  `<form>`-компонента) — риску были подвержены все приложения на этой библиотеке.

## [0.6.4] - 2026-07-16

### Added

- **Этап 8.5 корневого PLAN.md — вход по любому linked-email:** `resolveLoginEmail()`
  (`src/lib/resolve-login-email.ts`) резолвит подтверждённый дополнительный адрес
  (`UserEmail.verified`) в основной `User.email` ДО вызова Better Auth — core-резолв sign-in
  не тронут (от него зависят ~10 downstream-приложений через OIDC). Подключён в `loginUser`
  (email+password) и `sendMagicLinkAction`. Совпадение с чьим-то основным адресом всегда
  приоритетнее linked-записи (защита от «затенения» чужого аккаунта устаревшей привязкой).
  Неподтверждённые привязки не резолвятся (иначе перехват входа по чужому непроверенному адресу).

### Fixed

- **Дубль-аккаунт при входе по linked-email:** до этого изменения ввод linked-адреса + пароля
  уводил `loginUser` в auto-sign-up (уникальность `UserEmail.email` не пересекается с
  `User.email`) и молча создавал второй аккаунт; magic link с `disableSignUp: false` — та же
  дыра. Теперь при `resolved=true` и неверном пароле возвращается «Неверный пароль» без
  регистрации, magic link резолвится до Better Auth (письмо уходит на основной адрес владельца).
- **Гонка «email стал основным за время жизни токена»:** `verifyAddedEmail` перепроверяет
  занятость адреса таблицей `User` на момент подтверждения (токен живёт 24ч) — иначе
  подтверждённая привязка конфликтовала бы с обычной регистрацией того же адреса.

## [0.6.2] - 2026-07-16

### Added

- **Этап 8.5 корневого PLAN.md — self-service несколько email на аккаунт:** `/profile/emails/`
  (модель `UserEmail`) — добавление дополнительного адреса с подтверждением по ссылке (свой
  токен, 24ч TTL, не пересекается с core Better Auth `Verification`), удаление, назначение
  подтверждённого адреса основным. **Не покрыто:** вход по любому linked-email (требует
  перехвата резолва sign-in — отдельная задача) и merge двух уже существующих разных
  аккаунтов (остаётся ручным скриптом владельца, необратимо).

### Fixed (по пути, при живой проверке фичи)

- `revalidatePath` вызывался во время рендера `/profile/emails/verify` (не через
  форму/transition) — Next.js это запрещает, страница подтверждения падала с 500 после
  успешного (уже применённого) обновления БД.
- Смена основного email напрямую в БД не инвалидировала `cookieCache` Better Auth (до 5 минут
  в hub-provider профиле) — активная сессия и OIDC `id_token` для ~10 downstream-приложений
  Ключницы временно отдавали бы устаревший email. Исправлено принудительным `signOut` сразу
  после смены — пользователь перелогинивается с новым основным адресом.

## [0.4.0] - 2026-05-30

### Added

- **Повторная отправка письма верификации (resend) на `/sign-in`** (Этап 2 PLAN.md — «тупик без resend»). Если при входе/авторегистрации email не верифицирован (`verifyEmailSent`), форма теперь показывает кнопку `<ResendVerificationButton>` из `@letar/auth/client` со встроенным cooldown (60с). Cooldown стартует только при успешной отправке; при ошибке SMTP кнопка остаётся активной и показывается нейтральное сообщение. Раньше пользователь видел только текст и застревал, если письмо не дошло.
- **Захват `SendEmailResult` в `emailVerification.sendVerificationEmail`** (`lib/auth.ts`): при `success === false` вызывается `reportEmailFailure({ type: 'verification', … })` из `@letar/email` — провалы SMTP больше не игнорируются молча (первопричина PLAN.md), видны в `docker logs`.
- **Rate-limit на resend** — `customRules['/send-verification-email'] = { window: 60, max: 5 }` (защита от email-флуда, §13.3). Точечный per-email лимит — TODO (нужен кастомный ключ).

### Changed

- `login.action.ts`: ветка `EMAIL_NOT_VERIFIED` при входе существующего неверифицированного пользователя теперь возвращает `verifyEmailSent: true` — форма показывает кнопку resend (не только текст).

## [0.3.1] - 2026-05-04

### Fixed

- **Magic Link с OIDC параметрами больше не падает с `INVALID_CALLBACK_URL`**. После клика по ссылке `/api/auth/magic-link/verify?...&callbackURL=/api/auth/oauth2/authorize?...&redirect_uri=https%3A%2F%2F...` Better Auth (1.6.3) делал `decodeURIComponent(callbackURL)` и валидировал относительный путь через regex `/^\/(?!\/|\\|%2f|%5c)[\w\-.\+/@]*(?:\?[\w\-.\+/=&%@]*)?$/` — этот regex для query string не разрешает двоеточие `:`, а после декодирования `redirect_uri` содержит сырое `:` (`https://...`). `usePostSignInCallback` теперь возвращает АБСОЛЮТНЫЙ URL (`window.location.origin + /api/auth/oauth2/authorize?...`) — он валидируется не regex'ом, а через `trustedOrigins` (`baseURL` уже там по умолчанию). Это касается не только magic link, но и OAuth (Google/Yandex/etc) и email/password входа в OIDC контексте.

## [0.3.0] - 2026-05-04

### Changed

- **OIDC SSO теперь показывает экран выбора аккаунта** (как у Google) для всех trusted clients (archetest, time, grandslamcup, kami, animatrona-tracker, dashboard). Раньше при наличии активной сессии Better Auth `oidcProvider` со `skipConsent: true` мгновенно редиректил обратно в client app с токеном — пользователь не мог сменить аккаунт без ручного выхода. Теперь у всех trusted clients `skipConsent: false`, и при существующей сессии открывается `/oauth/consent` с тремя действиями: «Продолжить как X» (POST `/api/auth/oauth2/consent` accept=true → токен → возврат), «Войти под другим аккаунтом» (`signOut` + redirect на `/sign-in?<OIDC params>` — после нового логина `usePostSignInCallback` продолжает OIDC flow), «Отмена» (accept=false → возврат с `error=access_denied`). Никаких изменений в client apps не требуется — стандартный OIDC consent flow.

### Refactored

- `apps/auth-hub/src/app/oauth/consent/page.tsx` — server component получает session + название клиентского приложения из локального словаря `CLIENT_NAMES` (имена дублируются из `trustedClients` в `lib/auth.ts` без секретов).
- Создан `apps/auth-hub/src/app/oauth/consent/_components/account-chooser.tsx` (client component с UI) — заменил старый `consent-form.tsx` (показ запрашиваемых scopes больше не нужен, т.к. все клиенты — внутренние и доверенные).

## [0.2.2] - 2026-04-10

### Fixed

- Регистрация нового пользователя через `LoginForm` (email + пароль) больше не зависает на крутилке. В проде стоит `requireEmailVerification: true`, поэтому `signUpEmail` создаёт юзера и отправляет письмо подтверждения, но **не создаёт сессию**. Старый код в `login.action.ts` всё равно возвращал `success: true` с `redirectTo` на `/api/auth/oauth2/authorize?...`, фронт делал `router.push`, OIDC endpoint видел отсутствие сессии и через 302 кидал обратно на `/sign-in?<query>` — но это soft navigation, `LoginForm` не ремонтился, React-стейт `loading=true` оставался → крутилка вечно. Теперь action проверяет наличие `token` в ответе `signUpEmail` и при его отсутствии возвращает `{ success: false, verifyEmailSent: true, error }` с понятным сообщением «Аккаунт создан. Мы отправили ссылку для подтверждения на вашу почту». `LoginForm` показывает это сообщение в info-цвете (не как ошибку) и сбрасывает `loading`.

## [0.2.1] - 2026-04-10

### Fixed

- После OAuth (Google/Яндекс/VK/GitHub) и email/password входа пользователь теперь корректно возвращается в клиентское приложение вместо того чтобы застрять на главной ключницы. Починка OIDC authorization_code flow: компоненты на `/sign-in` (`AuthOAuthButtons`, `LoginForm`, `MagicLinkForm`) через новый хук `usePostSignInCallback` определяют, что страница открыта как часть OIDC flow (`client_id` + `redirect_uri` + `response_type` в query), и подставляют `callbackURL = /api/auth/oauth2/authorize?<query>` — после успешного логина Better Auth редиректит на этот внутренний URL, OIDC authorize endpoint находит свежую сессию и продолжает выдачу кода для клиентского приложения.

## [0.2.0] - 2026-04-09

### Added

- Страница настроек профиля `/profile/settings` — редактирование имени
  - Server action с Zod v4 валидацией
  - Ссылка на настройки со страницы профиля
- Управление ролями пользователей в админ-панели
  - Кнопка переключения ADMIN/USER для каждого пользователя
  - Защита: нельзя менять свои роли, роль USER всегда сохраняется
  - Колонка верификации email в таблице пользователей

## [0.1.1] - 2026-04-09

### Fixed

- Настроены правильные параметры для страницы связанных аккаунтов:
  - `linkCallbackUrl` → `/profile/connected-accounts` (было дефолтное `/settings/connected-accounts`)
  - `providers` → `['google', 'github', 'yandex', 'vk']` (было дефолтное без github)

## [0.1.0] - 2026-04-04

### Added

- Базовая структура приложения
- Роуты авторизации (login, signup, OAuth)
- Панель администратора
- Профиль пользователя
