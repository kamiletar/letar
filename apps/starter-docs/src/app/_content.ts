export const starterVersion = '0.3.1'
export const runCommand = 'bun run dev'
export const setupGames = 'bun run setup:games\nbun run dev'

const createFromArchives =
  `bun x --package "$PWD/create-letar-${starterVersion}.tgz" create-letar <project> --plugin-tarball "./letar-nx-${starterVersion}.tgz"`
export const createApp = createFromArchives.replace('<project>', 'my-app')
export const createGames = createFromArchives.replace('<project>', 'my-games --example games')

export const firstTask = [
  'Прочитай AGENTS.md в этом проекте.',
  'В apps/web/src/app/page.tsx добавь под заголовком абзац «Готово к первой задаче».',
  'Сохрани заголовок. Ожидаю изменение только в page.tsx.',
  'Выполни bun run check и запусти превью через bun run dev --port=3001.',
  'Верни название проекта, Git SHA, diff, результат проверки и ссылку на превью.',
].join('\n')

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
    slug: 'project',
    label: 'Устройство проекта',
    description: 'Разберитесь, как устроен репозиторий и где агент находит команды.',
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
