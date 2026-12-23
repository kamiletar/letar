import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, rename, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createSourceReader } from '../sources.js'
import { graphManifest } from './manifest.js'

describe('перечень публичных исходников', () => {
  let directory: string
  let root: string

  function git(...args: string[]) {
    execFileSync('git', args, { cwd: root })
  }

  async function put(path: string, content: string | Buffer, tracked = true) {
    const absolute = join(root, path)
    await mkdir(dirname(absolute), { recursive: true })
    await writeFile(absolute, content)
    if (tracked) { git('add', '--', path) }
  }

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'letar-graph-test-'))
    root = join(directory, 'repo')
    await mkdir(root)
    git('init', '--quiet', '--template=')
  })

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true })
  })

  it('передаёт только разрешённые файлы и разрешает локальные точки входа', async () => {
    const path = 'apps/open/src/view.tsx'
    await put(path, 'export const View = () => <div />\n')
    await put(
      'apps/open/package.json',
      '{"name":"@demo/open","exports":{".":{"types":"./src/view.tsx"},"./outside":"../private/src.ts"}}',
    )
    await put('apps/open/src/local.ts', 'export const local = 1', false)
    await put('apps/open/src/binary.ts', Buffer.from([65, 0, 65]))
    await put('apps/open/src/large.ts', 'x'.repeat(1024 * 1024 + 1))
    await put('apps/open/src/secret.ts', '\n'.repeat(121) + 'const API_TOKEN = "synthetic-secret-fixture"')
    await put('apps/open/generated/skip.ts', 'export const generated = 1')
    await put('apps/open/linked/view.tsx', 'export const Linked = () => <div />')
    const outside = join(directory, 'outside')
    await rename(join(root, 'apps', 'open', 'linked'), outside)
    await symlink(outside, join(root, 'apps', 'open', 'linked'), process.platform === 'win32' ? 'junction' : 'dir')
    git('update-index', '--add', '--cacheinfo', `160000,${'a'.repeat(40)},apps/private-link`)
    await put('apps/private-link/src.ts', 'export const hidden = 1', false)
    await put('apps/private-config/src.ts', 'export const secret = 1')
    await put(
      '.gitmodules',
      '[submodule "private-config"]\n\tpath = apps/private-config\n\turl = ../private-config.git\n',
    )

    const { manifest, sources } = await graphManifest(root)
    expect(manifest.files.map(({ path }) => path)).toEqual([path])
    expect(manifest.packages).toEqual([{ name: '@demo/open', root: 'apps/open', entries: { '.': path } }])
    expect([...sources.keys()]).toEqual([path])
    expect(JSON.stringify(manifest)).not.toMatch(/private|synthetic|linked/)
    expect(manifest.skipped).toMatchObject({ submodule: 2, unsafe: 3, oversize: 1 })
    expect(await createSourceReader(root).readSource(path)).toEqual({ status: 'missing' })
    expect(await createSourceReader(root, 'graph').readSource(path)).toMatchObject({ status: 'ok' })
    expect(await createSourceReader(root, 'graph').readSource('apps/private-config/src.ts')).toEqual({
      status: 'missing',
    })
  })

  it('перепроверяет хеш при том же имени и размере, отмечает отсутствующие файлы', async () => {
    const path = 'libs/demo/src/index.ts'
    await put(path, 'export const a = 1')
    const { manifest: before } = await graphManifest(root)
    await put(path, 'export const a = 2', false)
    await put('libs/demo/absent.ts', 'export const absent = true')
    await rm(join(root, 'libs/demo/absent.ts'))
    const { manifest: after } = await graphManifest(root)
    expect(after.files[0]!.sha256).not.toBe(before.files[0]!.sha256)
    expect(after.incomplete).toBe(true)
    expect(after.skipped.unreadable).toBe(1)
    const stale = await createSourceReader(root, 'graph').readSource(path, { sha256: before.files[0]!.sha256 })
    expect(stale).toEqual({ status: 'review' })
  })
})
