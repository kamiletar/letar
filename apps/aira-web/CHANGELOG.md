# Changelog — aira-web

## 0.3.11 — 2026-12-31

- Превью Telegram сохраняет язык ссылки независимо от настроек робота. Выбор языка для посетителей не изменился.

## [0.3.10] - 2026-09-24

### Fixed

- Реестр кеша Emotion (`EmotionRegistry` из `@letar/chakra-provider/next`) в корневом провайдере: стили SSR уходят в поток через `useServerInsertedHTML`, а не инлайн-`<style>` перед элементами. Инлайн-стиль позднего потокового сегмента ломал гидратацию (плавающая ошибка React #418).

## [0.3.9] - 2026-09-02

### Fixed

- **`robots.ts` не закрывал индексацию на staging** (PLAN-INFRA.md §33 Часть A) — `BASE_URL`
  резолвился локальным `NEXT_PUBLIC_SITE_URL`, который никогда не был подключён ни в
  `docker-compose.staging.yml`, ни в `.env.staging` → на боевом URL-фоллбэке индексация всегда
  разрешалась, в том числе на `aira-web-stage.s3.letar.best`. Переведено на `@letar/seo`
  (`getBaseUrl`/`isProductionDomain`, конвенция `NEXT_PUBLIC_BASE_URL` вместо `NEXT_PUBLIC_SITE_URL`),
  `robots.ts` теперь закрывает индексацию целиком вне боевого домена — как у `aboi`.
  `NEXT_PUBLIC_BASE_URL` заведён в `.env.staging.enc` (`aira-web-stage.s3.letar.best`) и
  переименован в `.env.docker.enc` (было `NEXT_PUBLIC_SITE_URL`).

## [0.3.8] - 2026-09-02

### Added

- `public/llms.txt` — карта публичных разделов для LLM-агентов (llmstxt.org), см.
  [.claude/docs/llms-txt-pattern.md](../../.claude/docs/llms-txt-pattern.md).

## [0.3.7] — 2026-08-25

### Fixed

- GlitchTip AIRA-WEB-1: `ContextError: useContext returned 'undefined'` при клике на переключатель
  языка (в т.ч. на уже активной локали). Причина — `next dev`/`next build` без `--webpack`
  наследовались от `@nx/next` как Turbopack по умолчанию (Next.js 16), что в сочетании с Chakra v3
  `ChakraProvider` + `next-themes` `ColorModeProvider` даёт hydration mismatch при клиентской
  навигации и краш свежепримонтированного поддерева. Тот же класс бага уже закрыт на
  auth-hub/mandala/dashboard/driving-school/animatrona-tracker — фикс тем же паттерном:
  `next build --webpack` / `next dev --webpack` в `project.json`. Добавлен регрессионный e2e-тест
  `locale-switcher.spec.ts`.

## [0.3.6] — 2026-08-25

### Changed

- `TouchLink` из `@letar/ui` теперь принимает опциональный проп `linkComponent` (по умолчанию
  `next/link`) — можно передать locale-aware `Link` из `@/i18n/navigation`. Точечные фиксы из
  v0.3.5 (`minH="2.75rem" alignItems="center"` руками на `<Link asChild>` в `privacy/page.tsx` и
  `footer.tsx`) заменены на `<TouchLink href={...} linkComponent={Link}>` — убрано дублирование
  логики между приложениями.

## [0.3.5] — 2026-08-25

### Fixed

- Touch target (WCAG 2.5.5): ссылка «← Aira» на `/privacy` и ссылка «Privacy» в футере были
  ниже 44px по высоте. `TouchLink` из `@letar/ui` заменить нельзя — он жёстко использует
  `next/link`, а aira-web роутит через locale-aware `Link` из `@/i18n/navigation`
  (`createNavigation` next-intl). Решение по образцу mandala/archetest: `minH="2.75rem"
  alignItems="center"` прямо на `<Link asChild>` (Chakra Link), без импорта TouchLink.

## [0.3.4] — 2026-08-25

### Fixed

- `CookieBanner` в `[locale]/layout.tsx` рендерился сиблингом после `</Providers>`, а не
  потомком — Chakra-компоненты внутри баннера падали `ContextError` вне дерева
  `RootChakraProvider`, как только эффект выставлял `shown = true`. Перенесён внутрь
  `<Providers>`/`<NextIntlClientProvider>`.

## [0.3.3] — 2026-08-21

### Fixed

- `config.matcher` в `proxy.ts` заменён с вызова `buildIntlMatcher()` на литерал массива — Next.js
  статически парсит `config.matcher` через AST на build-time без исполнения модуля, вызов функции
  ломал `next build`.

## [0.3.1] — 2026-07-30

### Изменено

- Проработана архитектура браузерного демо Aira — `PLAN.md`, Фаза 2. Кода нет: ждём
  Milestone 14 в репозитории `kamiletar/aira` (npm-пакет `aira-wasm`)
- Решения владельца: демо — отдельное приложение `aira-try` на поддомене (порт 3031),
  интерфейс на React/Chakra вместо egui, движок десктопа Tauri v2, граница репозиториев
  «Rust в aira, React в letar»
- `PLAN.md` вычищен от устаревших пунктов: лендинг, навигация и SEO давно сделаны —
  перенесены в `PLAN_COMPLETED.md` задним числом

## [0.1.0] — 2026-04-10

### Добавлено

- Инициализация приложения Next.js 16 + Chakra UI v3
- Тема: brand teal, accent purple с dark mode
- MDX поддержка
- Umami аналитика
- Главная страница-заглушка
