# Changelog

Формат основан на [Keep a Changelog](https://keepachangelog.com/ru/1.0.0/).

## [0.5.12] - 2026-12-23

### Added

- Letar Starter появился в каталоге, в футере главной страницы и в `llms.txt`. Ссылки ведут на документацию.

### Fixed

- Production rollout явно использует Traefik для домена `letar.best`.

## [0.5.10] - 2026-10-01

### Changed

- `next.config`: в `transpilePackages` добавлен `@letar/chakra-provider` — выравнивание списка с
  импортами и `paths` tsconfig (гейт `transpile-packages`). Дрейф соглашения, сборку не ломал —
  `.claude/docs/transpile-packages-array-presence-not-content.md`.

## [0.5.9] - 2026-09-27

### Fixed

- `tsconfig.json` держал `target: "ES2017"` — унаследовано от старого `create-next-app`-скаффолда
  вместе с `animatrona-landing`/`kami-key-the-landing`/`synth` (эти четыре приложения намеренно вне
  общего пресета `tsconfig.next-app.json`, но задокументированы как «100% единообразны между
  собой» — `.claude/docs/tsconfig-presets.md`). Два из четырёх упали на `TS2737` (BigInt-литерал в
  `@letar/format-utils`, нужен `ES2020+`) — поднят до `ES2022` во всех четырёх, чтобы не разойтись.
  `letar-landing` сам `@letar/format-utils` не использует, правка только ради согласованности.

## [0.5.8] - 2026-09-27

### Added

- Находимость по «Студия Летар»: в hero-абзаце и на CTA-кнопке добавлено `(Студия Летар)` рядом
  с упоминанием Studio Letar; JSON-LD `Organization` студии получил `alternateName: 'Студия
  Летар'` (тот же паттерн, что `WebSite.alternateName: 'Летар'` из 0.5.7).

## [0.5.7] - 2026-09-27

### Added

- Находимость по кириллическому «Летар»: `title`/`description`/`keywords` в `layout.tsx`
  дополнены формой `Letar (Летар)`, JSON-LD `WebSite` получил `alternateName: 'Летар'`, hero-текст
  на главной явно называет сайт «Letar (Летар)». `og:title`/`twitter:title` оставлены как есть
  (`Letar`) — соцкарточки короче, сигнал уже даёт остальная метадата и видимый текст.

### Fixed

- SEO-аудит: внутренняя ссылка на политику конфиденциальности в футере вела на `/privacy` без
  слэша при `trailingSlash: true` в `next.config.js` — расходилась с canonical/sitemap
  (`/privacy/`) и давала лишний 308-редирект. Ссылка исправлена на `/privacy/`.
- `sitemap.ts`: `lastModified` главной страницы был захардкожен на `2026-08-28` и не отражал
  реальные изменения (несколько релизов с тех пор) — обновлён на `2026-09-27`.

### Verified

- Canonical/OG-URL главной страницы наследуются от `layout.tsx` намеренно (тот же паттерн, что у
  `animatrona-landing`/`kami-key-the-landing`) — значение совпадает с адресом страницы, не баг.
  `privacy/page.tsx` корректно переопределяет свой `alternates.canonical`. Один `<h1>` на страницу,
  иерархия заголовков без пропусков, alt-тексты у всех изображений, нет сырых `<img>`.

## [0.5.6] - 2026-09-27

### Added

- Подключён `theme:check` (`nx g @letar/generators:theme-check-integrate`) — гейт сырых
  HEX/rgb/hsl-цветов, теней, transition-длительностей и `scale()` мимо шкалы темы. `themePrefix`
  указан на `src/lib/theme.ts` (тема лежит в одном файле, не в каталоге `src/theme/` — тот же
  случай, что у `kami`). Первый прогон нашёл 51 находку: 23 закрыты фиксом (magic-number
  transition-длительности заменены на `transitionProperty` + Chakra-токен `transitionDuration`;
  `scale(0.98)`/`scale(0.99)` в `_active` — на `pressScale.lg`/`pressScale['2xl']` из `@letar/ui`),
  20 занесены в allowlist (`viewport.themeColor`, `SocialImage` под `next/og`, одноразовые
  decorative-тени карточек и glow в шапке).

### Fixed

- `@letar/ui` и `@letar/analytics` были только в `nx.implicitDependencies`, но не в реальных
  `dependencies` — typecheck это не видел (резолв через `paths`), а прод-сборка через `node_modules`
  упала бы `Module not found` при следующем деплое (тот же класс бага, что у `SortablePhotoGrid`
  в aboi/aprel8008, см. `.claude/docs/deploy-coordination.md`). Добавлены в `dependencies`.

## [0.5.5] - 2026-09-24

### Changed

- Корневой провайдер сведён к одной строке: `DarkOnlyChakraProvider` из `@letar/chakra-provider/next` (0.3.0) вместо собственной сборки `EmotionRegistry` + `ColorModeProvider` + `RootChakraProvider`. Поведение прежнее: принудительно тёмная тема, реестр Emotion снаружи.

## [0.5.4] - 2026-09-24

### Changed

- Корневой провайдер переведён на `@letar/chakra-provider` (`ColorModeProvider`/`RootChakraProvider`) вместо своей обвязки `next-themes` + `ChakraProvider` (тема по-прежнему принудительно тёмная). Снаружи — `EmotionRegistry` из `@letar/chakra-provider/next`: стили SSR уходят в поток через `useServerInsertedHTML`, а не инлайн-`<style>` перед элементами. Защита от плавающей ошибки гидратации React #418, если появятся `loading.tsx`/`<Suspense>`.

## [0.5.3] - 2026-09-02

### Added

- `public/llms.txt` — карта публичных разделов для LLM-агентов (llmstxt.org), см.
  [.claude/docs/llms-txt-pattern.md](../../.claude/docs/llms-txt-pattern.md).

## [Unreleased]

## [0.5.2] - 2026-08-28

### Added

- Генерируемые Open Graph и Twitter-карточки 1200×630 в визуальном стиле обновлённой витрины.
- Структурированные данные `Person`, `Organization` и `ItemList` для связей экосистемы и полного
  каталога из 25 проектов.

### Fixed

- Страница политики получила собственные description, canonical, Open Graph/Twitter metadata и H1.
- В `sitemap.xml` добавлена страница политики, а `lastmod` больше не меняется при каждом запросе.

### Tests

- E2E проверяет SEO-метаданные, JSON-LD, отдельный canonical политики и реальные PNG-ответы обеих
  social image routes.

## [0.5.1] - 2026-08-28

### Added

- В каталог веб-приложений добавлены официальный сайт группы «Свои Чужие» и платформа загородного
  строительства DomWellbes с действующими production-ссылками.

### Tests

- E2E фиксирует наличие карточек и внешних ссылок обоих проектов.

## [0.5.0] - 2026-08-28

### Added

- Реальные оптимизированные WebP-превью Studio Letar, Kami, Mandala и Animatrona.
- Sticky-навигация, отдельная витрина избранных продуктов и выразительный hero с двумя главными
  входами в экосистему.
- Локальный display-шрифт Departure Mono для системных подписей и навигационных маркеров.

### Changed

- Главная страница пересобрана как визуальная карта экосистемы вместо равномерной сетки карточек.
- Полный каталог стал компактнее: технологии переведены во вторичный слой, ссылки получили явное
  действие, а инфраструктура и библиотеки свёрнуты по умолчанию.
- Категории переведены на нативные `details/summary` с клавиатурным управлением; усилены focus-стили,
  touch targets и поддержка `prefers-reduced-motion`.
- Обновлены описание страницы, Open Graph и JSON-LD под новое позиционирование.

### Tests

- E2E проверяет hero, CTA, реальные превью и клавиатурное раскрытие категорий.
- Параллелизм Playwright ограничен четырьмя workers: первый webpack compile и генерация вариантов
  `next/image` больше не провоцируют массовые таймауты `page.goto`.

## [0.4.0] - 2026-08-28

### Changed

- Каталог синхронизирован с актуальной экосистемой: удалены закрытые Premium Rosstil и Integrelle
  (бывший `imot`), добавлена Studio Letar, уточнено описание личного сайта Kami.
- E2E-проверка карточек теперь фиксирует наличие ссылок на студию и личный сайт и отсутствие
  закрытых проектов.

## [0.3.2] - 2026-08-25

### Fixed

- `--webpack` в `dev`/`build` — превентивный фикс hydration-бага Turbopack+Emotion (Chakra
  `ChakraProvider` + `next-themes` `ThemeProvider`), см.
  `.claude/docs/nextjs16-turbopack-default-emotion-hydration.md`

## [0.3.1] - 2026-08-25

### Fixed

- Touch target для текстовой ссылки «Конфиденциальность» в футере (WCAG 2.5.5) — `TouchLink` из `@letar/ui`

## [0.1.0] - 2026-04-04

### Added

- Базовая структура лендинга
