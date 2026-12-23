import { connectedClient, expectValidationError, textOf } from '@letar/mcp-test-kit'
import { describe, expect, it, vi } from 'vitest'
import { createAssistantMcpServer } from './server.js'

describe('assistant_status', () => {
  it('показывает только безопасное состояние и отклоняет лишние аргументы', async () => {
    const { client, server } = await connectedClient(createAssistantMcpServer)
    try {
      const { tools } = await client.listTools()
      expect(tools.map(({ name }) => name)).toEqual(['assistant_status'])
      const result = await client.callTool({ name: 'assistant_status', arguments: {} })
      expect(result.isError).toBe(false)
      expect(JSON.parse(textOf(result))).toEqual({ status: 'unavailable', data: null, sources: [], truncated: false })
      await expectValidationError(client, 'assistant_status', { unexpected: true })
    } finally {
      await client.close()
      await server.close()
    }
  })

  it('дважды читает состояние из памяти без запуска модели, чтения весов и HTTP', async () => {
    const startModel = vi.fn()
    const readWeights = vi.fn()
    const fetchHealth = vi.fn()
    const provider = { getStatus: vi.fn(() => 'idle' as const), startModel, readWeights, fetchHealth }
    const { client, server } = await connectedClient(() => createAssistantMcpServer(provider))
    try {
      expect(provider.getStatus).not.toHaveBeenCalled()
      for (let index = 0; index < 2; index++) {
        const result = await client.callTool({ name: 'assistant_status', arguments: {} })
        expect(JSON.parse(textOf(result)).status).toBe('idle')
      }
    } finally {
      await client.close()
      await server.close()
    }
    expect(provider.getStatus).toHaveBeenCalledTimes(2)
    expect(startModel).not.toHaveBeenCalled()
    expect(readWeights).not.toHaveBeenCalled()
    expect(fetchHealth).not.toHaveBeenCalled()
  })
})
