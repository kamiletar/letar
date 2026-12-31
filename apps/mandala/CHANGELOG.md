# Changelog

Формат основан на [Keep a Changelog](https://keepachangelog.com/ru/1.0.0/).

## 0.40.45 — 2026-12-31

- Превью Telegram сохраняет язык ссылки независимо от настроек робота. Выбор языка для посетителей не изменился. Twitter Card наследует текст и изображение страницы из Open Graph.

## 0.40.43 — 2026-12-27

- Обновлены зависимости `better-auth` до `1.7.32` (LT-522).

## [0.40.42] - 2026-12-27

### Fixed

- Canonical и hreflang главной, каталога и контентных страниц согласованы с адресами русской и английской локалей в Sitemap (MN-009).

## [0.40.41] - 2026-12-11

### Added

- Вход в подтверждённый аккаунт по ссылке или коду из одного письма через `@letar/email-auth`.
- Открытые вкладки обновляют сессию после входа или выхода. Если подтвердить вход по ссылке на другом устройстве, исходная вкладка покажет статус подтверждения.

## [0.40.40] - 2026-10-20

### Changed

- `MandalaForm`: поле `RichText` подключено через `extraFields` из подпути `@letar/forms/rich-text` — подготовка к `@letar/forms` 3.0, где его не будет в ядре. `content-page-form` работает без изменений.

## [0.40.39] - 2026-10-08

### Changed

- Адаптер `t` для `FormI18nProvider` (`form-i18n-wrapper.tsx`, логика в `form-translate.ts`) проверяет `nextIntlT.has(key)` и на отсутствующий ключ возвращает сам ключ без вызова `t()`: next-intl больше не пишет `MISSING_MESSAGE` на ключи `formDirtyGuard.*`, `formToolbar.*`, `formSelection.*` и другие, которых нет в `messages`; тексты берутся из встроенного словаря `@letar/forms`. Ключи `formErrors`/`formPersistence` из 0.40.37–0.40.38 остаются как переопределения.

### Added

- Тест `form-translate.spec.ts` (4 кейса): перевод, интерполяция, отсутствующий ключ без `onError`, ошибка форматирования.

## [0.40.38] - 2026-10-08

### Fixed

- `messages/en.json`: те же ключи `formErrors.title` и `formPersistence.*` на английском — на английской локали `@letar/forms` тоже сыпал `MISSING_MESSAGE`.

## [0.40.37] - 2026-10-08

### Fixed

- `messages/ru.json`: добавлены ключи `formErrors.title` и `formPersistence.*` (кнопка «Очистить черновик», диалог восстановления черновика) — `@letar/forms` запрашивал их у next-intl, и сборка сыпала `MISSING_MESSAGE`.

## [0.40.36] - 2026-10-07

### Changed

- Режим дыхания (вдох/выдох) в просмотрщике мандал включён всегда и не отключается: `breathingEnabled` в схеме настроек стал константой `true` (сохранённое в localStorage `false` превращается в `true`), убраны переключатели «Дыхание» в обеих панелях, клавиша `B`, шаг онбординга про переключатель и параметр `breathe` в ссылке «Поделиться». Пресет «Спокойствие» больше не выключает дыхание.

## [0.40.35] - 2026-09-24

### Added

- На iOS включён `:active` (нажатие кнопок и ссылок): хук `useIosActiveFix` из `@letar/chakra-provider` вызывается в корневом провайдере (голый `ChakraProvider`). Раньше без пассивного `touchstart`-листенера Safari не применял `_active`.

## [0.40.34] - 2026-09-24

### Fixed

- Реестр кеша Emotion (`EmotionRegistry` из `@letar/chakra-provider/next`) в корневом провайдере: стили SSR уходят в поток через `useServerInsertedHTML`, а не инлайн-`<style>` перед элементами. Инлайн-стиль позднего потокового сегмента ломал гидратацию (плавающая ошибка React #418).

## [0.40.33] - 2026-09-22

### Fixed

- `07-full-mandala-crud.admin.spec.ts` — гонка `setInputFiles` на `Dropzone` сразу после первого
  интерактивного пейнта формы (`useFormPersistence` донагружает JS ~1-2с) молча теряла выбранный
  файл без единой ошибки: `/api/upload` не вызывался, превью и кнопка «Удалить» не появлялись.
  Подтверждено на полностью свежем dev-сервере: 3/3 падения без `waitForLoadState('networkidle')`
  перед взаимодействием с dropzone, 3/3 успеха с ним. Не специфично для mandala — тот же паттерн
  (`@letar/forms` форма + `Dropzone`, `@letar/image-upload`) независимо воспроизведён в другом
  приложении. Разбор — `.claude/docs/e2e-testing.md` § «`networkidle` в dev-режиме Next.js».

## [0.40.32] - 2026-09-22

### Fixed

- `typecheck:tsgo` падал на `TS2321: Excessive stack depth` в `admin/orders/page.tsx` и
  `admin/products/page.tsx` (кортеж разных ZenStack-типов в `Promise.all`) и останавливал деплой на
  гейте (пилот 3 §157). Запрос списка и `count` теперь идут раздельными `await`
  (`.claude/docs/tsgo-excessive-stack-depth-zenstack.md`, подпаттерн 2).

### Changed

- `generateStaticParams` в `mandalas/[slug]` и `shop/[slug]` печатает ошибку в `catch`
  (`console.error`). Раньше пустой список при недоступной БД был неотличим от «нет опубликованных
  записей»: сборка на s1 читает БД по SSH-туннелю, и в пилоте 3 §157 все три вернули `[]` без
  единой строки в логе.

## [0.40.31] - 2026-09-14

### Changed

- **Атомарная резервация попытки PIN перенесена в `reserveAttempt`** — `@letar/pin-auth` v0.3.0
  сделал `PinValidatorAdapter.reserveAttempt(identifier)` официальным контрактом (см.
  `driving-school`, мигрировано в той же сессии). У mandala уже была собственная race-safe
  реализация (атомарный `prisma.verification.update({ data: { pinAttempts: { increment: 1 } } })`
  прямо внутри `findToken`, добавленный в 0.40.30), просто не через новый хук. Перенесена без
  изменения самой Postgres-логики: `findToken` больше не трогает `pinAttempts` (возвращает `0`,
  валидатор его не читает при наличии `reserveAttempt`), `reserveAttempt` делает свой `findFirst`
  по `identifier` + атомарный `update`. Try/catch на удалённую конкурентно запись (resend/логин
  успели удалить токен) сохранён, но fail-closed веткой стал `Number.POSITIVE_INFINITY`
  (→ `TOO_MANY_ATTEMPTS`) вместо `null` (→ `NOT_FOUND`) — единственный вариант, совместимый с
  сигнатурой `reserveAttempt(): Promise<number>`.

## [0.40.30] - 2026-09-14

### Security

- **PIN-вход не создавал рабочую сессию на staging/prod (https)** — `verify-login.action.ts`
  ставил cookie `better-auth.session_token` с СЫРЫМ токеном сессии. Better Auth 1.7.4 читает
  сессию через `getSignedCookie` и требует подписанный формат `<token>.<HMAC-SHA256>`, а за
  https имя cookie — `__Secure-better-auth.session_token`, не голое имя. Исправлено по образцу
  driving-school: сессия создаётся через `auth.$context.internalAdapter.createSession`, имя/
  атрибуты/секрет cookie берутся из того же контекста, подпись — `createHmac('sha256', secret)`.
- **Race condition в лимите попыток PIN (`maxAttempts: 5`)** — `pin-auth-adapters.ts` читал
  `pinAttempts`, сравнивал PIN и только потом увеличивал счётчик (check-then-act). Параллельная
  пачка запросов читала один и тот же счётчик и каждый успевал сравнить свой PIN до инкремента —
  реальный лимит перебора был не 5, а фактически не ограничен. Исправлено: `findToken` теперь
  атомарно резервирует попытку через `UPDATE ... SET pinAttempts = pinAttempts + 1` (атомарно на
  уровне строки Postgres) ДО сравнения PIN и возвращает значение ДО инкремента;
  `incrementAttempts` стал no-op. Добавлен лимит по IP (`@letar/api-server` `createRateLimiter`,
  30 проверок / 15 мин) поверх лимита на email — не даёт перебирать PIN разных адресов с одного
  IP. Ошибочный `'use server'` на файле адаптеров (не модуль server actions) убран.
- **`verifyAndLoginUser` принимал любой токен верификации с `identifier === email`** — включая
  ещё не прошедший PIN-проверку (изначальная регистрационная ссылка). Server action публично
  вызываем напрямую, в обход UI — теперь принимается только токен, реально прошедший
  `updateTokenForAutoLogin` (проверка `token.pin !== null`, поле обнуляется именно этим методом).

### Added

- `apps/mandala/package.json`: `@letar/api-server`, `@letar/demo-protection` в `dependencies` —
  общий rate-limiter и `getClientIp()` (Traefik-корректный разбор `x-forwarded-for`).
- Тесты (TDD, `_actions/__tests__/`, `_adapters/__tests__/fake-prisma.ts`): параллельный перебор
  20 неверных PIN даёт не больше 5 реальных сравнений; cookie сессии — с именем/подписью/секретом
  из контекста Better Auth; отклонение пред-PIN и чужого/истёкшего токена авто-логина.

### Deferred

- `api/auth/verification-stream/[email]/route.ts` (polling для второй вкладки) ключуется по
  email в URL, не по непубличному `streamToken` — низкий приоритет (ответ — только
  `{verified: boolean}`, токен не раскрывается), но потенциально позволяет перебором email
  узнавать факт верификации почты. Не сделано в этой сессии — см. `@letar/pin-auth`
  `TokenManagerAdapter.streamToken`/образец в driving-school (`_adapters/stream-tokens.ts`).

## [0.40.29] - 2026-09-09

### Fixed

- `package.json`: `@letar/admin-ui`, `@letar/auth`, `@letar/email`, `@letar/pin-auth`,
  `@letar/query-provider` не были объявлены ни в `dependencies`, ни в
  `nx.implicitDependencies`, хотя реально импортируются — граф Nx не видел эти рёбра. Добавлены
  в `dependencies` (`workspace:*`).

## [0.40.28] - 2026-09-03

### Fixed

- `service-worker-registration.tsx` снимал регистрацию только по `registrationRef` с текущей
  загрузки страницы — воркер прошлой сессии браузера в ref не попадал, и выключение
  оффлайн-режима не делало ничего до перезагрузки. Компонент заменён на общий
  `ServiceWorkerRegistration` из `@letar/ui` (снятие по `getRegistrations()`, `unregister()` без
  `await`, очистка `caches`), эталон — фикс на `studio` 2026-09-03.

## [0.40.27] - 2026-09-02

### Fixed

- `robots.ts` разрешал индексацию на staging (`mandala-stage.s3.letar.best`) — гейт строился из
  хардкод-константы без проверки боевого домена. Переведено на `@letar/seo`
  (`isProductionDomain()`), `NEXT_PUBLIC_BASE_URL` добавлена в `docker-compose.staging.yml` и
  `.env.staging.enc`/`.env.docker.enc` (в `docker-compose.production.yml` переменная уже была
  проброшена) — тот же паттерн, что и в `pravda`/`aira-web` (§33 `PLAN-INFRA-2.md`).

## [0.40.26] - 2026-09-02

### Added

- `public/llms.txt` — карта публичных разделов для LLM-агентов (llmstxt.org), см.
  [.claude/docs/llms-txt-pattern.md](../../.claude/docs/llms-txt-pattern.md).

## [Unreleased]

## [0.40.25] - 2026-09-01

### Fixed

- Гонка гидратации при клике по SSR-разметке `<a href>`/`<Link>` в e2e-тестах: клик мог попасть
  в окно до навешивания React-обработчика, событие проглатывалось без единой ошибки и без
  fallback-навигации браузера. Настоящая причина оставшихся `unexpected` после Раунда 7 (не
  `OfflineConsentBanner`, как считалось изначально). Заменено на `page.goto(href)` вместо клика
  во всех 4 гостевых spec-файлах (`01-public-pages`, `03-cart`, `04-checkout`,
  `05-full-checkout`). Полный e2e-прогон на staging — **123 passed, 0 failed**. Разбор —
  [PLAN_COMPLETED.md § Раунд 8](./PLAN_COMPLETED.md#стейджинг-e2e--раунд-8-настоящая-причина-05-full-checkout--не-баннер-а-гонка-гидратации-2026-09-01).
- `seedOfflineConsent`/`seedCookieConsent` через `page.evaluate()` после навигации не гасили
  баннеры надёжно (same-document `storage`-событие не срабатывает). Добавлены
  `seedOfflineConsentBeforeNavigation`/`seedCookieConsentBeforeNavigation` через
  `page.addInitScript()` и общая фикстура `apps/mandala-e2e/src/fixtures/guest.fixture.ts`,
  подключённая во всех 4 гостевых spec-файлах.

## [0.40.24] - 2026-09-01

### Fixed

- `prisma/seed.ts` создавал credential-`Account` админа с ключом `accountId: admin.email` вместо
  `admin.id` — Better Auth 1.7+ требует строгое совпадение `accountId === user.id`, из-за чего
  вход админа на свежепосеянной staging-БД падал с «Неверный email или пароль». Это была главная
  причина нестабильности e2e-прогона на staging (3 из 5 `unexpected`, все — admin-orders
  навигация), ошибочно принятой в предыдущей сессии за проблему навигации/окружения. Разбор —
  [PLAN_COMPLETED.md § Раунд 7](./PLAN_COMPLETED.md#стейджинг-e2e--раунд-7-root-cause-найден-и-починен-2026-09-01).
- `apps/mandala-e2e/src/tests/05-full-checkout.guest.spec.ts` — гонка клика по карточке товара с
  `OfflineConsentBanner` (`position: fixed`, появляется через 2с после гидратации и перехватывает
  pointer-events над статичным контентом внизу страницы). Фикс — новый
  `apps/mandala-e2e/src/fixtures/offline-consent.ts` (`seedOfflineConsent`), зеркало уже
  существующего `seedCookieConsent`.

## [0.40.23] - 2026-09-01

### Fixed

- `Card.Body` вокруг `Table.Root` на странице заказа
  (`src/app/(admin)/admin/orders/[id]/page.tsx`, таблица товаров заказа) без `overflowX="auto"` —
  на узких экранах широкая таблица вызывала горизонтальный скролл всей страницы вместо локального
  скролла внутри карточки. Найдено точечным аудитом по образцу фикса в domwellbes (61 место,
  `schedule-gantt.tsx`). Остальные два `Table.Root` в mandala (таблица заказов, таблица страниц
  контента) не обёрнуты в `Card.Body` — паттерн бага к ним не применим.

## [0.40.22] - 2026-08-31

### Changed

- `src/lib/prisma.ts` (ленивый нативный `PrismaClient` для better-auth `prismaAdapter()`)
  переведён на общую фабрику `createLazyPrismaAuthClient` из `@letar/auth/server` — тот же код
  дословно дублировался в 5 приложениях (dashboard, mandala, svoichuzhie, dsperevod, domwellbes).
  Поведение не изменилось.

## [0.40.21] - 2026-08-28

### Fixed

- Вход и регистрация по email+паролю падали с 500 без тела и без единой записи в GlitchTip/логах
  контейнера — две независимые причины, обе на каждом запросе к `/api/auth/*`:
  - `lib/auth.ts` передавал в `prismaAdapter()` ZenStack ORM-клиент (`prisma` из `db.ts`,
    Kysely под капотом), а better-auth требует нативный `PrismaClient`. Заведён отдельный
    `lib/prisma.ts` с ленивым (через `Proxy`) `PrismaClient` на `@prisma/adapter-pg` —
    паттерн один в один с `apps/dashboard/src/lib/prisma.ts`. ZenStack-клиент (`prisma`/
    `getEnhancedPrisma`) остаётся для всего остального прикладного кода без изменений.
  - `genericOAuth` для Yandex использовал `discoveryUrl`; discovery-документ Yandex не
    отдаёт `issuer`, и better-auth (текущая версия) кидает `Unhandled Rejection` при
    инициализации плагина — падает **весь** `/api/auth/*`-хендлер, а не только Yandex-вход.
    Как раз поэтому ошибка не коррелировала по времени с конкретным упавшим запросом при
    попытке провизининга канареечного аккаунта. Заменено на явные `authorizationUrl`/
    `tokenUrl`/`getUserInfo` без `discoveryUrl` — тот же паттерн, что уже в
    `auth-hub`/`driving-school`. Подтверждено в GlitchTip (issue `MANDALA-H`,
    `errors.s3.letar.best/mandala/issues/773`, впервые поймано 2026-08-28T12:48).
  - Проверено локально (временный dev-контейнер Postgres + `nx db:push`): `POST
    /api/auth/sign-up/email` и `POST /api/auth/sign-in/email` теперь возвращают 200 вместо 500.

## [0.40.20] - 2026-08-28

### Changed

- `formatFileSize` в `custom-audio-manager.tsx` переведена на общую `@letar/format-utils` —
  локальная копия была дублем (детали — корневой `PLAN.md` §65)

## [0.40.19] - 2026-08-25

### Fixed

- Ещё три LCP-изображения с тем же багом (прошлый прогон закрыл только `product-slider-swiper.tsx`
  по заранее подготовленному списку) — карусель мандалы (`mandala-carousel.tsx`), нешвайперный
  слайдер товара (`product-slider.tsx`) и обложка в админке (`admin/mandalas/[id]/page.tsx`).
  `priority` → `preload`+`fetchPriority="high"`.

## [0.40.18] - 2026-08-25

### Fixed

- Слайдер фото товара (`next/image` с `priority`) переведён на `preload`+`fetchPriority="high"` —
  в Next.js 16 `priority` больше не выставляет `fetchpriority="high"` сам по себе. Разбор —
  `apps/domwellbes/PLAN_PUBLIC_MOBILE.md` §12.24.

## [0.40.17] - 2026-08-25

### Changed

- `TouchLink` из `@letar/ui` теперь принимает опциональный проп `linkComponent` (по умолчанию
  `next/link`) — можно передать locale-aware `Link` из `@/i18n/navigation`. Точечные фиксы из
  v0.40.16 (`minH="2.75rem" alignItems="center"` руками на `Link asChild` в `welcome-portal.tsx`,
  `navigation.tsx`, `cart-items.tsx`, `login-form.tsx`) заменены на
  `<TouchLink href={...} linkComponent={Link}>` — убрано дублирование логики между приложениями.

## [0.40.16] - 2026-08-25

### Fixed

- Touch target для коротких текстовых ссылок (WCAG 2.5.5) — добавлен `minH="2.75rem"
  alignItems="center"` на `Link asChild` в `welcome-portal.tsx` (3 ссылки), `navigation.tsx`
  (логотип), `cart-items.tsx` (название товара в корзине) и `login-form.tsx` (ссылка «Забыли
  пароль?»). Компонент `TouchLink` из `@letar/ui` не подошёл напрямую — он жёстко использует
  `next/link`, а mandala везде роутит через locale-aware `Link` из `@/i18n/navigation`
  (`next-intl`), замена сломала бы префиксацию локали в URL. Инлайновые ссылки внутри
  предложений (`about-elfafeya` — jungLink, `register-form.tsx` — signIn) не тронуты — на них
  распространяется явное исключение WCAG 2.5.5 для ссылок внутри блока текста.

## [0.40.13] - 2026-08-21

### Fixed

- `config.matcher` в `proxy.ts` заменён с вызова `buildIntlMatcher()` на литерал массива — Next.js
  статически парсит `config.matcher` через AST на build-time без исполнения модуля, вызов функции
  ломал `next build`.

## [0.40.11] - 2026-08-19

### Fixed: `/contacts` не генерировался статически

Убран лишний `export const dynamic = 'force-dynamic'` (страница не читает ни БД, ни сессию),
добавлен `setRequestLocale(locale)` — маршрут перешёл `ƒ Dynamic` → `● SSG` в `next build`.

## [0.40.10] - 2026-08-19

### Fixed: dev-сервер мог отдавать 500 из-за `@tanstack/devtools-ui@0.7.0`

Webpack-алиас `@tanstack/devtools-ui: false` расширен с `if (!dev)` на `if (isServer || !dev)` —
серверная половина графа сборки резолвит `solid-js/web` без экспорта `use`, который эта версия
devtools-ui импортирует через `@letar/query-provider`. Разбор — PLAN.md §51.

## [0.40.9] - 2026-08-14

### Changed

- **`auth-button.tsx` переведён на общий `UserMenu` (`@letar/ui`)** — библиотека получила
  опциональный проп `labels` (частичное переопределение текста, русский дефолт сохранён),
  локальная реализация меню аккаунта убрана. Тексты берутся из `next-intl`
  (`auth.signIn`/`auth.signOut`/`auth.account`, `nav.admin`), добавлен ключ `auth.account`
  в `messages/ru.json` и `messages/en.json`. `showAuthHub={false}` — mandala использует
  standalone Better Auth, не Ключницу.

## [0.40.8] - 2026-08-14

### Docs

- **Пометка в `auth-button.tsx`, почему приложение не переведено на общий `UserMenu`
  (`@letar/ui`)** — компонент хардкодит русский текст, а mandala двуязычно (ru/en, next-intl).
  Разбор — `.claude/docs/ui-components.md` § UserMenu.

## [0.40.7] - 2026-08-12

### Changed

- **`ShareButton` — копирование ссылки переведено на `useCopyToClipboard` из `@letar/ui`**
  (пункт меню «Скопировать ссылку»), получил общий с остальными приложениями fallback на
  `execCommand('copy')`.

## [0.40.5] - 2026-08-04

### Security

- **SSRF в `/api/og-image` (ветка внешних URL, без авторизации).** Роут без проверок делал
  `fetch()` на любой переданный `?url=` — `http://127.0.0.1:6379/` (внутренние сервисы),
  `http://169.254.169.254/...` (метаданные облака), сканирование внутренней сети сервера.
  Ветка внешних URL удалена целиком: оба вызывающих места приложения передают только локальный
  `getImageUrl()`, внешние изображения никогда не генерировались. Нелокальный `url` → `400`.

## [0.40.3] - 2026-08-04

### Security

- **Path traversal в `/api/og-image` (без авторизации).** Роут брал query-параметр `url`, проверял
  только префикс `/api/files/` / `/api/images/` и склеивал остаток с корнем `uploads/` через `join`
  без нормализации. `?url=/api/files/../../../../<путь>` проверку префикса проходил, `join` спокойно
  выходил за пределы `uploads/`, и sharp отдавал любой файл-изображение с диска сервера — включая
  загрузки соседних приложений монорепо. Путь теперь резолвится через `resolveUploadPath` из
  `@letar/image-upload/server` (та же защита, что в `api/files/[...path]`): выход за корень → 403,
  мусор во вводе (нулевой байт) → 400.
- **Тот же приём в `DELETE /api/upload?url=…`** — там это было уже не чтение, а удаление
  произвольного файла (под ADMIN-сессией). Закрыто тем же `resolveUploadPath`; заодно
  `url.replace('/api/files/', '')` заменён на якорный `^`-вариант.
- **Убран повторный `decodeURIComponent`** в `/api/og-image`: `searchParams.get` уже возвращает
  раскодированное значение, а лишний проход превращал `%252e%252e%252f` в `../` и ронял 500 на
  одиночном `%`.

### Fixed

- `/api/og-image` на каталог внутри `uploads/` отдаёт 404 вместо 500 (раньше sharp падал на
  директории).

### Tests

- 12 тестов на traversal рядом с роутом (`src/app/api/og-image/__tests__/route.spec.ts`):
  `../`, процентная кодировка `%2e%2e%2f`, двойное кодирование, обратный слэш, абсолютный путь,
  нулевой байт, пустой остаток. С **положительным контролем** — реальный файл за пределами
  `uploads/`, чтобы 403 нельзя было спутать с «файла всё равно нет».

## [0.40.1] - 2026-07-30

### Fixed

- **Telegram API через tg-proxy (обход блокировки s1/s2):** `TelegramClient` в
  `src/lib/telegram/telegram-client.ts` хардкодил `https://api.telegram.org`, заблокированный
  провайдером ДЦ на s1/s2. Переведён на `TELEGRAM_API_ROOT` с дефолтом `https://tg-proxy.letar.best`.

## [0.39.10] - 2026-07-22

### Fixed

- **`/admin/products` сломан целиком** (найдено BlackCove, staging e2e §18.7 batch2) — два независимых бага:
  - **`prisma/seed.ts` никогда не создавал записи `Product`** — список товаров в админке был пуст на любом
    окружении (не только staging), из-за чего 3 e2e-теста падали на `getByRole('table')`. Добавлен блок
    сидинга 3 тестовых товаров (аналогично мандалам).
  - **Клиентская навигация с любой admin-таблицы на `/new` крашила вкладку** (`SlugField`/`SeoField` из
    `@letar/admin-ui` подписывались на `form.store.subscribe()` и возвращали результат подписки прямо из
    `useEffect`). В установленной версии `@tanstack/form-core@1.33.x` → `@tanstack/store@^0.11.0`
    `subscribe()` возвращает объект `{ unsubscribe }`, а не функцию — React ругался
    `useEffect must not return anything besides a function` и **cleanup никогда не вызывался**, подписка
    утекала на каждый mount/unmount. При навигации это провоцировало крах вкладки браузера
    (`Target page, context or browser has been closed` в Playwright). Баг задевал не только товары, но и
    мандалы/контент-страницы — везде, где используются `SlugField`/`SeoField`. Остальные 10 мест в
    `libs/forms/src` уже были исправлены на `.unsubscribe()` ранее; `slug-field.tsx`/`seo-field.tsx`
    остались со старым паттерном. Исправлено по тому же паттерну.

## [0.39.8] - 2026-07-12

### Fixed

- **Устойчивый фикс `ERR_DLOPEN_FAILED: libvips-cpp.so`** — прод-инцидент 2026-07-12 (500 на
  всех страницах, ~17 минут простоя, см. корневой `PLAN.md` Сессия №70/№71) закрыт временным
  хотфиксом с захардкоженным путём к `.so`-файлу в `Dockerfile.production` (commit `8ba37d8f`).
  Заменён на `outputFileTracingIncludes` в `next.config.js` — Next.js standalone tracer теперь
  сам подхватывает `libvips-cpp.so` при `next build` через глоб
  `./node_modules/.bun/@img+sharp-libvips-*/**/*.so*`, без привязки к версии `sharp-libvips`.
  Явный `COPY` в `Dockerfile.production` убран как избыточный.

## [0.39.7] - 2026-01-10

### Fixed

- **Режим медитации — таймер не работал** — исправлены критические баги:
  - `MeditationTimer`: убран `onComplete` из deps useEffect, используется ref — интервал больше не рестартует при каждом ререндере
  - `BreathingOverlay`: исправлена утечка памяти — теперь очищаются ВСЕ вложенные таймауты при unmount
  - `MandalaViewer`: мемоизированы `handleMeditationComplete` и `handleMeditationCancel` через useCallback

### Added

- **E2E тесты для медитации** — добавлены 3 теста в `05-mandala-viewer.guest.spec.ts`:
  - Таймер отсчитывает время (проверка изменения за 3 секунды)
  - Индикатор дыхания появляется при включении (текст "Вдох..."/"Выдох...")
  - Таймер можно поставить на паузу

## [0.39.6] - 2026-01-10

### Fixed

- **SEO: исправлено дублирование title** — убрано "- Elfafeya Art" из title страниц, теперь template добавляет суффикс автоматически
  - mandalas/page.tsx: "Галерея мандал" → "Галерея мандал - Elfafeya Art"
  - contacts/page.tsx: "Контакты" → "Контакты - Elfafeya Art"
  - mandalas/[slug]/page.tsx: использует metaTitle или name
  - shop/[slug]/page.tsx: использует metaTitle или name
  - [slug]/page.tsx: использует metaTitle или title
  - page.tsx (главная): использует t('welcome')
- **Image optimization** — улучшены sizes для ParallaxImage (responsive вместо 100vw)
- **Lint fix** — добавлены фигурные скобки в pin-auth-adapters.ts
- **Hydration warning** — добавлен suppressHydrationWarning на body (частичное решение для next-themes + Emotion)

## [0.39.5] - 2026-01-10

### Fixed

- **i18n для viewer controls** — привязаны все aria-labels к системе переводов
  - MandalaViewer: закрытие, карусель, полноэкранный режим
  - FloatingMiniPlayer: переключение треков, shuffle, плейлист, громкость, воспроизведение
  - PlaylistDrawer: shuffle, закрытие
  - MeditationTimer: закрытие, пауза/продолжение, перезапуск
  - TrackSelector: выбор саундскейпа, управление треками
  - ControlButtons: направление вращения
  - ShareButton: поделиться
  - ViewerControls: режимы, скрытие панели
- **i18n для header компонентов** — CartIcon, LanguageSwitcher, ThemeSwitcher
- **Перемещён OfflineConsentBanner** — из корневого layout в [locale]/layout.tsx для корректного доступа к контексту i18n

## [0.39.4] - 2026-01-10

### Fixed

- **i18n для OfflineConsentBanner** — привязаны все тексты баннера оффлайн режима к системе переводов
  - Заголовок и описание
  - Преимущества (работает без интернета, 35+ мандал, музыка, полноэкранный просмотр)
  - Кнопки «Не сейчас» и «Включить оффлайн»

## [0.39.3] - 2026-01-10

### Fixed

- **i18n для WelcomePortal** — привязаны все тексты приветственного портала к системе переводов
  - Заголовок и описание
  - Кнопка «Начать медитацию»
  - Навигационные ссылки (Галерея, О художнице, О мандалах)
  - Подсказка закрытия

## [0.38.1] - 2026-01-08

### Fixed

- **Исправлен импорт UserRole** — заменён неправильный путь `@prisma/client` на `@/generated/prisma` в `with-admin-auth.ts`

## [0.37.0] - 2026-01-08

### Added

- **Unit-тесты для критичных модулей** — 309 тестов (7 skipped для OPFS API)
  - `vitest.config.ts` и `vitest.setup.ts` — инфраструктура тестирования
  - `lib/actions/__tests__/` — тесты для фабрик Server Actions (6 файлов, 55 тестов)
  - `lib/email/__tests__/` — тесты для email сервиса (2 файла, 29 тестов)
  - `lib/__tests__/` — тесты для audio/OPFS утилит (2 файла, 65 тестов)
  - `_schemas/__tests__/` — тесты для Zod схем (5 файлов, 113 тестов)
  - `_hooks/__tests__/` — тесты для хуков (3 файла, 54 теста)

### Technical

- Добавлен `test` target в `project.json` с `@nx/vitest:test` executor
- Настроен jsdom environment для React компонентов
- Полифилы: `structuredClone`, `ResizeObserver`
- OPFS API-зависимые функции помечены как skipped (требуют браузерный контекст)

## [0.36.0] - 2026-01-08

### Security

- **try/catch в Server Actions** — добавлена обработка ошибок в `mark-as-read.action.ts` и `update-order-status.action.ts`
- **Валидация пустых массивов** — защита от обработки пустых ids в `bulk-actions-factory.ts`
- **Type-safe JSON парсинг** — Zod схема `CartItemDataSchema` для валидации корзины в `create-order.action.ts`

### Added

- **Фабрики Server Actions** — переиспользуемые паттерны для CRUD операций
  - `create-action-factory.ts` — фабрика для create actions с валидацией uniqueField
  - `update-action-factory.ts` — фабрика для update actions с проверкой существования
- **ToggleControl компонент** — универсальный переключатель для viewer контролов
- **Хуки главной страницы** — выделение логики из компонентов
  - `useImageRotation` — ротация изображений с интервалом
  - `useWelcomePortalState` — состояние приветственного портала

### Changed

- **Консолидация типов** — единый источник правды
  - `lib/types/auth.types.ts` — UserWithRole, SessionWithRole
  - `checkout/_schemas/checkout.schema.ts` — CartItemData реэкспорт в order.schema.ts
- **Рефакторинг actions** — замена дублирующего кода на фабрики
  - `create-mandala.action.ts` — использует createCreateAction (сокращение ~25 строк)
  - `create-content-page.action.ts` — использует createCreateAction
  - `update-mandala.action.ts` — использует createUpdateAction (сокращение ~25 строк)
  - `update-content-page.action.ts` — использует createUpdateAction
- **Рефакторинг UI контролов** — замена Switch паттернов на ToggleControl
  - `atmosphere-controls.tsx` — ~9 Switch → ToggleControl
  - `audio-sync-controls.tsx` — ~4 Switch → ToggleControl
  - `effects-controls.tsx` — ~1 Switch → ToggleControl
  - `hue-rotate-controls.tsx` — ~1 Switch → ToggleControl
  - `control-buttons.tsx` — ~2 Switch → ToggleControl

### Technical

- Общее сокращение кода: ~200 строк
- Улучшена типизация ColorPalette для ToggleControl (9 цветов)
- Исправлена ошибка типа form action в orders/[id]/page.tsx
- Добавлен package.json в tsconfig.include для footer.tsx

## [0.35.0] - 2026-01-08

### Changed

- **Рефакторинг хуков и компонентов** — улучшение переиспользуемости кода
  - `useEventListener` / `useEventListeners` — универсальный хук для DOM событий с автоматическим cleanup
  - `useVariantStyles` — стили для 'normal' | 'fullscreen' режимов просмотра
  - `useImageUpload` / `useImagePreview` — загрузка изображений через API с drag-n-drop
  - `useTooltipPosition` / `useTargetHighlight` — позиционирование онбординг-тултипов
  - `useAdminForm` — общая логика админ-форм (defaultValues, handleSubmit, persistence)

### Technical

- Рефакторинг `use-audio-playback.ts` на `useEventListeners`
- Рефакторинг `use-gesture-controls.ts` на `useEventListeners`
- Рефакторинг `atmosphere-controls.tsx` на `useVariantStyles`
- Рефакторинг `image-upload-field.tsx` на `useImageUpload`
- Рефакторинг `product-images-upload.tsx` на `useImageUpload`
- Рефакторинг `content-page-form.tsx` на `useAdminForm`
- Рефакторинг `onboarding-tooltip.tsx` на `useTooltipPosition` (289 → 139 строк)
- Общее сокращение кода: ~350 строк

## [0.34.0] - 2026-01-03

### Added

- **i18n для контентных страниц**
  - Полный перевод страницы "О художнице" (aboutArtist) на английский
  - Полный перевод страницы "О мандалах" (aboutMandalas) на английский с 9 параграфами и 7 alt-текстами для мандал
  - Миграция about-elfafeya/page.tsx на getTranslations
  - Миграция about-mandalas/page.tsx на getTranslations

- **i18n для динамического контента БД**
  - Новые поля в schema.zmodel: nameEn, descriptionEn, metaTitleEn, metaDescriptionEn
  - Модели Mandala, Product, ContentPage получили EN-поля
  - Хелпер `getLocalizedField(item, field, locale)` в lib/i18n-helpers.ts
  - Хелпер `useLocalizedField(locale)` для компонентов
  - Хелпер `getLocalizedFields(item, fields, locale)` для batch операций

### Technical

- Использован messages-подход вместо MDX для контентных страниц
- Все EN поля опциональные (String?) для обратной совместимости
- Хелперы возвращают оригинальное значение если EN перевод отсутствует

## [0.33.0] - 2026-01-03

### Added

- **Мультиязычность (i18n)** — поддержка русского и английского языков
  - Интеграция next-intl v4.6.1 для интернационализации
  - Структура i18n/ (routing.ts, request.ts, navigation.ts)
  - Файлы переводов messages/ru.json и messages/en.json
  - LanguageSwitcher компонент в навигации
  - Переводы для навигации, аутентификации, магазина, галереи, корзины

### Changed

- Структура App Router перенесена в [locale]/
  - (main)/, (auth)/, [slug]/ перемещены в [locale]/
  - Admin панель остаётся без локализации (только русский)
- navigation.tsx, mobile-menu.tsx, auth-button.tsx мигрированы на useTranslations
- sitemap.ts обновлён с поддержкой hreflang alternates

### Technical

- Стратегия URL: `localePrefix: 'as-needed'` — /ru не показывается для дефолтной локали
- proxy.ts интегрирован с createIntlMiddleware
- next.config.js обновлён с next-intl/plugin

## [0.30.1] - 2026-01-03

### Changed

- Рефакторинг Server Actions — вынесена общая логика в `lib/actions/with-admin-auth.ts`
  - `assertAdminAuth()` — проверка админ-прав + enhanced Prisma client
  - `handleUniqueConstraintError()` — обработка unique constraint ошибок
  - Применено к ~15 admin action файлам (экономия ~10 строк на файл)
- audio-controls.tsx разбит на модули: 505 → 141 строк
  - track-selector.tsx: выбор аудио треков (139 строк)
  - audio-sync-controls.tsx: настройки синхронизации (284 строк)
- ImageUploadZone перенесён в `admin/_components/` (shared между секциями)

### Added

- Barrel exports (`index.ts`) для `_hooks/` и `controls/`
- `lib/actions/index.ts` — централизованный экспорт action helpers

### Fixed

- Исправлен импорт NativeSelect в hue-rotate-controls.tsx (Chakra UI v3 API)
- Удалены несуществующие экспорты типов в `_hooks/index.ts`

## [0.30.0] - 2026-01-03

### Changed

- Рефакторинг canvas эффектов — вынесена общая логика в `useCanvasEffect` хук
  - animated-aurora.tsx: 179 → 82 строк (-54%)
  - animated-conic-gradient.tsx: 165 → 74 строк (-55%)
  - animated-plasma.tsx: 203 → 117 строк (-42%)
  - animated-radial-gradient.tsx: 169 → 79 строк (-53%)
  - animated-tunnel.tsx: 177 → 91 строк (-49%)
  - animated-solid-color.tsx: 183 → 97 строк (-47%)
  - Общая экономия: 1076 → 753 строк (30%)

### Added

- `useCanvasEffect` хук — общая логика для canvas эффектов (resize, animation loop, transitions)
- `SliderControl` компонент — переиспользуемый слайдер с лейблом и форматтером значения
- Встроенные форматтеры: `formatPercent`, `formatSeconds`, `formatMsToSeconds`, `formatDuration`

## [0.29.0] - 2025-12-31

### Changed

- Динамическое прекеширование для полной оффлайн-работы
  - Новый API `/api/precache-manifest` для получения списка ресурсов из БД
  - SW теперь прекеширует страницы мандал и товаров динамически
  - Изображения из `/api/files/` кешируются для оффлайн-доступа
  - Удалён устаревший статический список `PRECACHE_IMAGES`

### Added

- API эндпоинт `/api/precache-manifest` — возвращает URL всех страниц и изображений для прекеширования

## [0.28.1] - 2025-12-31

### Changed

- Добавлен `output: 'standalone'` в next.config.js для Docker production сборки
- Усилена безопасность VerificationToken: `@@deny('all', true)` вместо `@@allow('all', true)`

### Added

- Global error boundary (`error.tsx`) для graceful error handling

---

Продолжение в [./CHANGELOG_2026_08_09.md](./CHANGELOG_2026_08_09.md) (версии 0.22.1 — 0.28.0)
