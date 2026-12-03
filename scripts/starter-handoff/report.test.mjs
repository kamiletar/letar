import { afterEach, expect, test } from 'bun:test'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative } from 'node:path'
import { formatReport, planHandoff } from './report.mjs'

const temporary = []
function sandbox() {
  const directory = mkdtempSync(join(tmpdir(), 'handoff-test-'))
  temporary.push(directory)
  return directory
}

afterEach(() => {
  for (const directory of temporary.splice(0)) {
    if (/^handoff-test-[a-z0-9]+$/i.test(relative(tmpdir(), directory))) {
      rmSync(directory, { force: true, recursive: true })
    }
  }
})

function fixture() {
  const directory = sandbox()
  const gitAt = (cwd, args, input) => execFileSync('git', args, { cwd, input, encoding: 'utf8' }).trim()
  const git = (...args) => gitAt(directory, args)
  const put = (path, body) => {
    const file = join(directory, path)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, typeof body === 'string' ? body : JSON.stringify(body))
  }
  git('init', '-q')
  const nodes = {
    web: { type: 'app', data: { root: 'apps/web' } },
    domain: { type: 'lib', data: { root: 'libs/domain' } },
    core: { type: 'lib', data: { root: 'libs/core' } },
  }
  const edge = (source, target) => ({ source, target, type: 'static' })
  const graph = { nodes, dependencies: { web: [edge('web', 'domain')], domain: [], core: [] } }
  put('apps/web/package.json', {
    name: '@fixture/web',
    private: true,
    dependencies: { '@fixture/domain': 'workspace:*', pg: '^8.0.0', resend: '^6.0.0' },
  })
  put(
    'apps/web/src/index.ts',
    `import '@fixture/domain'
void process.env.DATABASE_URL
void process.env['NEXT_PUBLIC_BRAND']
const { SMTP_HOST: host } = process.env
void process.env[selected]
void import(adapter)
void fetch('https://api.example.invalid/?token=do-not-disclose')
writeFile('uploads/fixtures', body)
`,
  )
  put('apps/web/next.config.mjs', 'export const brand = process.env.BUILD_BRAND\n')
  put('apps/web/prisma/migrations/initial/migration.sql', 'CREATE TABLE sample (id int);')
  put('apps/web/.env.example', 'PROVIDER_TOKEN=do-not-disclose\n')
  put('apps/web/.env.local', 'PRIVATE_ENV=do-not-disclose\n')
  put('libs/domain/package.json', { name: '@fixture/domain', dependencies: { '@fixture/core': 'workspace:*' } })
  put('libs/core/package.json', { name: '@fixture/core', license: 'MIT' })
  put('libs/core/src/index.ts', 'export const id = 1\n')
  git('add', '--', 'apps/web', 'libs/domain', 'libs/core')
  return {
    directory,
    git,
    put,
    graph,
    run: (allowedPrivate) => planHandoff({ directory, graph, project: 'web', allowedPrivate }),
  }
}

test('транзитивные пакеты, фазы env, миграции, медиа и адаптеры без значений конфигурации', () => {
  const { run, git } = fixture()
  const before = git('status', '--porcelain')
  const report = run()
  expect(report.status).toBe('review')
  expect(report.workspace.map(({ name }) => name)).toEqual(['web', 'domain', 'core'])
  expect(report.workspace[0].files).toContain('apps/web/src/index.ts')
  expect(report.workspace[2].license).toBe('MIT')
  expect(report.npmDependencies).toContainEqual({
    project: 'web',
    name: 'pg',
    kind: 'dependencies',
    source: 'npm',
    version: '^8.0.0',
  })
  expect(report.env.map(({ name, phase }) => [name, phase])).toEqual([
    ['PROVIDER_TOKEN', 'example'],
    ['BUILD_BRAND', 'build'],
    ['DATABASE_URL', 'runtime'],
    ['NEXT_PUBLIC_BRAND', 'build'],
    ['SMTP_HOST', 'runtime'],
  ])
  expect(report.migrations).toContainEqual({ project: 'web', path: 'apps/web/prisma/migrations/initial/migration.sql' })
  expect(report.media[0].directory).toBe('uploads/fixtures')
  expect(report.services.map(({ type }) => type)).toEqual(['postgresql', 'email', 'external-http'])
  expect(report.issues.map(({ code }) => code)).toEqual(['dynamic-env', 'dynamic-import'])
  expect(JSON.stringify(report) + formatReport(report)).not.toMatch(/do-not-disclose|PRIVATE_ENV|api\.example\.invalid/)
  expect(git('status', '--porcelain')).toBe(before)
})

