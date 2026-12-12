# Changelog

Формат основан на [Keep a Changelog](https://keepachangelog.com/ru/1.0.0/).

## [0.4.11] - 2026-12-13

### Исправлено

- Адреса в карте сайта, canonical, Open Graph и навигации соответствуют конечным URL со слешем.
- Разметка приложения размещена только на главной. Добавлены пример ввода символов и файл Вебмастера.
- Проверка после публикации — `node apps/kami-key-the-landing/scripts/check-seo.mjs`.

## [0.4.10] - 2026-10-01

### Changed

- `next.config`: в `transpilePackages` добавлен `@letar/chakra-provider` — выравнивание списка с
  импортами и `paths` tsconfig (гейт `transpile-packages`). Дрейф соглашения, сборку не ломал —
  `.claude/docs/transpile-packages-array-presence-not-content.md`.

## [0.4.9] - 2026-09-27

### Fixed

- `tsconfig.json` держал `target: "ES2017"` (наследие исходного `create-next-app`-скаффолда,
  приложение не на общем пресете `tsconfig.next-app.json` — см. `.claude/docs/tsconfig-presets.md`).
  `@letar/format-utils` добавил в `formatKopecks` BigInt-литерал (`100n`), для которого нужен
  `ES2020+` (`TS2737`) — `nx typecheck:tsgo kami-key-the-landing` падал на
  `libs/format-utils/src/lib/money.ts:58`, хотя приложение не трогало ни эту либу, ни money.ts.
  Поднят до `ES2022` (как `tsconfig.base.json` и все остальные приложения; Next.js для рантайма
  всё равно не смотрит на `target` из tsconfig — только typecheck). Тот же фикс — в
  `animatrona-landing` (реальный потребитель), и для сохранения задокументированной идентичности
  четвёрки лендингов на этом старом конфиге — в `letar-landing`/`synth`.

## [0.4.8] - 2026-09-27

### Fixed

- `/robots.txt` отдавал HTTP 500 — статический `public/robots.txt` конфликтовал с динамическим
  роутом `src/app/robots.ts` (`E212: A conflicting public file and page file was found`). Из-за
  этого env-aware блокировка индексации на staging/dev (PLAN-INFRA.md §33) не выполнялась вовсе.
  Статический файл удалён.
- `/changelog` и `/privacy` наследовали `canonical`/`og:url`/`og:title` главной страницы —
  собственный `metadata` был без `alternates`/`openGraph`. Добавлены оба, с явным `images` на
  общий `/opengraph-image`.
- `og-image.png`, на который ссылались `openGraph.images`/`twitter.images` в `layout.tsx`, не
  существовал (404 на всех страницах). Заменён на динамический `src/app/opengraph-image.tsx`
  (`ImageResponse`, 1200×630, тот же приём, что уже в `icon.tsx`) — генерируется на лету, без
  ручного экспорта PNG.
- `/changelog` и `/privacy` не содержали ни одного `<h1>` — `Chakra Heading` без `asChild`
  рендерит `<h2>` независимо от `size` (`.claude/docs/chakra-heading-defaults-to-h2.md`).

### Added

- `FAQPage` JSON-LD в `faq-section.tsx` — тот же контент, что в аккордеоне (`FAQ_ITEMS`), для
  rich snippet в поисковой выдаче.

## [0.4.7] - 2026-09-27

### Changed

- `transition="all ..."` заменён на явный список реально меняющихся CSS-свойств в 9 местах
  (`downloads-section.tsx` ×2, `faq-section.tsx`, `features-section.tsx`, `hero-section.tsx` ×2,
  `navbar.tsx` ×3) — паттерн из
  [interactive-press-feedback.md](/.claude/docs/interactive-press-feedback.md): `all` анимирует и
  то, что меняться не должно. В `features-section.tsx` Chakra-проп `transition` вовсе убран как
  мёртвый код — инлайновый `style.transition` того же элемента уже перекрывал его явным списком
  свойств (нативный `style` побеждает по специфичности CSS-класс recipe).

## [0.4.6] - 2026-09-24

### Changed

- Корневой провайдер сведён к одной строке: `DarkOnlyChakraProvider` из `@letar/chakra-provider/next` (0.3.0) вместо собственной сборки `EmotionRegistry` + `ColorModeProvider` + `RootChakraProvider`. Поведение прежнее: принудительно тёмная тема, реестр Emotion снаружи.

## [0.4.5] - 2026-09-24

### Changed

- Корневой провайдер переведён на `@letar/chakra-provider` (`ColorModeProvider`/`RootChakraProvider`) вместо своей обвязки `next-themes` + `ChakraProvider` (тема по-прежнему принудительно тёмная). Снаружи — `EmotionRegistry` из `@letar/chakra-provider/next`: стили SSR уходят в поток через `useServerInsertedHTML`, а не инлайн-`<style>` перед элементами. Защита от плавающей ошибки гидратации React #418, если появятся `loading.tsx`/`<Suspense>`.

## [0.4.4] - 2026-09-22

### Changed

- JetBrains Mono переведён с `next/font/google` на `next/font/local` — сборка больше не ходит в
  сеть за шрифтом при каждом прогоне (хрупкость загрузчика на других приложениях монорепо,
  разбор — `apps/domwellbes/src/app/fonts/README.md`). Файл урезан по unicode (latin+cyrillic) и
  оси `wght` (400–700, как было у прежнего `weight`). Рецепт и лицензия —
  `src/app/fonts/README.md`.

## [0.4.3] - 2026-09-13

### Changed

- Версия/размер/URL кнопки скачивания (hero-секция + секция «Скачать») больше не хранятся
  вручную в `download-info.ts` — берутся динамически из GitHub Releases тем же путём, что и
  `/changelog` (`fetchLatestRelease()` из `@letar/github-releases`, ISR revalidate 1ч). Новый
  `getLatestDownload()` в `lib/github.ts` находит `.exe`-ассет последнего релиза и берёт его
  `name`/`browser_download_url` как есть — без конструирования по шаблону, чтобы не наступить
  повторно на смену точки→дефис в имени ассета (см. запись 0.4.2 ниже). `hero-section.tsx` и
  `downloads-section.tsx` остались Client Components, но теперь принимают `download` пропом от
  `page.tsx` (стал `async` Server Component). `download-info.ts` оставлен только как
  `FALLBACK_DOWNLOAD` на случай сбоя GitHub API.

## [0.4.2] - 2026-09-13

### Fixed

- Секция «Скачать»/hero показывала v1.7.2, хотя на GitHub уже был опубликован v1.7.4 —
  `download-info.ts` (`DOWNLOAD_VERSION`/`DOWNLOAD_SIZE`/`DOWNLOAD_URL`) обновляется вручную при
  каждом релизе kami-key-the, забыли обновить вместе с релизом. Заодно URL переведён с
  `KamiKeyThe.Setup.X.Y.Z.exe` (точки) на `KamiKeyThe-Setup-X.Y.Z.exe` (дефисы) — начиная с 1.7.4
  ассеты релиза называются с дефисами (нужно для совпадения с `latest.yml`, который читает
  автообновление приложения).
- Страница `/changelog` (динамическая, тянет список с GitHub Releases через
  `@letar/github-releases`, ISR revalidate 1ч) в dev-режиме отдавала протухший кеш `fetch` из
  `.next/cache/fetch-cache`, записанный до публикации 1.7.4 — не баг кода, а ожидаемое поведение
  ISR: после реального деплоя на прод то же самое (до часа устаревшая версия на сайте) возможно
  сразу после релиза, пока кеш не истечёт.

## [0.4.1] - 2026-09-11

### Fixed

- Условный `flexWrap` в hero-секции (`flexWrap={{ base: 'nowrap', sm: 'wrap' }}` вместо
  безусловного `"wrap"`) — на mobile-брейкпоинте (`direction="column"`) `wrap` идёт по
  cross-axis, т.е. горизонтали, риск переполнения документа. Разбор класса бага —
  [.claude/docs/chakra-flexwrap-column-direction-overflow.md](../../.claude/docs/chakra-flexwrap-column-direction-overflow.md).

## [0.2.2] - 2026-09-02

### Added

- `public/llms.txt` — карта публичных разделов для LLM-агентов (llmstxt.org), см.
  [.claude/docs/llms-txt-pattern.md](../../.claude/docs/llms-txt-pattern.md).

## [Unreleased]

## [0.2.1] - 2026-08-25

### Fixed

- `--webpack` в `dev`/`build` — превентивный фикс hydration-бага Turbopack+Emotion (Chakra
  `ChakraProvider` + `next-themes` `ThemeProvider`), см.
  `.claude/docs/nextjs16-turbopack-default-emotion-hydration.md`

## [0.1.0] - 2026-04-04

### Added

- Базовая структура лендинга
