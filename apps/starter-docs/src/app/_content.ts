export const starterVersion = '0.3.0'
export const runCommand = 'bun run dev'
export const setupGames = 'bun run setup:games\nbun run dev'

const createFromArchives =
  `bunx --package "$artifacts/create-letar-${starterVersion}.tgz" create-letar <project> --plugin-tarball "$artifacts/letar-nx-${starterVersion}.tgz"`
const createApp = createFromArchives.replace('<project>', 'my-app')
export const createGames = createFromArchives.replace('<project>', 'my-games --example games')

export const packPowerShell = `nx run-many -t build:npm --projects=create-letar,letar-nx
New-Item -ItemType Directory -Force .claude/artifacts/starter | Out-Null
npm pack ./libs/create-letar/dist --pack-destination .claude/artifacts/starter
npm pack ./libs/nx-starter/dist --pack-destination .claude/artifacts/starter
$artifacts = (Resolve-Path .claude/artifacts/starter).Path
Set-Location $env:TEMP
${createApp}
Set-Location my-app`

export const packBash = `nx run-many -t build:npm --projects=create-letar,letar-nx
mkdir -p .claude/artifacts/starter
npm pack ./libs/create-letar/dist --pack-destination .claude/artifacts/starter
npm pack ./libs/nx-starter/dist --pack-destination .claude/artifacts/starter
artifacts="$(cd .claude/artifacts/starter && pwd)"
cd "\${TMPDIR:-/tmp}"
${createApp}
cd my-app`

export const verificationCommands = `bun run generate
bun run check
bun run build`

export const docs = [
  { slug: 'quickstart', label: 'Быстрый старт', description: 'Создайте свой проект из локальной сборки стартера.' },
  {
    slug: 'project',
    label: 'Устройство проекта',
    description: 'Разберитесь, как устроен репозиторий и где агент находит команды.',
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