test('неоткрытый submodule, закрытая ссылка npm и импорт за пределами проекта блокируют перенос', () => {
  const { run, git, graph, put } = fixture()
  git('update-index', '--add', '--cacheinfo', '160000,' + '1'.repeat(40) + ',libs/restricted')
  graph.nodes.restricted = { type: 'lib', data: { root: 'libs/restricted' } }
  graph.dependencies.web.push({ source: 'web', target: 'restricted', type: 'static' })
  put('apps/web/package.json', {
    name: '@fixture/web',
    dependencies: {
      '@fixture/restricted': 'workspace:*',
      api: 'https://user:do-not-disclose@registry.example.invalid/archive',
    },
  })
  put('apps/web/src/index.ts', "import '../../../../outside.ts'\n")
  const report = run()
  expect(report.status).toBe('blocked')
  expect(report.workspace.find(({ name }) => name === 'restricted')).toMatchObject({
    access: 'permission-required',
    files: [],
  })
  expect(report.issues.map(({ code }) => code)).toEqual(expect.arrayContaining([
    'workspace-dependency',
    'custom-dependency',
    'outside-import',
    'private-source',
  ]))
  expect(JSON.stringify(report)).not.toMatch(/do-not-disclose|outside\.ts|registry\.example\.invalid/)
  expect(run(['libs/restricted']).workspace.find(({ name }) => name === 'restricted')?.access).toBe('source-missing')
  expect(() => run(['../secret'])).toThrow('--allow-private')
})

test('файл из индекса за junction или symlink не читается', () => {
  const { directory, git, run } = fixture()
  const outside = sandbox()
  writeFileSync(join(outside, 'outside.ts'), 'void process.env.OUTSIDE_SENTINEL\n')
  symlinkSync(outside, join(directory, 'apps/web/external'), process.platform === 'win32' ? 'junction' : 'dir')
  const blob = git('hash-object', '-w', 'apps/web/src/index.ts')
  git('update-index', '--add', '--cacheinfo', `100644,${blob},apps/web/external/outside.ts`)
  const report = run()
  expect(report.issues).toContainEqual(expect.objectContaining({
    code: 'source-unavailable',
    path: 'apps/web/external/outside.ts',
  }))
  expect(JSON.stringify(report)).not.toContain('OUTSIDE_SENTINEL')
})

test('разрешение действует только для явно указанного закрытого submodule', () => {
  const { directory, run, git, graph, put } = fixture()
  for (const name of ['shared-private', 'other-private']) {
    const root = `libs/${name}`
    put(root + '/package.json', { name: '@fixture/' + name })
    put(root + '/src/index.ts', `void process.env.${name === 'shared-private' ? 'SHARED_PRIVATE' : 'OTHER_PRIVATE'}\n`)
    const worktree = join(directory, root)
    const nested = (...args) => execFileSync('git', args, { cwd: worktree, encoding: 'utf8' }).trim()
    nested('init', '-q')
    nested('add', '--', 'package.json', 'src/index.ts')
    nested(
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
    git('update-index', '--add', '--cacheinfo', `160000,${nested('rev-parse', 'HEAD')},${root}`)
    graph.nodes[name] = { type: 'lib', data: { root } }
    graph.dependencies.web.push({ source: 'web', target: name, type: 'static' })
  }
  const report = run(['libs/shared-private'])
  expect(report.workspace.find(({ name }) => name === 'shared-private')).toMatchObject({
    access: 'allowed',
    files: ['libs/shared-private/package.json', 'libs/shared-private/src/index.ts'],
  })
  expect(report.workspace.find(({ name }) => name === 'other-private')).toMatchObject({
    access: 'permission-required',
    files: [],
  })
  expect(report.env.map(({ name }) => name)).toContain('SHARED_PRIVATE')
  expect(report.env.map(({ name }) => name)).not.toContain('OTHER_PRIVATE')
})
