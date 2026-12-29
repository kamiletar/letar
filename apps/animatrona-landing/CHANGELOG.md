# Changelog

Все изменения в проекте animatrona-landing документируются в этом файле.

## [0.4.17] - 2026-12-29

- На главной можно сравнить шесть приложений. Загрузки учитывают платформу и файлы релиза. Исправлены версия, навигация, контраст и управление шагами импорта.

## [0.4.16] - 2026-12-29

- На главной странице показаны шесть приложений с их значками и назначением. Обновлены логотип, значки вкладок и изображение для публикации ссылки.

## [0.4.15] - 2026-10-01

### Changed

- `next.config`: в `transpilePackages` добавлен `@letar/chakra-provider` — выравнивание списка с
  импортами и `paths` tsconfig (гейт `transpile-packages`). Дрейф соглашения, сборку не ломал —
  `.claude/docs/transpile-packages-array-presence-not-content.md`.

## [0.4.14] - 2026-09-27

### Fixed

- `tsconfig.json` держал `target: "ES2017"` (наследие исходного `create-next-app`-скаффолда,
  приложение не на общем пресете `tsconfig.next-app.json` — см. `.claude/docs/tsconfig-presets.md`).
  `@letar/format-utils` добавил в `formatKopecks` BigInt-литерал (`100n`), для которого нужен
  `ES2020+` (`TS2737`) — `nx typecheck:tsgo animatrona-landing` падал на
  `libs/format-utils/src/lib/money.ts:58`, хотя приложение не трогало ни эту либу, ни money.ts.
  Поднят до `ES2022` (как `tsconfig.base.json` и все остальные приложения; Next.js для рантайма
  всё равно не смотрит на `target` из tsconfig — только typecheck). Тот же фикс — в
  `kami-key-the-landing` (реальный потребитель), и для сохранения задокументированной
  идентичности четвёрки лендингов на этом старом конфиге — в `letar-landing`/`synth`.

## [0.4.13] - 2026-09-27

### Fixed

- **`ANIMATRONA_SOURCE` в `src/lib/github.ts` указывал на зеркальный `kamiletar/animatrona`**
  (устаревшая схема релизов, снята 2026-09-13) вместо `kamiletar/letar` с `tagPrefix:
  'animatrona-v'` — как уже было сделано для `FOLDER_PLAYER_SOURCE`. Раздел загрузок и changelog
  на главной странице показывали последний релиз мёртвого зеркала (`v0.50.1`, 2026-04-21) вместо
  актуальных сборок из монорепо; после первого релиза по новой схеме (`animatrona-v0.57.0`)
  страница продолжала бы показывать эту же старую версию. Разбор схемы —
  `.claude/docs/electron-monorepo-shared-releases.md`.

## [0.4.12] - 2026-09-27

### Fixed

- `og:image`/`twitter:image` отдавали 404 — `metadata.openGraph.images`/`twitter.images` в `layout.tsx` указывали на несуществующий `/og-image.png`, `metadata.icons.apple` — на несуществующий `/apple-touch-icon.png`. Динамический `opengraph-image.tsx` (Next file convention) уже существовал, но не применялся к корневому layout из-за ручного `images` рядом, а на `/player` вовсе не подхватывался автоматически — страница определяет собственный `openGraph`, и в этом случае конвенция не наследуется без явного `images: ['/opengraph-image']`. Убраны ручные ссылки из `layout.tsx`, добавлен явный `images: ['/opengraph-image']` в `openGraph`/`twitter` страницы `/player`, добавлен `apple-icon.png` (копия `icon.png`, 512×512) — Next сам генерирует `apple-touch-icon`.

## [0.4.11] - 2026-09-24

### Changed

- Корневой провайдер сведён к одной строке: `DarkOnlyChakraProvider` из `@letar/chakra-provider/next` (0.3.0) вместо собственной сборки `EmotionRegistry` + `ColorModeProvider` + `RootChakraProvider`. Поведение прежнее: принудительно тёмная тема, реестр Emotion снаружи.

## [0.4.10] - 2026-09-24

### Changed

- Корневой провайдер переведён на `@letar/chakra-provider` (`ColorModeProvider`/`RootChakraProvider`) вместо своей обвязки `next-themes` + `ChakraProvider` (тема по-прежнему принудительно тёмная). Снаружи — `EmotionRegistry` из `@letar/chakra-provider/next`: стили SSR уходят в поток через `useServerInsertedHTML`, а не инлайн-`<style>` перед элементами. Защита от плавающей ошибки гидратации React #418, если появятся `loading.tsx`/`<Suspense>`.

## [0.4.9] - 2026-09-08

### Changed

- `/player` — страница больше не утверждает, что Hi10P и AC3/DTS/TrueHD «не играются»: плеер
  научился готовить такие файлы сам, докачивая ffmpeg по требованию (Фаза 6 приложения). Блок
  «Чего нет из коробки» заменён на «Старые раздачи — по требованию», обновлены `metadata`,
  строка сравнения с полной Animatrona и заметка под карточками платформ.

