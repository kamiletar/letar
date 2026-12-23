import { Client } from '@modelcontextprotocol/client'
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio'
import { InMemoryTransport } from '@modelcontextprotocol/server'
import { describe, expect, spyOn, test } from 'bun:test'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { graphFixture } from '../../scripts/assistant/graph-fixture.ts'
import { createAssistantMcpServer } from './assistant-part.ts'
import { tryImport } from './letar.ts'

const repo = resolve(import.meta.dir, '../..')

function payload(result: unknown) {
  const content = (result as { content?: Array<{ type: string; text?: string }> }).content
  const text = content?.find(({ type }) => type === 'text')?.text
  if (!text) { throw new Error('Нет текстового ответа MCP.') }
  return JSON.parse(text)
}

describe('помощник в MCP Letar', () => {
  test('публикует инструменты в общем stdio без дубликатов', async () => {
    const client = new Client({ name: 'assistant-smoke', version: '1.0.0' })
    const transport = new StdioClientTransport({
      command: 'bun',
      args: [join(import.meta.dir, 'letar.ts')],
      cwd: repo,
      env: { LETAR_ASSISTANT_MODE: 'disabled' },
      stderr: 'pipe',
    })
    await client.connect(transport)
    try {
      const names = (await client.listTools()).tools.map(({ name }) => name)
      expect(names.filter((name) => name === 'assistant_status')).toHaveLength(1)
      expect(new Set(names).size).toBe(names.length)
      expect(names).toContain('time_status')
      expect(names).not.toContain('find_context')
      const result = await client.callTool({ name: 'assistant_status', arguments: {} })
      expect(payload(result).status).toBe('disabled')
    } finally {
      await client.close()
    }
  }, 15_000)

  test('изолирует ошибку импорта и продолжает загружать части', async () => {
    const root = await mkdtemp(join(tmpdir(), 'letar-assistant-import-'))
    const log = spyOn(console, 'error').mockImplementation(() => undefined)
    try {
      const broken = join(root, 'broken.ts')
      await writeFile(broken, 'throw new Error("ошибка тестовой части")')
      expect(await tryImport(broken)).toBeUndefined()
      expect(log).toHaveBeenCalledTimes(1)
      expect(typeof (await tryImport(join(import.meta.dir, 'assistant-part.ts')))?.createAssistantMcpServer).toBe(
        'function',
      )
    } finally {
      log.mockRestore()
      await rm(root, { recursive: true, force: true })
    }
  })

  test('читает карточку настоящим парсером и связывает JSX в изолированной фикстуре', async () => {
    const root = await mkdtemp(join(tmpdir(), 'letar-assistant-part-'))
    const server = createAssistantMcpServer({
      root,
      settings: { mode: 'pilot', client: 'codex', variant: 'C' },
      metricsEnabled: false,
      invoke: async ({ id }) => ({ id, status: 'unavailable' }),
    })
    const client = new Client({ name: 'assistant-fixture', version: '1.0.0' })
    try {
      execFileSync('git', ['init', '-q', '--template='], { cwd: root })
      const files = {
        ...graphFixture().files,
        'tasks/LT-120-example.md': '---\nid: LT-120\ntitle: Пример\nstatus: ready\nowner: ""\nblocked_by: []\n---\n',
      }
      for (const [path, body] of Object.entries(files)) {
        const file = join(root, path)
        await mkdir(dirname(file), { recursive: true })
        await writeFile(file, body)
      }
      execFileSync('git', ['add', '--', 'apps', 'libs', 'tasks'], { cwd: root })
      const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair()
      await Promise.all([client.connect(clientTransport), server.connect(serverTransport)])
      const task = await client.callTool({ name: 'lookup_task', arguments: { id: 'LT-120' } })
      expect(payload(task)).toMatchObject({ status: 'ok', data: { status: 'ready' } })
      const context = await client.callTool({ name: 'find_context', arguments: { query: 'DemoWidget', kind: 'code' } })
      expect(payload(context)).toMatchObject({
        status: 'ok',
        data: { graph: { status: 'ready', definition: { symbol: 'Widget' } } },
      })
      const status = await client.callTool({ name: 'assistant_status', arguments: {} })
      expect(payload(status)).toMatchObject({ status: 'unavailable', data: { graph: 'ready', variant: 'C' } })
    } finally {
      await client.close()
      await server.close()
      await rm(root, { recursive: true, force: true })
    }
  }, 15_000)
})
