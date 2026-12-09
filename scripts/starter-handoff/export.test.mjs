import { afterEach, expect, test } from 'bun:test'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative } from 'node:path'
import { exportHandoff } from './export.mjs'
import { planHandoff } from './report.mjs'

const temporary = []
afterEach(() => {
  for (const directory of temporary.splice(0)) {
    if (/^export-test-[a-z0-9]+$/i.test(relative(tmpdir(), directory))) {
      rmSync(directory, { force: true, recursive: true })
    }
  }
})

function fixture() {
  const tmp = mkdtempSync(join(tmpdir(), 'export-test-'))
  temporary.push(tmp)
  const directory = join(tmp, 'source')
  mkdirSync(directory)
  const output = join(tmp, 'customer-project')
  function put(path, content) {
    const file = join(directory, path)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, content)
  }
  put('apps/web/package.json', '{"name":"@fixture/web","dependencies":{"@fixture/core":"workspace:*","pg":"8.0.0"}}')
  put('apps/web/.env.example', 'DATABASE_URL=never-copy-value\n')
  put('apps/web/.env.local', 'REAL_CREDENTIAL=never-copy-value\n')
  put('apps/web/AGENTS.local.md', 'never-copy-value')
  put('apps/web/.agents/skills/private/SKILL.md', 'never-copy-value')
  put('apps/web/backup.sql', 'never-copy-value')
  put('apps/web/uploads/avatar.png', 'never-copy-value')
  put('apps/web/LICENSE', 'Текст лицензии')
  put('apps/web/prisma/migrations/initial/migration.sql', 'CREATE TABLE sample (id int);')
  put('apps/web/src/page.ts', "import '@fixture/core'\nvoid process.env.DATABASE_URL\n")
  put('libs/core/package.json', '{"name":"@fixture/core"}')
  put('libs/core/src/index.ts', 'export const id = 1\n')
  const git = (...args) => execFileSync('git', args, { cwd: directory, encoding: 'utf8' }).trim()
  git('init', '-q')
  git('add', '--', 'apps/web', 'libs/core')
  git(
    '-c',
    'user.name=Handoff Fixture',
    '-c',
    'user.email=fixture@example.invalid',
    '-c',
    'commit.gpgSign=false',
    'commit',
    '-qm',
    'Fixture',
  )
  const graph = {
    nodes: { web: { type: 'app', data: { root: 'apps/web' } }, core: { type: 'lib', data: { root: 'libs/core' } } },
    dependencies: { web: [{ source: 'web', target: 'core' }] },
  }
  const options = { directory, graph, project: 'web' }
  const approved = planHandoff(options)
  const lock = (stage) => writeFileSync(join(stage, 'bun.lock'), 'fixture: реальная установка проверяется отдельно\n')
  return { ...options, tmp, output, approved, lock, include: ['web', 'core'], put, commit: git('rev-parse', 'HEAD') }
}

test('экспорт закрепляет исходную ревизию, сохраняет SQL и лицензии и очищает окружение', async () => {
  const options = fixture()
  expect(await exportHandoff(options)).toBe(options.output)
  const load = (path) => readFileSync(join(options.output, path), 'utf8')
  const manifest = JSON.parse(load('handoff.json'))
  expect(manifest.status).toBe('prepared')
  expect(manifest.verified).toBe(false)
  expect(manifest.source.map(({ revision }) => revision)).toEqual([options.commit, options.commit])
  expect(manifest.files.find(({ path }) => path.endsWith('src/page.ts'))?.sourceSha256).toMatch(/^[a-f0-9]{64}$/)
  expect(load('.env.example')).toBe('DATABASE_URL=\n')
  expect(load('apps/web/LICENSE')).toBe('Текст лицензии')
  expect(load('apps/web/prisma/migrations/initial/migration.sql')).toMatch(/CREATE TABLE/)
  expect(load('.agents/skills/end-session/SKILL.md')).toContain('name: end-session')
  expect(load('.claude/skills/end-session/SKILL.md')).toBe(load('.agents/skills/end-session/SKILL.md'))
  expect(load('CLAUDE.md')).toBe('@AGENTS.md\n')
  expect(JSON.parse(load('package.json')).workspaces).toEqual(['apps/web', 'libs/core'])
  expect(JSON.parse(load('apps/web/package.json')).dependencies['@fixture/core']).toBe('workspace:*')
  for (
    const path of [
      '.git',
      'apps/web/.env.local',
      'apps/web/.env.example',
      'apps/web/AGENTS.local.md',
      'apps/web/.agents',
      'apps/web/uploads',
      'apps/web/backup.sql',
    ]
  ) {
    expect(existsSync(join(options.output, path))).toBe(false)
  }
  expect(readdirSync(options.tmp).sort()).toEqual(['customer-project', 'source'])
  await expect(exportHandoff(options)).rejects.toThrow('уже существует')
})

test('сбой установки не публикует каталог и освобождает резервацию', async () => {
  const options = fixture()
  await expect(exportHandoff({
    ...options,
    lock() {
      throw new Error('недоступный пакет')
    },
  })).rejects.toThrow('недоступный пакет')
  expect(readdirSync(options.tmp)).toEqual(['source'])
  await expect(exportHandoff({ ...options, include: ['web'] })).rejects.toThrow('--include')
  expect(readdirSync(options.tmp)).toEqual(['source'])
})

test('изменённый или блокирующий отчёт останавливает экспорт', async () => {
  const options = fixture()
  await expect(exportHandoff({ ...options, approved: { ...options.approved, project: 'another' } })).rejects.toThrow(
    'свежий план',
  )
  options.put('apps/web/src/page.ts', "import '../../../outside.ts'\n")
  await expect(exportHandoff(options)).rejects.toThrow('есть блокеры')
  expect(readdirSync(options.tmp)).toEqual(['source'])
})
