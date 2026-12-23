import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, rename, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { promisify } from 'node:util'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createGraphRefresher } from './refresh.js'
import { GraphStore } from './store.js'

const exec = promisify(execFile)
const graphWorker = new URL('./worker.ts', import.meta.url).pathname.replace(/^\/(?=[A-Za-z]:\/)/, '')

describe('обновление графа рабочей копии', () => {
  let root: string

  const git = (...args: string[]) =>
    exec('git', ['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', ...args], { cwd: root })
  const put = (name: string, body: string) => writeFile(join(root, 'libs', name), body)
  const run = async (mode: 'build' | 'refresh') => {
    const code = `import { runGraphBuild } from ${
      JSON.stringify(graphWorker)
    }; console.log(JSON.stringify(await runGraphBuild(process.cwd(), 'worktree', undefined, ${JSON.stringify(mode)})))`
    return JSON.parse((await exec('bun', ['-e', code], { cwd: root })).stdout)
  }

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'letar-refresh-'))
    await git('init', '-q', '--template=', '-b', 'main')
    await mkdir(join(root, 'libs'))
  })
  afterEach(async () => {
    await rm(root, { recursive: true, force: true })
  })

  it('удаляет устаревшие рёбра и повторно использует только неизменённые факты', async () => {
    const store = new GraphStore(root)
    async function snapshot() {
      const result = await store.read()
      if (result.status !== 'ready') { throw new Error('Нет снимка.') }
      return result.snapshot
    }
    async function sameAsClean(parsed: number) {
      expect(await run('refresh')).toMatchObject({ status: 'ready', refresh: { parsed } })
      const warm = await snapshot()
      expect(await run('build')).toMatchObject({ status: 'ready' })
      expect(await snapshot()).toEqual(warm)
      return warm
    }
    await put('calls.ts', "import { pick } from './index'; export const use = () => pick()")
    await put('a.ts', 'export function pick() { return 1 }')
    await put('b.ts', 'export function pick() { return 2 }')
    await put('index.ts', "export { pick } from './a'")
    await git('add', 'libs')
    await git('commit', '-qm', 'base')
    expect((await sameAsClean(4)).graph.edges.filter(({ kind }) => kind === 'call')).toHaveLength(1)
    expect(await run('refresh')).toMatchObject({ status: 'ready', refresh: { parsed: 0, reused: 4, published: false } })

    await put('index.ts', "export { pick } from './b'")
    expect((await sameAsClean(1)).graph.edges.find(({ kind }) => kind === 'call')?.to.path).toBe('libs/b.ts')
    await git('switch', '-qc', 'changed')
    await rename(join(root, 'libs', 'calls.ts'), join(root, 'libs', 'moved.ts'))
    await git('add', '-A', '--', 'libs')
    await git('commit', '-qm', 'move')
    expect((await sameAsClean(1)).graph.edges.find(({ kind }) => kind === 'call')?.from.path).toBe('libs/moved.ts')
    await git('rm', '-q', 'libs/moved.ts')
    expect((await sameAsClean(0)).graph.edges.filter(({ kind }) => kind === 'call')).toEqual([])
    await git('commit', '-qm', 'remove')
    await git('switch', '-q', 'main')
    expect((await sameAsClean(2)).graph.edges.find(({ kind }) => kind === 'call')?.to.path).toBe('libs/a.ts')
    const { snapshotPath } = await store.paths()
    await writeFile(snapshotPath, 'corrupt')
    expect((await sameAsClean(4)).graph.edges.find(({ kind }) => kind === 'call')?.to.path).toBe('libs/a.ts')
  }, 20_000)

  it('сводит запросы в один, прекращает работу после отмены и не возвращает старый ответ', async () => {
    const work = vi.fn(async (signal: AbortSignal) => {
      await delay(1000, undefined, { signal }).catch(() => undefined)
      return { status: 'busy' as const }
    })
    const refresher = createGraphRefresher(root, { timeoutMs: 35, work })
    const [first, second] = await Promise.all([refresher.ensureGraph(), refresher.ensureGraph()])
    expect(first).toEqual({ status: 'unavailable', reason: 'timeout', hint: 'manual-build' })
    expect(second).toEqual(first)
    expect(work).toHaveBeenCalledTimes(1)
    const controller = new AbortController()
    const pending = refresher.ensureGraph(controller.signal)
    controller.abort()
    expect(await pending).toEqual({ status: 'unavailable', reason: 'cancelled' })
    refresher.close()
    expect(await refresher.ensureGraph()).toEqual({ status: 'unavailable', reason: 'cancelled' })
  })

  it('даёт одной из двух сессий опубликовать изменения', async () => {
    await put('a.ts', 'export function pick() { return 1 }')
    await git('add', 'libs')
    const racers = await Promise.all([run('refresh'), run('refresh')])
    expect(racers.filter((result) => result.refresh?.published)).toHaveLength(1)
    expect(racers.every((result) => ['busy', 'ready'].includes(result.status))).toBe(true)
    expect(await run('refresh')).toMatchObject({ status: 'ready', refresh: { parsed: 0, published: false } })
  })
})
