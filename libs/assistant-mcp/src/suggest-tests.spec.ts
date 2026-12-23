import { connectedClient, textOf } from '@letar/mcp-test-kit'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { ContextSearch } from './context.js'
import { type BrokerRequest, createInference } from './inference.js'
import { createAssistantMcpServer } from './server.js'
import { createSourceReader } from './sources.js'
import { createTestSuggestions } from './suggest-tests.js'

let root: string
const path = 'libs/number/src/limit.ts'
const testPath = 'apps/board/src/limit.spec.ts'
const tested = 'export function limit(value: number) { return Math.max(0, value) }'
const snippet = 'expect(limit(-1)).toBe(0)'

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'letar-generated-tests-'))
  execFileSync('git', ['init', '-q', '--template='], { cwd: root })
  for (
    const [file, text] of [[path, tested], [testPath, 'expect(limit(3)).toBe(3)'], [
      'libs/other/src/limit.ts',
      'export const limit = () => 100',
    ]]
  ) {
    await mkdir(dirname(join(root, file!)), { recursive: true })
    await writeFile(join(root, file!), text!)
  }
  execFileSync('git', ['add', '--', 'apps', 'libs'], { cwd: root })
})
afterEach(async () => rm(root, { recursive: true, force: true }))

async function graphContext(): Promise<ContextSearch> {
  const read = async (path: string, id: string) => {
    const result = await createSourceReader(root, 'graph').readSource(path)
    if (result.status !== 'ok') { throw new Error('Нет файла фикстуры.') }
    const { from, to, sha256 } = result.source
    return { path, id, from, to, sha256 }
  }
  return {
    matches: [],
    truncated: false,
    incomplete: false,
    proof: [await read(path, 'A'), await read(testPath, 'B')],
    graph: {
      status: 'ready',
      snapshot: 'fixture',
      definition: { symbol: 'limit', source: 'A' },
      links: [{ id: 'call', kind: 'call', from: 'B', to: 'A' }],
      chains: [{ test: true, links: ['call'] }],
      incomplete: false,
    },
  }
}

function model(request: BrokerRequest) {
  const good = { input: '-1', expected: '0', basisLine: 1, draft: snippet }
  return {
    id: request.id,
    status: 'ok',
    text: JSON.stringify({
      status: 'ok',
      data: {
        proposals: [
          good,
          { ...good, input: '-2', draft: "import { fake } from 'imaginary'; expect(fake(-2)).toBe(0)" },
          { ...good, input: '3', expected: '3', draft: 'expect(limit(3)).toBe(3)' },
        ],
      },
      citations: [{ sourceId: 'S1', from: 1, to: 1, quote: 'Math.max(0, value)' }],
    }),
  }
}

it('оставляет только новый черновик с основанием и цепочкой к тесту другого проекта', async () => {
  const invoke = vi.fn(async (request: BrokerRequest) => model(request))
  const suggestions = createTestSuggestions(root, {
    search: graphContext,
    infer: createInference({ root, enabled: true, invoke }).inferChecked,
  })
  const { client, server } = await connectedClient(() => createAssistantMcpServer({ suggestTests: suggestions }))
  try {
    const result = JSON.parse(
      textOf(await client.callTool({ name: 'suggest_tests', arguments: { path, symbol: 'limit' } })),
    )
    expect(result).toMatchObject({
      status: 'ok',
      data: {
        draft: true,
        proposals: [{ input: '-1', draft: snippet }],
        examples: [{ path: testPath, kind: 'related', chain: [testPath, path] }],
      },
    })
    expect(result.data.proposals).toHaveLength(1)
    expect(invoke).toHaveBeenCalledTimes(1)
  } finally {
    await client.close()
    await server.close()
  }
}, 12_000)

it('помечает запасной пример как стиль и сообщает о недоступной модели', async () => {
  const source = await createSourceReader(root, 'graph').readSource(testPath)
  if (source.status !== 'ok') { throw new Error('Нет примера теста.') }
  const suggestions = createTestSuggestions(root, {
    search: async () => ({ matches: [{ ...source.source, method: 'rg' }], truncated: false, incomplete: true }),
    infer: createInference({ root }).inferChecked,
  })
  expect(await suggestions({ symbol: 'limit', path })).toMatchObject({
    status: 'unavailable',
    data: { examples: [{ path: testPath, kind: 'style' }], proposals: [] },
  })
})

it('ручной регрессионный образец выявляет дефект, исправленный вариант проходит', () => {
  const original = (value: number) => value
  const fixed = (value: number) => Math.max(0, value)
  expect(original(-1)).not.toBe(0)
  expect(fixed(-1)).toBe(0)
})
