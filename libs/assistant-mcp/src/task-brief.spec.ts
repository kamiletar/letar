import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { ContextSearch } from './context.js'
import { createSourceReader } from './sources.js'
import { createTaskBrief } from './task-brief.js'
import { createTaskLookup, type TaskParser } from './task-lookup.js'

const taskPath = 'tasks/LT-810-brief.md'
const testPath = 'apps/board/src/save.spec.ts'
let root: string
const signal = () => new AbortController().signal
const parser: TaskParser = {
  parseTask: (text) => {
    const header = /^---\n(.*)\n---\n/.exec(text)
    return header ? { meta: JSON.parse(header[1]!), body: text.slice(header[0].length) } : {}
  },
  sectionText: (text, name) => text.split(`## ${name}\n`)[1]?.split(/^## /m)[0]?.trim() ?? '',
}

function card(id: string, status: string, owner: string, blockedBy: string[] = []) {
  return `---\n${JSON.stringify({ id, title: 'Запись заявки', status, owner, blocked_by: blockedBy })}\n---\n`
    + '\n## Что и зачем\n\nПроверить `save()` в общем пакете.\n\n## Приёмка\n\n- Тест вызывается через Board.\n'
    + '\n## План\n\nЧерновой путь.\n\n## Итог\n'
}

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'letar-task-brief-'))
  execFileSync('git', ['init', '-q', '--template='], { cwd: root })
  await mkdir(join(root, 'tasks/done/2026-12'), { recursive: true })
  await mkdir(join(root, 'libs/demo'), { recursive: true })
  await mkdir(join(root, 'apps/board/src'), { recursive: true })
  await writeFile(join(root, taskPath), card('LT-810', 'ready', ''))
  await writeFile(join(root, 'tasks/done/2026-12/LT-811-drop.md'), card('LT-811', 'dropped', ''))
  await writeFile(join(root, 'libs/demo/save.ts'), 'export function save() {}\n')
  await writeFile(join(root, testPath), 'test("saves", () => submit())\n')
  execFileSync('git', ['add', '--', '.'], { cwd: root })
})
afterEach(async () => rm(root, { recursive: true, force: true }))

async function evidence(): Promise<ContextSearch> {
  const reader = createSourceReader(root, 'graph')
  const proof = await Promise.all(['libs/demo/save.ts', testPath].map(async (path, index) => {
    const value = await reader.readSource(path)
    if (value.status !== 'ok') { throw new Error('Нет исходника фикстуры.') }
    const { from, to, sha256 } = value.source
    return { id: String(index), path, from, to, sha256 }
  }))
  return {
    matches: [],
    incomplete: false,
    truncated: false,
    proof,
    graph: {
      status: 'ready',
      snapshot: 'fixture',
      definition: { symbol: 'save', source: '0' },
      incomplete: false,
      links: [{ id: 'edge', kind: 'call', from: '1', to: '0' }],
      chains: [{ test: true, links: ['edge'] }],
    },
  }
}

function dependencies() {
  return {
    lookup: createTaskLookup(root, parser),
    parse: parser,
    owner: 'this-agent',
    search: vi.fn(async () => evidence()),
    memory: async () => ({ status: 'missing' as const, data: null, sources: [] }),
    skill: vi.fn(async () => ({
      status: 'ok' as const,
      data: { name: 'workflow-test-write', rules: [] },
      sources: [],
    })),
    provider: async () => 'disabled' as const,
  }
}

it('сохраняет приёмку, косвенный тест и выключенную модель, повторяет тот же снимок', async () => {
  const deps = dependencies()
  const prepare = createTaskBrief(root, deps)
  const first = await prepare('LT-810', signal())
  expect(first).toMatchObject({
    status: 'ok',
    data: {
      task: { status: 'ready' },
      acceptance: '- Тест вызывается через Board.',
      provider: 'disabled',
      graph: { chains: [{ test: true, links: ['edge'] }] },
      skill: 'workflow-test-write',
    },
  })
  expect(deps.search).toHaveBeenCalledWith(expect.objectContaining({ target: { symbol: 'save' } }), expect.anything())
  expect(deps.skill).toHaveBeenCalledWith(expect.anything(), expect.anything(), false)
  expect(await prepare('LT-810', signal())).toEqual(first)
}, 20_000)

it('после смены владельца показывает чужую работу и незакрытые прямые зависимости', async () => {
  const deps = dependencies()
  await writeFile(join(root, taskPath), card('LT-810', 'doing', 'other-agent', ['LT-811', 'LT-812', 'wait: данные']))
  const answer = await createTaskBrief(root, deps)('LT-810', signal())
  expect(answer).toMatchObject({
    status: 'review',
    data: {
      task: { owner: 'other-agent' },
      dependencies: [
        { id: 'LT-811', state: 'dropped', reason: null },
        { id: 'LT-812', state: 'missing' },
        { text: 'wait: данные', state: 'waiting' },
      ],
    },
  })
}, 20_000)

it('оставляет неоднозначную цель и отбрасывает изменённый путь', async () => {
  const deps = dependencies()
  const base = await evidence()
  deps.search.mockResolvedValueOnce({
    ...base,
    graph: {
      status: 'ask',
      snapshot: 'fixture',
      candidates: [{ symbol: 'save', source: '0' }, {
        symbol: 'save',
        source: '1',
      }],
    },
  })
  const prepare = createTaskBrief(root, deps)
  expect(await prepare('LT-810', signal())).toMatchObject({ status: 'ask', data: { graph: { status: 'ask' } } })
  deps.search.mockResolvedValueOnce(base)
  await writeFile(join(root, testPath), 'test("changed", () => false)\n')
  expect(await prepare('LT-810', signal())).toMatchObject({
    status: 'review',
    data: { graph: null, partial: expect.arrayContaining(['stale-context']) },
  })
}, 20_000)
