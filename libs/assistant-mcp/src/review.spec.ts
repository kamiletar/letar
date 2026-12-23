import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { type BrokerRequest, createInference } from './inference.js'
import { createDiffReview } from './review.js'
import { createSourceReader } from './sources.js'

const path = 'libs/example/src/value.ts'
const value = (n: number) => `export function value() {\n  return ${n}\n}\n`
let root: string
const git = (...args: string[]) =>
  execFileSync('git', ['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', ...args], {
    cwd: root,
    encoding: 'utf8',
  })
const put = (text: string) => writeFile(join(root, path), text)

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'letar-review-'))
  await mkdir(join(root, 'libs/example/src'), { recursive: true })
  git('init', '-q', '--template=')
  await put(value(1))
  git('add', '--', path)
  git('commit', '-qm', 'baseline')
})
afterEach(async () => rm(root, { recursive: true, force: true }))

const finding = {
  line: 2,
  consequence: 'Потребитель получит другое значение.',
  when: 'Вызвать value без аргументов.',
  check: 'Проверить возвращаемое значение.',
  links: [],
}
const model = (
  request: BrokerRequest,
  findings = [finding, { ...finding, line: 1 }, { ...finding, links: ['invented'] }],
) => ({
  id: request.id,
  status: 'ok',
  text: JSON.stringify({ status: 'ok', data: { findings }, citations: [] }),
})

it('различает staged и worktree, проверяет координаты и не меняет индекс', async () => {
  await put(value(2))
  git('add', '--', path)
  await put(value(3))
  const bytes = await readFile(join(root, path))
  const index = git('ls-files', '--stage')
  const invoke = vi.fn(async (request: BrokerRequest) => model(request))
  const review = createDiffReview(root, { infer: createInference({ root, enabled: true, invoke }).inferChecked })
  for (const scope of ['staged', 'worktree'] as const) {
    const result = await review({ path, scope })
    expect(result).toMatchObject({
      status: 'ok',
      data: { scope, manualReview: true, findings: [{ line: 2, links: [] }], rejected: 2 },
    })
  }
  const sent = invoke.mock.calls.map(([request]) => request.payload.messages?.[1]?.content)
  expect(sent[0]).toContain('+  return 2')
  expect(sent[1]).toContain('+  return 3')
  expect(await readFile(join(root, path))).toEqual(bytes)
  expect(git('ls-files', '--stage')).toBe(index)
})

it('исключает секрет из удалённой строки и не вызывает модель на пустом diff', async () => {
  const invoke = vi.fn(async (request: BrokerRequest) => model(request))
  const review = createDiffReview(root, { infer: createInference({ root, enabled: true, invoke }).inferChecked })
  expect(await review({ path, scope: 'worktree' })).toMatchObject({
    status: 'ok',
    data: { findings: [], reason: 'empty' },
  })
  await put(`${value(1)}const API_TOKEN = "synthetic-review-secret"\n`)
  git('add', '--', path)
  git('commit', '-qm', 'fixture with removed line')
  await put(value(1))
  expect(await review({ path, scope: 'worktree' })).toMatchObject({ status: 'review', data: { reason: 'unsafe' } })
  expect(invoke).not.toHaveBeenCalled()
})

it('отбрасывает замечание после смены diff', async () => {
  await put(value(3))
  const invoke = vi.fn(async (request: BrokerRequest) => {
    await put(value(4))
    return model(request)
  })
  const review = createDiffReview(root, { infer: createInference({ root, enabled: true, invoke }).inferChecked })
  expect(await review({ path, scope: 'worktree' })).toMatchObject({
    status: 'review',
    data: { reason: 'stale', findings: [] },
  })
  expect(invoke).toHaveBeenCalledTimes(1)
})

it('использует связь с другим пакетом только при совпадении выбранного снимка', async () => {
  const dependent = 'apps/board/src/run.ts'
  await mkdir(join(root, 'apps/board/src'), { recursive: true })
  await writeFile(join(root, dependent), 'export const run = () => value()')
  await put(value(2))
  git('add', '--', path, dependent)
  await put(value(3))
  const reader = createSourceReader(root, 'graph')
  const current = await reader.readSource(path)
  const caller = await reader.readSource(dependent)
  if (current.status !== 'ok' || caller.status !== 'ok') { throw new Error('Нет источников.') }
  const proof = [{ ...current.source, id: 'value' }, { ...caller.source, id: 'run' }]
  const invoke = vi.fn(async (request: BrokerRequest) => model(request, [{ ...finding, links: ['edge'] }]))
  const review = createDiffReview(root, {
    infer: createInference({ root, enabled: true, invoke }).inferChecked,
    search: async () => ({
      matches: [],
      incomplete: false,
      truncated: false,
      proof,
      graph: {
        status: 'ready',
        snapshot: 'fixture',
        definition: { symbol: 'value', source: 'value' },
        links: [{ id: 'edge', from: 'run', to: 'value', kind: 'call' }],
        chains: [],
        incomplete: false,
      },
    }),
  })
  expect(await review({ path, scope: 'staged' })).toMatchObject({ data: { basis: 'patch', findings: [], rejected: 1 } })
  expect(await review({ path, scope: 'worktree' })).toMatchObject({
    data: { basis: 'graph', findings: [{ links: ['edge'] }] },
    sources: expect.arrayContaining([expect.objectContaining({ path: dependent })]),
  })
}, 12_000)
