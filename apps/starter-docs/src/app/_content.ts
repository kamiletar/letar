export const starterVersion = '0.5.8'

export const updateStarter = `bun run update-starter ${starterVersion}`
export const updateStarterFallback =
  `bun x --package @letar/nx@${starterVersion} letar-update-starter ${starterVersion}`
export const runCommand = 'bun run dev'
export const setupGames = 'cd my-games\nbun run setup:games\nbun run dev'

export const createStableApp = `npx --yes create-letar@${starterVersion} my-app`
export const createGames = `npx --yes create-letar@${starterVersion} my-games --example games`
export const installOptionalSkill = 'bun run nx g @letar/nx:skills --skill=e2e-test-writer --no-interactive'

export const baseSkills = [
  { label: 'Планирование и работа с репозиторием', names: ['idea-to-roadmap', 'repo', 'task-handoff', 'end-session'] },
  { label: 'Приложения и библиотеки', names: ['new-app', 'new-lib', 'project-skill'] },
  {
    label: 'Стек приложения',
    names: ['nextjs-expert', 'nx-monorepo', 'chakra-theming', 'zenstack', 'better-auth', 'forms'],
  },
  { label: 'Покрытие тестами', names: ['test-coverage-analyzer'] },
  { label: 'Обновления', names: ['update-deps', 'update-starter'] },
  { label: 'Локальная расшифровка записей', names: ['transcribe-call'] },
]

export const optionalSkills = [
  { label: 'Тестирование и безопасность', names: ['e2e-test-writer', 'auth-policy-validator', 'security-auditor'] },
  {
    label: 'Возможности приложения',
    names: ['tanstack-query', 'i18n-multilingual', 'image-optimization', 'pwa-offline', 'ecommerce-patterns'],
  },
  {
    label: 'Лендинги и интерфейсы',
    names: ['marketing-copy', 'offer-strategy', 'art-direction', 'landing-page-design', 'mobile-ui', 'ui-ux-audit'],
  },
  { label: 'Индексация', names: ['search-indexing-check'] },
]

export const siteOrigin = 'https://starter.letar.best'
export const quickstartPath = '/docs/quickstart'
export const quickstartMarkdownPath = `${quickstartPath}.md`

export const verificationCommands = `bun run generate
bun run check
bun run build`

export const docs = [
  {
    slug: 'quickstart',
    label: 'Быстрый старт',
    description: 'Создайте проект одной командой и дайте агенту первое задание.',
  },
  {
    slug: 'idea-to-roadmap',
    label: 'От идеи до первой задачи',
    description: 'Обсудите идею с Codex и ведите дорожную карту по одной задаче за раз.',
  },
  {
    slug: 'codex-lessons',
    label: 'Задания для Codex',
    description: 'После первой правки настройте стиль, добавьте форму или сделайте список записей.',
  },
  {
    slug: 'project',
    label: 'Устройство проекта',
    description: 'Разберитесь, как устроен репозиторий и где агент находит команды.',
  },
  {
    slug: 'agents',
    label: 'Навыки и командная работа',
    description: 'Посмотрите список базовых навыков, подключите дополнительные и настройте навыки проектов.',
  },
  {
    slug: 'vps',
    label: 'Превью и выпуск на VPS',
    description: 'Откройте закрытое превью через SSH, затем выпустите подтверждённый коммит на свой домен.',
  },
  {
    slug: 'handoff',
    label: 'Передача приложения клиенту',
    description: 'Подготовьте код, PostgreSQL, файлы и доступы к самостоятельной работе на VPS владельца.',
  },
  {
    slug: 'game-example',
    label: 'Пример с играми',
    description: 'Посмотрите, как в одном учебном проекте работают PostgreSQL, права и формы.',
  },
  {
    slug: 'tutorial',
    label: 'Учебное изменение',
    description: 'Проведите новое поле от схемы базы данных до редактора игры.',
  },
  {
    slug: 'updates',
    label: 'Обновление',
    description: 'Примените миграции Nx и проверьте, как сохраняются ваши правки.',
  },
] as const

export const guideGroups = [
  { label: 'Первые шаги', slugs: ['quickstart', 'game-example', 'tutorial'] },
  { label: 'Свой проект и ИИ', slugs: ['idea-to-roadmap', 'codex-lessons', 'agents'] },
  { label: 'Публикация и передача', slugs: ['vps', 'handoff'] },
  { label: 'Устройство и обновление', slugs: ['project', 'updates'] },
] as const satisfies readonly { label: string; slugs: readonly (typeof docs)[number]['slug'][] }[]

type DocSlug = (typeof docs)[number]['slug']

const tutorialEnd = { href: '/docs', label: 'Выбрать другое руководство' }
const nextGuides = {
  quickstart: { href: '/docs/game-example', label: 'Открыть библиотеку игр' },
  'game-example': { href: '/docs/tutorial', label: 'Добавить поле в форму игры' },
  tutorial: tutorialEnd,
  'idea-to-roadmap': { href: '/docs/codex-lessons', label: 'Выбрать задание для Codex' },
  'codex-lessons': { href: '/docs/agents', label: 'Открыть руководство по навыкам' },
  agents: tutorialEnd,
  vps: { href: '/docs/handoff', label: 'Подготовить передачу приложения' },
  handoff: tutorialEnd,
  project: { href: '/docs/updates', label: 'Посмотреть, как обновлять стартер' },
  updates: tutorialEnd,
} satisfies Record<DocSlug, { href: string; label: string }>

export function getNextGuide(slug: DocSlug) {
  const next = nextGuides[slug]
  return next && docs.some((doc) => next.href === `/docs/${doc.slug}`) ? next : tutorialEnd
}
