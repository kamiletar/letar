import { runThemeCheckCli } from '@letar/theme-check'
import { resolve } from 'node:path'

// Сгенерировано `nx g @letar/generators:theme-check-integrate`. Общая логика правил (HEX/rgb/hsl,
// сырая тень, transition/transitionDuration, scale() вне шкалы темы) — в @letar/theme-check, см.
// её README за полным списком опций и .claude/docs/theme-hardcode-gate-coverage.md за историей.

const projectRoot = resolve(import.meta.dirname, '..')

// Список подобран автодетектом каталогов на момент подключения. Если позже заведёте новый каталог
// того же назначения (ещё один PDF-рендер, ещё один generated), впишите имя сюда вручную —
// повторный запуск генератора не перезаписывает существующий скрипт.
const ignoredDirectories = new Set(['generated'])

// Значения, которые НЕ являются нарушением, но совпадают с regex гейта — заполняется вручную по
// мере первых прогонов. Три задокументированных класса легитимных исключений (образцы — уже
// подключённые apps/domwellbes, apps/studio, apps/aboi):
//   1. Metadata Next.js (themeColor/background_color) — literal вне доступа к CSS-переменным темы.
//   2. Рендер через next/og ImageResponse (satori) или без Chakra-провайдеров (см.
//      .claude/docs/nextjs-root-notfound-no-root-layout.md) — тоже без доступа к теме.
//   3. Одноразовый декоративный эффект (magic-number градиент/тень), не образующий шкалу и не
//      переиспользуемый — токенизировать нечего.
// Каждая находка вне этих трёх классов — вероятно настоящий баг (см. итоги подключения к aboi:
// один такой случай оказался небрежной копипастой мимо Chakra-пропа и был исправлен, а не
// занесён сюда).
const allowedMatches = new Map([
  // Начальное значение учебного поля ColorPicker хранится как конкретный цвет.
  ['src/app/demo/specialized/page.tsx', new Set(['#059669'])],
  // Рамка вокруг iframe снаружи Chakra использует токен Fumadocs и запасной цвет для отсутствующего токена.
  ['src/components/demo-container.tsx', new Set(['#e2e8f0'])],
])

await runThemeCheckCli({
  projectRoot,
  sourceDirName: 'src',
  ignoredDirectories,
  // Приложение не имеет src/theme/ на момент подключения гейта — ни один файл не
  // освобождён от общих правил. Если позже заведёте отдельный каталог темы, впишите его сюда
  // вручную (см. apps/domwellbes/scripts/check-theme-hardcodes.mjs как образец).
  themePrefix: 'src/theme/',
  allowedMatches,
})
