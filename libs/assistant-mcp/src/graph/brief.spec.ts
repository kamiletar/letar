import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { contextResponse, type ContextSearch } from '../context.js'
import { type BrokerRequest, createInference } from '../inference.js'
import { createSourceReader } from '../sources.js'
import { briefContext } from './brief.js'

let root: string
let base: ContextSearch
const file = 'libs/example/value.ts'
const spec = 'libs/example/value.spec.ts'
const doc = '.claude/docs/guide.md'
const proof = async (path: string, id: string) => {
  const result = await createSourceReader(root).readSource(path)
  if (result.status !== 'ok') { throw new Error('Нет источника.') }
  return { ...result.source, id }
}

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'letar-brief-'))
  execFileSync('git', ['init', '-q', '--template='], { cwd: root })
  for (
    const [path, text] of [[file, 'export const value = 1'], [spec, 'expect(value).toBe(1)'], [
      doc,
      '# Проверка значения',
    ]]
  ) {
    await mkdir(dirname(join(root, path!)), { recursive: true })
    await writeFile(join(root, path!), text!)
  }
  execFileSync('git', ['add', '--', 'libs', '.claude/docs'], { cwd: root })
  const document = await proof(doc, 'D')
  base = {
    matches: [{ ...document, method: 'bm25' }],
    incomplete: true,
    truncated: false,
    proof: [await proof(file, 'A'), await proof(spec, 'B')],
    graph: {
      status: 'ready',
      snapshot: 'fixture',
      definition: { symbol: 'value', source: 'A' },
      links: [{ id: 'call', kind: 'call', from: 'B', to: 'A' }],
      chains: [{ test: true, links: ['call'] }],
      incomplete: true,
    },
  }
})
afterEach(async () => rm(root, { recursive: true, force: true }))

function model(request: BrokerRequest, changes: { chains?: string[]; line?: number } = {}) {
  const sourceId = 'S1'
  const from = changes.line ?? 1
  return {
    id: request.id,
    status: 'ok',
    text: JSON.stringify({
      status: 'ok',
      data: { chains: changes.chains ?? ['C1'], excerpts: [{ sourceId, from, to: from, purpose: 'правило' }] },
      citations: [{ sourceId, from, to: from, quote: '# Проверка значения' }],
    }),
  }
}

it('выдаёт проверенную выжимку одним вызовом и сохраняет цель, тест и неполноту', async () => {
  const invoke = vi.fn(async (request: BrokerRequest) => model(request))
  const inference = createInference({ root, enabled: true, invoke })
  const brief = await briefContext(root, base, 'Проверка', inference.inferChecked)
  expect(invoke).toHaveBeenCalledTimes(1)
  expect(brief).toMatchObject({
    incomplete: true,
    brief: { status: 'ok' },
    graph: { definition: { source: 'A' }, chains: [{ test: true }] },
  })
  expect(contextResponse(brief).sources).toContainEqual(expect.objectContaining({ path: doc, from: 1 }))
  expect(Buffer.byteLength(JSON.stringify(contextResponse(brief)))).toBeLessThanOrEqual(6 * 1024)
  expect(await briefContext(root, base, 'Проверка')).toBe(base)
})

it('отклоняет выдуманный путь, замену строки и пропуск обязательного теста', async () => {
  for (const changes of [{ chains: ['C2'] }, { line: 2 }, { chains: [] }]) {
    const inference = createInference({ root, enabled: true, invoke: async (request) => model(request, changes) })
    const brief = await briefContext(root, base, 'Проверка', inference.inferChecked)
    expect(brief).toMatchObject({ brief: { status: 'fallback' }, graph: base.graph })
  }
})

it('на отказе сохраняет исходную справку, а при смене файла убирает устаревшие данные', async () => {
  const invoke = vi.fn(async (request: BrokerRequest) => ({ id: request.id, status: 'busy' }))
  const inference = createInference({ root, enabled: true, invoke })
  expect(await briefContext(root, base, 'Проверка', inference.inferChecked)).toMatchObject({
    brief: { status: 'fallback', reason: 'busy' },
    graph: base.graph,
  })
  expect(invoke).toHaveBeenCalledTimes(1)
  invoke.mockImplementationOnce(async (request) => {
    await writeFile(join(root, file), 'export const value = 2')
    return model(request)
  })
  expect(await briefContext(root, base, 'Проверка', inference.inferChecked)).toMatchObject({
    matches: [],
    incomplete: true,
    brief: { status: 'review', reason: 'stale' },
  })
})
