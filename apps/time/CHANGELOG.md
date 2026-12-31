# Changelog

## 0.5.22 — 2026-12-31

- Превью Telegram сохраняет язык ссылки независимо от настроек робота. Выбор языка для посетителей не изменился.

## 0.5.21 (2026-12-12)

- «Выйти» завершает сессии Time и Ключницы и возвращает на главную Time без дополнительного подтверждения.

## 0.5.20 (2026-12-12)

- Вкладки Time обновляют сессию после входа через Ключницу и выхода из Time без перезагрузки. Вход возвращает на исходную страницу.

## 0.5.19 (2026-09-24)

### Changed

- Фикс `:active` на iOS (пустой пассивный `touchstart` на `document`) вынесен в `useIosActiveFix` из `@letar/chakra-provider`. Локальная копия удалена: `RootChakraProvider` применяет фикс сам, а листенер теперь снимается при размонтировании (в StrictMode dev он навешивался дважды).

## 0.5.18 (2026-09-24)

### Fixed

- Реестр кеша Emotion (`EmotionRegistry` из `@letar/chakra-provider/next`) в корневом провайдере: стили SSR уходят в поток через `useServerInsertedHTML`, а не инлайн-`<style>` перед элементами. Инлайн-стиль позднего потокового сегмента ломал гидратацию (плавающая ошибка React #418).

## 0.5.17 (2026-09-22)

### Changed

- JetBrains Mono переведён с `next/font/google` на `next/font/local` — сборка больше не ходит в
  сеть за шрифтом. Разбор для приложения на 40 локалей — какие скрипты шрифт физически не
  покрывает (CJK, арабский, иврит, армянский, грузинский, деванагари, тамильский/телугу,
  тайский — не регрессия, было так и раньше) и известный не новый пробел (казахские/таджикские
  буквы Қ/ҷ/ӣ в `locale-switcher.tsx`) — в `src/app/fonts/README.md`.

## 0.5.16 (2026-09-09)

### Fixed

- `package.json`: `@letar/ui` не был объявлен ни в `dependencies`, ни в
  `nx.implicitDependencies`, хотя реально импортируется — граф Nx не видел это ребро. Добавлен
  в `dependencies` (`workspace:*`).

## 0.5.15 (2026-09-04)

### Fixed

- Zero-downtime rollout (`libs/deploy-engine`) откатывался на шаге smoke-test — тот же класс
  бага, что healthcheck выше, но в другом месте: `docker exec ... wget` внутри контейнера, а
  `wget` нет в `node:24-slim`. Контейнер был реально healthy (healthcheck-фикс уже сработал), но
  rollout всё равно останавливался на `smoke-test` с `executable file not found in $PATH`.
  Заменено на `docker exec ... node -e` в самом `libs/deploy-engine` (не в `apps/time`) —
  подробности `PLAN-INFRA-6.md §153`.

## 0.5.14 (2026-09-04)

### Fixed

- Healthcheck в `docker-compose.production.yml`/`docker-compose.staging.yml` использовал
  `wget -q --spider`, которого нет в `node:24-slim` (Debian bookworm, эксперимент §130) — проверка
  вечно падала (exit 127, `wget: not found`), деплой 2026-09-04 (коммит `ac3972a3`) завис на
  wait-healthy zero-downtime rollout и был отменён вручную. Заменено на проверку через встроенный
  `http`-модуль Node, не требующую внешних пакетов.

## 0.5.13 (2026-09-03)

### Added

- Cron-задача `/api/cron/notifications` перенесена на `@letar/jobs` (pg-boss, PLAN-INFRA-4.md
  §75) — `src/jobs/{notifications,index,scheduler}.ts`, `/api/jobs/status`. У приложения нет
  роли ADMIN и admin-панели вообще — ручной запуск через UI не заведён, задача работает только
  на автотике (`JOBS_ENABLED=true`). Модель `JobOverride` (`@@deny('all', true)` — правится
  только напрямую через `prisma`, не через UI). Старая `/api/cron/notifications` и запись в
  `dashboard-agent` намеренно не удалены — по правилу §75 снимаются только после подтверждённого
  живого прогона на проде.

## 0.5.12 (2026-09-02)

### Fixed

- `robots.ts` уже использовал `@letar/seo` (`isProductionDomain()`) корректно, но
  `NEXT_PUBLIC_BASE_URL` не была проброшена ни в один из compose-файлов и env — гейт был
  no-op, staging (`time-stage.s3.letar.best`) индексировался наравне с продом. Добавлена
  переменная в `docker-compose.staging.yml`/`docker-compose.production.yml` и
  `.env.staging.enc`/`.env.docker.enc` (§33 `PLAN-INFRA-2.md`).

## 0.5.10 (2026-08-25)

### Fixed

- `<CookieBanner appKey="time" />` в `[locale]/layout.tsx` рендерился **вне** `<ChakraProviders>`
  (сиблингом после закрывающего тега, не потомком) — как только баннер показывался (эффект читал
  пустой `localStorage` и выставлял `shown=true`), любой Chakra-компонент внутри него (`Box`,
  `Checkbox`, `Button`, ...) падал `ContextError: useContext returned undefined... forgot to wrap
  component within <ChakraProvider />` и валил всё приложение (`Fast Refresh: unrecoverable
  error`). Баг не зависел от `Toolbar`/содержимого страницы — воспроизводился с пустым `<Box />`.
  Образец правильного вложения — `driving-school/src/app/layout.tsx`. Фикс — перенос
  `<CookieBanner>` внутрь `<ChakraProviders>` (после `<NextIntlClientProvider>`).

## 0.5.9 (2026-08-24)

### Fixed

- `POST /api/cron/notifications` проверял заголовок `Authorization: Bearer` вместо стандартного
  `X-Cron-Secret`, которым `dashboard-agent` реально авторизует cron-вызовы (`executeJob` в
  `apps/dashboard-agent/src/lib/cron.ts`) — задача валилась 401 каждую минуту с 22.08.2026.
  Заменено на `verifyCronSecret()` из `@letar/api-server`, как в остальных приложениях
  (`driving-school:cleanup-api-logs` — образец).

## 0.5.7 (2026-08-21)

### Fixed

- `config.matcher` в `proxy.ts` заменён с вызова `buildIntlMatcher()` на литерал массива — Next.js
  статически парсит `config.matcher` через AST на build-time без исполнения модуля, вызов функции
  ломал `next build`.

## 0.5.5 (2026-08-19)

### Изменено

- Применён `Pressable` из `@letar/ui` к 3 главным CTA («Войти», «Сохранить», «Создать подписку») —
  конфиг темы был подключён со скаффолда, но не использовался. Т.к. в приложении не было ни одной
  solid-залитой кнопки (весь стиль — outline/ghost, а ripple `Pressable` не виден на таких
  поверхностях), эти три кнопки переведены на `colorPalette="brand" variant="solid"`. `globalCss`
  темы сужен до точечного `touchAction: manipulation`.

## 0.5.4 (2026-08-19)

### Исправлено

- Деплой падал в crash-loop: `Cannot find module '.../@swc/helpers/esm/_interop_require_default.js'`
  (`MODULE_NOT_FOUND`). Трейсер `standalone`-сборки (`@vercel/nft`) не докопировал `@swc/helpers`
  в `.next/standalone` при первом полном ребилде — тот же класс бага, что чинили в `aboi`
  (`nextjs-standalone-tracing.md`). `outputFileTracingIncludes` в `next.config.js` с сужённым
  глобом `node_modules/@swc/helpers/**/*` внутри bun-директории пакета.

## 0.5.3 (2026-08-19)

### Исправлено

- Бесконечный редирект на `/sign-in` после успешного входа через Ключницу. `signInWithLetarAuth()`
  вызывался без явного `callbackURL` — дефолт берёт текущий URL страницы, а на `/sign-in` это
  всегда сама `/sign-in`. Тот же баг, что был найден и исправлен в `studio` (см. корневой
  `PLAN.md` §41 addendum). `callbackURL` теперь передаётся явно.

## 0.2.0 (2026-03-21)

### Добавлено

- Страница «Который час?» — порядковый час от начала UNIX эпохи
- Поддержка RU/EN (автодетект через navigator.language)
- Порядковые числительные на русском (numeralize-ru)
- Обновление каждые 10 секунд
- Красивые числа (кратные 1000) показываются в альтернативном формате

## 0.1.0 (2026-03-21)

### Добавлено

- Инициализация приложения (Next.js 16, Chakra UI v3)
- Кастомная тема (brand: синий, accent: фиолетовый, dark mode)
- MDX поддержка
- Umami аналитика
- Vitest конфигурация
