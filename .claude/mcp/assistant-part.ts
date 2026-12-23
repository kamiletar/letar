import { lstatSync, readFileSync, realpathSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import {
  assistantClasses,
  assistantRoute,
  briefContext,
  createAssistantMcpServer as createServer,
  createContextTools,
  createDecisionSearch,
  createDiffReview,
  createDocumentSummary,
  createInference,
  createLogAnalysis,
  createMetrics,
  createSkillSelection,
  createTaskBrief,
  createTaskLookup,
  createTestSuggestions,
  resolveAssistantRouting,
  type RoutingSettings,
} from '../../libs/assistant-mcp/src/index.ts'
import { matchingRules, nestedInstructions } from '../../scripts/agent-rules.mjs'
import { createPilotSuite } from '../../scripts/assistant/pilot-cases.mjs'
import { parseTask, sectionText } from '../../scripts/tasks.mjs'

function pilotApproval(root: string) {
  try {
    const path = resolve(realpathSync(root), '.claude/artifacts/letar-assistant/pilot/report.json')
    const info = lstatSync(path)
    if (!info.isFile() || info.size > 1024 * 1024 || relative(path, realpathSync(path))) { return undefined }
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch {
    return undefined
  }
}

interface AdapterOptions {
  root?: string
  settings?: RoutingSettings
  metricsEnabled?: boolean
  invoke?: Parameters<typeof createInference>[0]['invoke']
}

/** Адаптер корневых источников Letar для общего stdio-сервера. */
export function createAssistantMcpServer(
  {
    root = resolve(import.meta.dir, '../..'),
    settings,
    metricsEnabled,
    invoke,
  }: AdapterOptions = {},
) {
  const mode = process.env.LETAR_ASSISTANT_MODE
  const routing = resolveAssistantRouting(
    settings ?? {
      mode,
      client: process.env.LETAR_ASSISTANT_CLIENT,
      variant: process.env.LETAR_ASSISTANT_VARIANT,
      ...(mode === 'auto' ? { approval: pilotApproval(root), suiteHash: createPilotSuite().sha256 } : {}),
    },
  )
  const permitted = new Set(
    assistantClasses.map((category) =>
      assistantRoute(routing, { category, substantial: true, publicSources: true, query: '' })
    ),
  )
  const c = Object.values(routing.allowedClasses).includes('C')
  const b = Object.values(routing.allowedClasses).includes('B')
  if (!b && !c) { return createServer({ routing, getStatus: () => 'disabled' }) }
  const inference = createInference({ root, enabled: c, invoke })
  const context = createContextTools(root, { graphEnabled: true })
  const briefSearch: typeof context.searchContext = async (request, signal) => {
    const result = await context.searchContext(request, signal)
    return briefContext(root, result, request.query, inference.inferChecked, signal)
  }
  const parser = { parseTask, sectionText }
  const lookupTask = createTaskLookup(root, parser)
  const recallDecisions = createDecisionSearch(root, new URL('../../scripts/tasks.mjs', import.meta.url).href)
  const suggestSkill = createSkillSelection(root, {
    infer: inference.inferChecked,
    rules: (paths, sources) => [
      ...nestedInstructions(paths, root, sources),
      ...matchingRules(paths, root, sources).map((name: string) => `.claude/rules/${name}`),
    ],
  })
  return createServer({
    routing,
    getGraphStatus: context.getGraphStatus,
    getStatus: inference.getStatus,
    searchContext: permitted.has('find_context')
      ? routing.allowedClasses.code === 'C' ? briefSearch : context.searchContext
      : undefined,
    metrics: createMetrics({
      root,
      enabled: metricsEnabled ?? (routing.mode === 'pilot' || process.env.LETAR_ASSISTANT_METRICS === '1'),
      mode: c ? 'local' : 'graph',
      variant: routing.variant === 'B' || routing.variant === 'C' ? routing.variant : null,
    }),
    suggestTests: permitted.has('suggest_tests')
      ? createTestSuggestions(root, { search: context.searchContext, infer: inference.inferChecked })
      : undefined,
    reviewDiff: permitted.has('review_diff')
      ? createDiffReview(root, { search: context.searchContext, infer: inference.inferChecked })
      : undefined,
    summarizeDoc: permitted.has('summarize_doc') ? createDocumentSummary(root, inference.inferChecked) : undefined,
    analyzeLogs: permitted.has('analyze_logs') ? createLogAnalysis(root, inference.inferChecked) : undefined,
    recallDecisions: permitted.has('recall_decisions') ? recallDecisions : undefined,
    suggestSkill: permitted.has('suggest_skill') ? suggestSkill : undefined,
    lookupTask: permitted.has('prepare_task') ? lookupTask : undefined,
    prepareTask: permitted.has('prepare_task')
      ? createTaskBrief(root, {
        lookup: lookupTask,
        parse: parser,
        search: briefSearch,
        skill: suggestSkill,
        memory: recallDecisions,
        provider: inference.getStatus,
        owner: process.env.LETAR_ASSISTANT_OWNER,
      })
      : undefined,
  })
}
