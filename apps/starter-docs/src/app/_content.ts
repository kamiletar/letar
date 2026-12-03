export const setupCommands = `bun install --frozen-lockfile
bun run setup
bun run db:up
bun run generate
bun run db:migrate
bun run db:seed
bun run dev`

export const packPowerShell = `nx run-many -t build:npm --projects=create-letar,letar-nx
New-Item -ItemType Directory -Force .claude/artifacts/starter | Out-Null
npm pack ./libs/create-letar/dist --pack-destination .claude/artifacts/starter
npm pack ./libs/nx-starter/dist --pack-destination .claude/artifacts/starter
$artifacts = (Resolve-Path .claude/artifacts/starter).Path
Set-Location $env:TEMP
bunx --package "$artifacts/create-letar-0.2.0.tgz" create-letar my-games --plugin-tarball "$artifacts/letar-nx-0.2.0.tgz"
Set-Location my-games`

export const packBash = `nx run-many -t build:npm --projects=create-letar,letar-nx
mkdir -p .claude/artifacts/starter
npm pack ./libs/create-letar/dist --pack-destination .claude/artifacts/starter
npm pack ./libs/nx-starter/dist --pack-destination .claude/artifacts/starter
artifacts="$(cd .claude/artifacts/starter && pwd)"
cd "\${TMPDIR:-/tmp}"
bunx --package "$artifacts/create-letar-0.2.0.tgz" create-letar my-games --plugin-tarball "$artifacts/letar-nx-0.2.0.tgz"
cd my-games`

export const verificationCommands = `bun run generate
bun run format:check
bun run lint
bun run typecheck
bun run test
bun run build`

export const docs = [
  { slug: 'quickstart', label: 'Быстрый старт', description: 'Соберите пакеты и запустите библиотеку игр локально.' },
  {
    slug: 'project',
    label: 'Устройство проекта',
    description: 'Разберитесь, где живут страницы, модели, формы и бизнес-правила.',
  },
  {
    slug: 'tutorial',
    label: 'Первое изменение',
    description: 'Проведите новое поле от схемы базы данных до редактора игры.',
  },
  {
    slug: 'updates',
    label: 'Обновление',
    description: 'Примените миграции Nx и проверьте, как сохраняются ваши правки.',
  },
] as const
