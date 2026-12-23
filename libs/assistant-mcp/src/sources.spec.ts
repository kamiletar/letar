import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, rename, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createSourceReader } from './sources.js'

describe('чтение источников помощника', () => {
  let directory: string
  let root: string

  function git(...args: string[]) {
    return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
  }

  async function put(path: string, content: string | Buffer, tracked = true) {
    const absolute = join(root, path)
    await mkdir(dirname(absolute), { recursive: true })
    await writeFile(absolute, content)
    if (tracked) { git('add', '--', path) }
  }

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'letar-source-test-'))
    root = join(directory, 'repo')
    await mkdir(root)
    git('init', '--quiet', '--template=')
  })

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true })
  })

  it('возвращает русские строки, ограничивает размер и замечает замену содержимого', async () => {
    const path = '.claude/docs/example.md'
    await put(path, ['# Справка', ...Array<string>(130).fill('строка'), ''].join('\r\n'))
    const { readSource } = createSourceReader(root)
    const first = await readSource(path, { from: 2, to: 2 })
    expect(first).toMatchObject({ status: 'ok', source: { path, from: 2, to: 2, text: 'строка', truncated: false } })
    if (first.status !== 'ok') { throw new Error('Фрагмент отсутствует') }
    expect(first.source.sha256).toMatch(/^[a-f0-9]{64}$/)
    expect(await readSource(path)).toMatchObject({ status: 'ok', source: { from: 1, to: 120, truncated: true } })
    expect(await readSource(path, { from: 0 })).toEqual({ status: 'missing' })
    expect(await readSource(path, { from: 132 })).toEqual({ status: 'missing' })
    await put(path, 'текст'.repeat(4000), false)
    expect(await readSource(path, { sha256: first.source.sha256 })).toEqual({ status: 'review' })
    const clipped = await readSource(path)
    expect(clipped).toMatchObject({ status: 'ok', source: { to: 1, truncated: true } })
    if (clipped.status !== 'ok') { throw new Error('Фрагмент отсутствует') }
    expect(Buffer.byteLength(clipped.source.text)).toBe(12 * 1024)
    expect(clipped.source.text).not.toContain('\ufffd')
  })

  it('исключает внеплановые пути, незатреканные данные, gitlink, ключи и двоичные файлы', async () => {
    await put('libs/plain.ts', 'export const value = 1')
    await put('libs/untracked.ts', 'незатреканный файл', false)
    await put('libs/.env.ts', 'скрытый файл')
    await put('libs/secret.ts', 'const API_TOKEN = "synthetic-fixture-value"')
    await put('libs/zero.ts', Buffer.from([65, 0, 65]))
    await put('libs/invalid.ts', Buffer.from([0xc0, 0xaf]))
    await put('libs/large.ts', 'a'.repeat(1024 * 1024 + 1))
    git('update-index', '--add', '--cacheinfo', `160000,${'a'.repeat(40)},libs/private`)
    await put('libs/private/src.ts', 'подмодуль', false)
    const { readSource } = createSourceReader(root)
    for (
      const path of [
        '../repo/libs/plain.ts',
        'C:/repo/libs/plain.ts',
        '//server/share/plain.ts',
        'libs/plain.ts:stream',
        'libs/untracked.ts',
        'libs/.env.ts',
        'libs/private/src.ts',
        'libs/secret.ts',
        'libs/zero.ts',
        'libs/invalid.ts',
        'libs/large.ts',
      ]
    ) {
      expect(await readSource(path)).toEqual({ status: 'missing' })
    }
  })

  it('отклоняет junction или символическую ссылку на месте отслеживаемого каталога', async () => {
    await put('libs/linked/source.ts', 'открытый текст')
    const outside = join(directory, 'outside')
    await rename(join(root, 'libs', 'linked'), outside)
    await writeFile(join(outside, 'source.ts'), 'текст за пределами репозитория')
    await symlink(outside, join(root, 'libs', 'linked'), process.platform === 'win32' ? 'junction' : 'dir')
    expect(await createSourceReader(root).readSource('libs/linked/source.ts')).toEqual({ status: 'missing' })
  })
})