### Added

- `DownloadsSection` — необязательный проп `platformRequirements`: список требований в карточке
  платформы переопределяется для продуктов без GPU-транскодирования (у плеера вместо
  «NVIDIA GPU (опционально)» — «Видеокарта не требуется»). Дефолт сохраняет прежний вид главной.

## [0.4.8] - 2026-09-08

### Added

- Страница `/player` — второй продукт семейства Animatrona (плеер аниме из локальной папки,
  `apps/animatrona-folder-player`): отличия от полной Animatrona, поддерживаемые форматы,
  скачивание релизов напрямую из `kamiletar/letar` (без зеркалирования исходников). Ссылка
  «Плеер» в навбаре.
- `src/lib/github.ts` — параметризован под несколько продуктов монорепо: `ReleaseSource
  { owner, repo, tagPrefix }`, `ANIMATRONA_SOURCE`/`FOLDER_PLAYER_SOURCE`, `findWindowsAssets()`
  (различает NSIS-инсталлятор и portable-сборку в одном релизе).
- `DownloadsSection` — необязательные пропы `windowsPortableAsset` (доп. ссылка на portable-сборку)
  и `requirementsNote` (текст под карточками платформ переопределяется для продуктов без
  GPU-транскодирования); дефолты сохраняют прежнее поведение главной страницы.

## [0.4.7] - 2026-09-02

### Added

- `public/llms.txt` — карта публичных разделов для LLM-агентов (llmstxt.org), см.
  [.claude/docs/llms-txt-pattern.md](../../.claude/docs/llms-txt-pattern.md).

## [0.4.4] - 2026-08-25

### Fixed

- Hero-скриншот библиотеки (`_components/hero-section.tsx`) — `next/image` с `priority` заменён
  на `preload`+`fetchPriority="high"`: в Next.js 16 `priority` больше не выставляет
  `fetchpriority="high"` браузеру, LCP-изображение молча теряло приоритет загрузки. Root cause и
  канонический фикс — сессия domwellbes 2026-08-25.

## [0.4.3] - 2026-08-25

### Fixed

- `features-section.tsx` — точка-маркер под деталями фичи (`Box` внутри `Text`) давала `<div>`
  внутри `<p>`, hydration mismatch в консоли на мобильном viewport. Фикс — `Box asChild` с
  вложенным `<span>`

## [0.4.2] - 2026-08-25

### Fixed

- `--webpack` в `dev`/`build` — превентивный фикс hydration-бага Turbopack+Emotion (Chakra
  `ChakraProvider` + `next-themes` `ThemeProvider`), см.
  `.claude/docs/nextjs16-turbopack-default-emotion-hydration.md`

## [0.4.1] - 2026-08-25

### Fixed

- Touch target для текстовой ссылки «Конфиденциальность» в футере (WCAG 2.5.5) — `TouchLink` из `@letar/ui`

## [0.3.0] - 2026-02-15

### Added

- Инстант-ревалидация кэша (REVALIDATE_SECRET)
- Яндекс Метрика интеграция
- Улучшение SEO

### Fixed

- Адаптивная сетка Features и Tech Stack

## [0.2.0] - 2026-01-09

### Добавлено

- **Mobile Menu**: Drawer навигация для мобильных устройств с плавной анимацией
- **Active Section Indicator**: Индикатор активной секции в навбаре через Intersection Observer
- **Smart Download Button**: Автоопределение платформы пользователя (Windows/macOS/Linux)
- **Animated Counters**: Анимированные счётчики статистики в Hero секции
- **Typing Effect**: Эффект печатающего текста для подзаголовка
- **Aurora Gradient**: Анимированный градиентный фон с движущимися blob-ами
- **FAQ Section**: Новая секция с часто задаваемыми вопросами (Accordion)
- **Tech Stack Section**: Секция с иконками используемых технологий
- **Skip Link**: Ссылка для пропуска к основному контенту (accessibility)

### Изменено

- Иконки платформ заменены с эмодзи на SVG (Font Awesome 6)
- Features секция получила stagger-анимации и gradient border для главной фичи
- Hero секция переработана с поддержкой реальных скриншотов
- Улучшена accessibility (skip link, контраст текста)

### Исправлено

- Типизация Framer Motion transition.ease
- Ref типы для animated counters
- Server/Client component separation для event handlers

## [0.1.0] - 2026-01-08

### Добавлено

- Первоначальная версия лендинга
- Hero секция с информацией о приложении
- Features секция с описанием возможностей
- Downloads секция с ссылками на релизы
- Docs секция со ссылками на документацию
- Changelog секция с историей релизов
- Footer с ссылками
- Glassmorphism эффекты
- Интеграция с GitHub API для получения релизов
