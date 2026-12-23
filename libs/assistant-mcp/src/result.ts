import { text } from '@letar/mcp-server-kit'

export type AssistantProviderStatus = 'disabled' | 'unavailable' | 'idle' | 'busy' | 'ready'
export type AssistantWorkStatus = 'ok' | 'ask' | 'missing' | 'review' | 'busy' | 'unavailable'

export interface AssistantSourceReference {
  path: string
  from: number
  to: number
  sha256: string
}

export interface AssistantToolResult {
  status: AssistantWorkStatus
  data: unknown
  sources: readonly AssistantSourceReference[]
  truncated?: boolean
}

export function assistantResult(
  status: AssistantProviderStatus | AssistantWorkStatus,
  data: unknown,
  sources: readonly AssistantSourceReference[] = [],
  truncated = false,
) {
  return text(JSON.stringify({ status, data, sources, truncated }))
}
