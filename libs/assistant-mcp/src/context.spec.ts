import { connectedClient, expectValidationError, textOf } from '@letar/mcp-test-kit'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { collectContext, searchBase } from './context.js'
import { linkGraph } from './graph/edges.js'
import fixture from './graph/fixture.test-data.json'
import { impact } from './graph/impact.js'
import { graphManifest } from './graph/manifest.js'
import { extractFacts } from './graph/symbols.js'
import { createAssistantMcpServer } from './server.js'

describe('find_context без снимка графа', () => {
  let root: string

  async function put(path: string, body: string, tracked = true) {
    await mkdir(dirname(join(root, path)), { recursive: true })
    await writeFile(join(root, path), body)
    if (tracked) { execFileSync('git', ['add', '--', path], { cwd: root }) }
  }

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'letar-context-'))
    execFileSync('git', ['init', '-q', '--template='], { cwd: root })
    await put(
      'libs/example/src/main.ts',
      '// FormatReceiptExtra\nexport function FormatReceipt() { return "--preview" }',
    )
    await put('libs/example/src/main.spec.ts', 'FormatReceipt()')
    await put('libs/example/generated/hidden.ts', 'FormatReceipt()')
    await put('libs/example/local.ts', 'FormatReceipt()', false)
    await put('.claude/docs/example.md', '# Справка Desk\n\n## Округление суммы\n\nПравило FormatReceipt для чеков.\n')
  })
  afterEach(async () => {
    await rm(root, { recursive: true, force: true })
  })

  it('ищет определение и безопасно принимает литерал с ведущим дефисом', async () => {
    const input = { query: 'FormatReceipt', kind: 'code' as const, limit: 2 }
    const result = await searchBase(root, input)
    expect(result).toEqual(await searchBase(root, input))
    expect(result.matches).toMatchObject([
      { path: 'libs/example/src/main.ts', from: 2, method: 'rg' },
      { path: 'libs/example/src/main.spec.ts', from: 1, method: 'rg' },
    ])
    expect(await searchBase(root, { query: '--preview', kind: 'code', limit: 1 })).toMatchObject({
      matches: [{ path: 'libs/example/src/main.ts' }],
    })
    expect(await searchBase(root, { query: 'UnknownReceipt', kind: 'code', limit: 8 })).toMatchObject({ matches: [] })
  })

  it('подтверждает русскую секцию и исключает внешний путь, предложенный индексом', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch')
    try {
      const result = await searchBase(root, { query: 'Округление суммы', kind: 'docs', limit: 8 })
      expect(result.matches).toEqual(
        expect.arrayContaining([expect.objectContaining({ path: '.claude/docs/example.md', from: 3, method: 'bm25' })]),
      )
      const foreign = await searchBase(root, { query: 'Округление суммы', kind: 'docs', limit: 8 }, {
        rankDocs: () => [{ path: '../foreign.md', line: 1, score: 100, method: 'bm25' }],
      })
      expect(foreign).toMatchObject({ matches: [], incomplete: true })
      expect(fetch).not.toHaveBeenCalled()
    } finally {
      fetch.mockRestore()
    }
  })

  it('принимает строгий вход MCP и сообщает о пропуске источника', async () => {
    await rm(join(root, 'libs/example/src/main.spec.ts'))
    const { client, server } = await connectedClient(() =>
      createAssistantMcpServer({ searchContext: (input) => searchBase(root, input) })
    )
    try {
      const request = await client.callTool({
        name: 'find_context',
        arguments: { query: 'FormatReceipt', kind: 'all', limit: 2 },
      })
      const output = textOf(request)
      expect(JSON.parse(output)).toMatchObject({ status: 'ok', data: { incomplete: true } })
      expect(Buffer.byteLength(output)).toBeLessThanOrEqual(6 * 1024)
      await expectValidationError(client, 'find_context', { query: 'x', limit: 9 })
      await expectValidationError(client, 'find_context', { query: 'x', unexpected: true })
    } finally {
      await client.close()
      await server.close()
    }
  })

  async function graphFixtureLookup() {
    for (const [path, body] of Object.entries(fixture.files)) { await put(path, body) }
    await put('.claude/docs/widget.md', '# Правила виджетов\n\n## Виджет панели\n\nКомпонент DemoWidget для панели.\n')
    const { manifest, sources } = await graphManifest(root)
    const graph = linkGraph(manifest, [...sources].map(([path, body]) => extractFacts({ path, body })))
    return vi.fn(async (target: Parameters<typeof impact>[1]) => ({
      status: 'ready' as const,
      manifestHash: 'fixture',
      result: impact(graph, target),
      fingerprints: manifest.files,
    }))
  }

  it('не выдаёт цепочки после удаления цели, даже если граф их нашёл', async () => {
    const lookup = await graphFixtureLookup()
    await rm(join(root, 'libs/demo/src/widget.ts'))
    const answer = await collectContext(root, { query: 'DemoWidget', kind: 'all', limit: 8 }, { graph: lookup })
    expect(answer.graph).toEqual({ status: 'fallback', reason: 'stale' })
    expect(answer.matches.some(({ method }) => method === 'bm25')).toBe(true)
    expect(answer.proof).toBeUndefined()
  }, 15_000)

  it('совмещает определение, цепочку JSX, косвенный тест и результат Scout в MCP', async () => {
    const lookup = await graphFixtureLookup()
    const getStatus = vi.fn(() => 'disabled' as const)
    const { client, server } = await connectedClient(() =>
      createAssistantMcpServer({
        getStatus,
        getGraphStatus: () => 'idle',
        searchContext: (request, signal) => collectContext(root, request, { graph: lookup, signal }),
      })
    )
    try {
      const status = await client.callTool({ name: 'assistant_status', arguments: {} })
      expect(JSON.parse(textOf(status))).toMatchObject({ status: 'disabled', data: { graph: 'idle' } })
      expect(lookup).not.toHaveBeenCalled()
      getStatus.mockClear()
      const result = await client.callTool({
        name: 'find_context',
        arguments: { query: 'DemoWidget', kind: 'all', limit: 8 },
      })
      expect(Buffer.byteLength(textOf(result))).toBeLessThanOrEqual(6 * 1024)
      const payload = JSON.parse(textOf(result))
      expect(payload).toMatchObject({
        status: 'ok',
        data: {
          graph: {
            status: 'ready',
            definition: { symbol: 'Widget' },
            chains: expect.arrayContaining([expect.objectContaining({ test: true })]),
          },
        },
      })
      expect(payload.sources).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ path: '.claude/docs/widget.md' }),
          expect.objectContaining({ path: 'libs/demo/src/index.ts' }),
        ]),
      )
      const ambiguous = await client.callTool({ name: 'find_context', arguments: { query: 'Widget', kind: 'code' } })
      expect(JSON.parse(textOf(ambiguous))).toMatchObject({ status: 'ask', data: { graph: { status: 'ask' } } })
      expect(getStatus).not.toHaveBeenCalled()
    } finally {
      await client.close()
      await server.close()
    }
  }, 15_000)

  it('оставляет обычный поиск для документации, отключения и таймаута', async () => {
    const graph = vi.fn(async () => ({ status: 'unavailable' as const, reason: 'timeout' }))
    const input = { query: 'FormatReceipt', kind: 'code' as const, limit: 2 }
    expect(await collectContext(root, input)).not.toHaveProperty('graph')
    expect(await collectContext(root, { ...input, kind: 'docs' }, { graph })).not.toHaveProperty('graph')
    expect(graph).not.toHaveBeenCalled()
    expect(await collectContext(root, input, { graph })).toMatchObject({
      graph: { status: 'fallback', reason: 'timeout' },
      matches: expect.any(Array),
    })
    expect(graph).toHaveBeenCalledTimes(1)
  }, 15_000)
})
