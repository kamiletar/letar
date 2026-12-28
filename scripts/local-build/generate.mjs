// Выполняется после создания ссылок на библиотеки, внутри RUN --network=none.
import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'

export function generate(name, project, run) {
  const cwd = 'apps/' + name
  if (['studio', 'driving-school', 'domwellbes'].includes(name)) {
    mkdirSync('node_modules/xlsx', { recursive: true })
    execFileSync('tar', ['-xzf', 'xlsx.tgz', '-C', 'node_modules/xlsx', '--strip-components=1'])
    unlinkSync('xlsx.tgz')
  }
  process.env.AUTH_ENCRYPTION_KEY = randomBytes(32).toString('hex')
  process.env.BETTER_AUTH_SECRET = randomBytes(32).toString('hex')
  process.env.DATABASE_URL = 'postgresql://test:test@127.0.0.1:1/test'
  process.env.CHECKPOINT_DISABLE = '1'
  process.env.PRISMA_GENERATE_SKIP_AUTOINSTALL = 'true'
  if (readFileSync(cwd + '/schema.zmodel', 'utf8').includes('zenstack-form-plugin')) {
    execFileSync('tsc', ['-p', 'libs/zenstack-form-plugin/tsconfig.lib.json'], { stdio: 'inherit' })
  }
  run('zenstack', ['generate'])
  run('prisma', ['generate'])
  // Не запускаем произвольные shell-команды из project.json.
  for (const cmd of project.targets['zenstack:generate']?.options?.commands?.slice(2) ?? []) {
    if (name === 'driving-school' && cmd.includes('../../libs/driving-school-db/src/generated/prisma/index.ts')) {
      writeFileSync('libs/driving-school-db/src/generated/prisma/index.ts', "export * from './client'\n")
      continue
    }
    if (cmd === 'node scripts/write-prisma-index.mjs') {
      run('node', ['scripts/write-prisma-index.mjs'])
      continue
    }
    const match = cmd.replaceAll('\\', '').match(
      /writeFileSync\('src\/generated\/prisma\/index\.(d\.ts|ts)', 'export \* from '\.\/(browser|client)'/,
    )
    if (!match) { throw Error('Неизвестный шаг генерации Prisma') }
    writeFileSync(cwd + '/src/generated/prisma/index.' + match[1], "export * from './" + match[2] + "'\n")
  }
}
