import { afterEach, beforeEach, expect, test } from 'bun:test'
import { execFileSync, spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const checker = 'scripts/check-public-domains.mjs'
const hook = 'scripts/hooks/pre-commit-public-domains.sh'
const absent = '1234567890abcdef1234567890abcdef12345678'
const file = 'путь с пробелами.md'
const env = { ...process.env, GIT_SKIP_PUBLIC_DOMAINS: '' }
for (const key of ['GIT_DIR', 'GIT_INDEX_FILE', 'GIT_WORK_TREE', 'GIT_COMMON_DIR', 'GIT_OBJECT_DIRECTORY']) {
  delete env[key]
}

let root
const git = (...args) => execFileSync('git', args, { cwd: root, env, encoding: 'utf8' }).trim()
const entry = (mode, name) => git('update-index', '--add', '--cacheinfo', mode, absent, name)
const stage = (text) => {
  writeFileSync(join(root, file), text)
  git('add', '--', file)
}

function run(...args) {
  const result = spawnSync(args[0], args.slice(1), { cwd: root, env, encoding: 'utf8' })
  if (result.error) { throw result.error }
  return { code: result.status, out: result.stdout + result.stderr }
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'public-domains-'))
  git('init', '--quiet', '--object-format=sha1')
  git('config', 'core.hooksPath', '.git/empty-hooks')
  for (const dir of ['scripts/hooks', 'scripts/lib', 'scripts/data']) {
    mkdirSync(join(root, dir), { recursive: true })
  }
  for (const path of [checker, hook, 'scripts/lib/repo-root.mjs']) {
    copyFileSync(join(import.meta.dir, '..', path), join(root, path))
  }
  writeFileSync(join(root, 'scripts/data/public-domains-allowlist.txt'), '')
  execFileSync('node', [checker, '--add', 'private.invalid'], { cwd: root, env })
})

afterEach(() => {
  rmSync(root, { recursive: true, force: true })
})

test('gitlink без объекта в родителе не считается файлом и не вызывает fatal', () => {
  entry('160000', 'apps/sub')
  for (const args of [[], ['--staged']]) {
    const result = run('node', checker, ...args)
    expect(result.code).toBe(0)
    expect(result.out).not.toContain('fatal')
    expect(result.out).toContain('проверено: 0,')
  }
})

test('при наличии gitlink проверяется именно содержимое индекса, в том числе в пути с пробелами', () => {
  entry('160000', 'apps/sub')
  stage('https://private.invalid')
  writeFileSync(join(root, file), 'чистая рабочая копия')
  const result = run('node', checker, '--staged')
  expect(result.code).toBe(1)
  expect(result.out).toContain(file + ':1')
  expect(result.out).not.toContain('fatal')
  expect(run('node', checker).code).toBe(0)
})

test('хук проверяет замену gitlink текстом и пропускает обратную замену', () => {
  const bash = process.platform === 'win32' ? join(git('--exec-path'), '../../../bin/bash.exe') : 'bash'
  const commit = () =>
    git(
      '-c',
      'user.name=Test',
      '-c',
      'user.email=test@example.invalid',
      '-c',
      'commit.gpgsign=false',
      'commit',
      '-qm',
      'test',
    )
  entry('160000', file)
  commit()
  stage('private.invalid')
  const blocked = run(bash, hook)
  expect(blocked.code).toBe(1)
  expect(blocked.out).toContain(file + ':1')
  commit()
  entry('160000', file)
  const clean = run(bash, hook)
  expect(clean.code).toBe(0)
  expect(clean.out).toContain('проверено: 0,')
  expect(clean.out).not.toContain('fatal')
})

test('ошибка чтения обычного объекта индекса блокирует проверку', () => {
  entry('100644', file)
  const result = run('node', checker, '--staged')
  expect(result.code).not.toBe(0)
  expect(result.out).toContain(file)
  expect(result.out).not.toContain('публичные файлы чисты')
})

test('счётчик учитывает текст, исключая gitlink и бинарные данные', () => {
  entry('160000', 'apps/sub')
  stage('обычный текст')
  writeFileSync(join(root, 'data.bin'), 'private.invalid\0')
  git('add', 'data.bin')
  const result = run('node', checker, '--staged')
  expect(result.code).toBe(0)
  expect(result.out).toContain('проверено: 1,')
})

test('симлинк проверяется по тексту ссылки в Git без перехода к цели', () => {
  const oid = execFileSync('git', ['hash-object', '-w', '--stdin'], {
    cwd: root,
    env,
    input: 'private.invalid',
    encoding: 'utf8',
  }).trim()
  git('update-index', '--add', '--cacheinfo', '120000', oid, file)
  for (const args of [[], ['--staged']]) {
    const result = run('node', checker, ...args)
    expect(result.code).toBe(1)
    expect(result.out).toContain(file + ':1')
  }
})
