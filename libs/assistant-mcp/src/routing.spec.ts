import { connectedClient, textOf } from '@letar/mcp-test-kit'
import { expect, it, vi } from 'vitest'
import { createInference } from './inference.js'
import { assistantRoute, resolveAssistantRouting } from './routing.js'
import { createAssistantMcpServer } from './server.js'

const seed = '4'.repeat(64)
const gates = { B: { passed: true }, C: { passed: true } }
const scope = { category: 'diagnosis' as const, publicSources: true, substantial: true, query: 'Длинный локальный лог' }

it('включает разрешения точечно для нужного клиента, исключает неполную и синтетическую оценку', () => {
  const codex = { all: { complete: true, gates }, classes: { diagnosis: { complete: true, gates, selected: 'C' } } }
  const claude = { all: { complete: true, gates }, classes: {} }
  const approval = {
    version: 1,
    synthetic: false,
    complete: true,
    issues: [],
    suiteHash: seed,
    clients: { codex, claude },
  }
  const selected = (client: string, input: unknown = approval) =>
    resolveAssistantRouting({ mode: 'auto', client, approval: input, suiteHash: seed })
  expect(assistantRoute(selected('codex'), scope)).toBe('analyze_logs')
  expect(assistantRoute(selected('claude'), scope)).toBeNull()
  expect(selected('unknown').mode).toBe('disabled')
  expect(selected('codex', { ...approval, synthetic: true }).mode).toBe('disabled')
  expect(selected('codex', { ...approval, complete: false }).mode).toBe('disabled')
})

it('в A отсутствует модуль, а в B проверка статуса и поиск не используют модель', async () => {
  const invoke = vi.fn()
  const disabled = createInference({ root: process.cwd(), invoke })
  for (const variant of ['A', 'B']) {
    const routing = resolveAssistantRouting({ mode: 'pilot', client: 'claude', variant })
    const { client, server } = await connectedClient(() =>
      createAssistantMcpServer({
        routing,
        getStatus: disabled.getStatus,
        searchContext: variant === 'B' ? async () => ({ matches: [], incomplete: false, truncated: false }) : undefined,
      })
    )
    try {
      const { tools } = await client.listTools()
      expect(tools.map(({ name }) => name)).toEqual(variant === 'B' ? ['assistant_status', 'find_context'] : [])
      if (variant === 'B') {
        expect(JSON.parse(textOf(await client.callTool({ name: 'assistant_status', arguments: {} })))).toMatchObject({
          status: 'disabled',
          data: { mode: 'pilot', variant: 'B' },
        })
        await client.callTool({ name: 'find_context', arguments: { query: 'save' } })
      }
    } finally {
      await client.close()
      await server.close()
    }
  }
  expect(invoke).not.toHaveBeenCalled()
})
