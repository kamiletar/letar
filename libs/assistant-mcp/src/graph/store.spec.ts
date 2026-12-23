import { connectedClient, textOf } from '@letar/mcp-test-kit'
import { execFile } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createAssistantMcpServer } from '../server.js'
import { GraphStore } from './store.js'

const exec = promisify(execFile)
const cli = new URL('../../../../scripts/assistant/graph.ts', import.meta.url)

describe('общий снимок локального графа', () => {
  let root: string
  let other: string

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'letar-graph-store-'))
    other = await mkdtemp(join(tmpdir(), 'letar-graph-other-'))
  })
  afterEach(async () => {
    await Promise.all([rm(root, { recursive: true, force: true }), rm(other, { recursive: true, force: true })])
  })

  it('публикует фикстуру из рабочего потока, оставляя MCP доступным', async () => {
    const { fileURLToPath } = await import('node:url')
    const script = fileURLToPath(cli)
    const worker = exec('bun', [script, 'build', '--fixture'], { cwd: root })
    const { client, server } = await connectedClient(createAssistantMcpServer)
    try {
      const result = await client.callTool({ name: 'assistant_status', arguments: {} })
      expect(JSON.parse(textOf(result)).status).toBe('unavailable')
      const first = JSON.parse((await worker).stdout)
      expect(first).toMatchObject({ status: 'ready', version: 1 })
      expect(first.nodes).toBeGreaterThan(0)
      const stored = JSON.parse((await exec('bun', [script, 'status', '--fixture'], { cwd: root })).stdout)
      expect(stored).toEqual(first)
      expect(await new GraphStore(other, 'fixture').read()).toEqual({ status: 'unavailable', reason: 'missing' })
    } finally {
      await client.close()
      await server.close()
    }
  })

  it('изолирует двух писателей и читателей, выдерживает обрыв записи и запрещает битый снимок', async () => {
    const { fileURLToPath } = await import('node:url')
    await exec('bun', [fileURLToPath(cli), 'build', '--fixture'], { cwd: root })
    const store = new GraphStore(root, 'fixture')
    const reader = new GraphStore(root, 'fixture')
    const snapshot = await store.read()
    if (snapshot.status !== 'ready') { throw new Error('Фикстура не опубликована.') }
    const lease = await store.acquire()
    if (lease.status !== 'owned') { throw new Error('Блокировка недоступна.') }
    const { snapshotPath } = await store.paths()
    try {
      expect(await reader.acquire()).toEqual({ status: 'busy' })
      await writeFile(`${snapshotPath}.${lease.owner.token}.tmp`, '{"checksum":')
      expect(await Promise.all([store.read(), reader.read()])).toEqual([snapshot, snapshot])
    } finally {
      await store.release(lease.owner)
    }
    await expect(readFile(`${snapshotPath}.${lease.owner.token}.tmp`)).rejects.toHaveProperty('code', 'ENOENT')
    const data = await readFile(snapshotPath, 'utf8')
    expect(data).not.toContain('export function Widget')
    expect(data).not.toContain(JSON.stringify(root))
    await writeFile(snapshotPath, (data[0] === '0' ? '1' : '0') + data.slice(1))
    expect(await reader.read()).toEqual({ status: 'unavailable', reason: 'corrupt' })
  })
})
