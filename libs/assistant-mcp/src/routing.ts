import { z } from 'zod'
import { restrictedSourceText } from './sources.js'

export const assistantClasses = [
  'code',
  'document',
  'diagnosis',
  'skill',
  'memory',
  'handoff',
  'tests',
  'review',
] as const
export type AssistantClass = typeof assistantClasses[number]
type Variant = 'A' | 'B' | 'C'
const classTools = {
  code: 'find_context',
  document: 'summarize_doc',
  diagnosis: 'analyze_logs',
  skill: 'suggest_skill',
  memory: 'recall_decisions',
  handoff: 'prepare_task',
  tests: 'suggest_tests',
  review: 'review_diff',
} as const

const gates = z.object({ B: z.object({ passed: z.boolean() }), C: z.object({ passed: z.boolean() }) })
const pilotClient = z.object({
  all: z.object({ complete: z.literal(true), gates }),
  classes: z.record(
    z.string(),
    z.object({
      complete: z.boolean(),
      gates,
      selected: z.enum(['B', 'C', 'manual']),
    }),
  ),
})
const report = z.object({
  version: z.literal(1),
  synthetic: z.literal(false),
  complete: z.literal(true),
  issues: z.array(z.never()).length(0),
  suiteHash: z.string().regex(/^[a-f0-9]{64}$/),
  clients: z.object({ codex: pilotClient, claude: pilotClient }),
})

export interface RoutingSettings {
  mode?: string
  client?: string
  variant?: string
  approval?: unknown
  suiteHash?: string
}

export interface AssistantRouting {
  mode: 'disabled' | 'pilot' | 'auto'
  client: 'codex' | 'claude' | null
  variant: Variant | null
  allowedClasses: Partial<Record<AssistantClass, 'B' | 'C'>>
}

export function resolveAssistantRouting(
  { mode, client, variant, approval, suiteHash }: RoutingSettings,
): AssistantRouting {
  const known = client === 'codex' || client === 'claude' ? client : null
  const result: AssistantRouting = { mode: 'disabled', client: known, variant: null, allowedClasses: {} }
  if (!known) { return result }
  if (mode === 'pilot' && (variant === 'A' || variant === 'B' || variant === 'C')) {
    result.mode = mode
    result.variant = variant
    if (variant !== 'A') {
      for (const name of assistantClasses) { result.allowedClasses[name] = variant }
    }
  }
  if (mode === 'auto') {
    const parsed = report.safeParse(approval)
    if (!parsed.success || parsed.data.suiteHash !== suiteHash) { return result }
    const verified = parsed.data.clients[known]
    result.mode = 'auto'
    for (const name of assistantClasses) {
      const entry = verified.classes[name]
      if (
        entry?.complete && entry.selected !== 'manual'
        && entry.gates[entry.selected].passed && verified.all.gates[entry.selected].passed
      ) {
        result.allowedClasses[name] = entry.selected
      }
    }
  }
  return result
}

interface AssistantRequestScope {
  category: AssistantClass
  substantial: boolean
  publicSources: boolean
  query: string
  explicitSkill?: boolean
  attempted?: boolean
  graphAvailable?: boolean
}

/** Маршрут для одной цели по классу работы и разрешениям этого клиента. */
export function assistantRoute(
  { allowedClasses }: AssistantRouting,
  { category, substantial, publicSources, query, explicitSkill, attempted, graphAvailable }: AssistantRequestScope,
) {
  const mode = allowedClasses[category]
  if (!mode || !substantial || !publicSources || explicitSkill || attempted || restrictedSourceText(query)) {
    return null
  }
  const tool = mode === 'B' ? 'find_context' : classTools[category]
  return tool === 'find_context' && graphAvailable === false ? null : tool
}
