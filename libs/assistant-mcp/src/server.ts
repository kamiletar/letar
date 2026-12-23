import { McpServer } from '@modelcontextprotocol/server'
import { z } from 'zod'
import { graphIdentifier } from './context-graph.js'
import type { ContextRequest, ContextSearch } from './context.js'
import { logIdPattern } from './logs.js'
import type { DecisionRequest } from './memory.js'
import type { AssistantMetricTool, createMetrics } from './metrics.js'
import { type AssistantProviderStatus, assistantResult, type AssistantToolResult } from './result.js'
import type { DiffReviewRequest } from './review.js'
import type { AssistantRouting } from './routing.js'
import type { SkillRequest } from './skills.js'
import type { TestSuggestionRequest } from './suggest-tests.js'
import type { SummaryRequest } from './summary.js'
import { taskIdPattern, type TaskLookupResult } from './task-lookup.js'

export interface AssistantDependencies {
  routing?: AssistantRouting
  /** Запрашивает состояние без запуска раннера. */
  getStatus?: (signal?: AbortSignal) => AssistantProviderStatus | Promise<AssistantProviderStatus>
  getGraphStatus?: () => AssistantProviderStatus
  searchContext?: (input: ContextRequest, signal: AbortSignal) => Promise<ContextSearch>
  lookupTask?: (id: string) => Promise<TaskLookupResult>
  suggestTests?: (input: TestSuggestionRequest, signal: AbortSignal) => Promise<AssistantToolResult>
  reviewDiff?: (input: DiffReviewRequest, signal: AbortSignal) => Promise<AssistantToolResult>
  summarizeDoc?: (input: SummaryRequest, signal: AbortSignal) => Promise<AssistantToolResult>
  analyzeLogs?: (id: string, signal: AbortSignal) => Promise<AssistantToolResult>
  suggestSkill?: (input: SkillRequest, signal: AbortSignal) => Promise<AssistantToolResult>
  recallDecisions?: (input: DecisionRequest, signal: AbortSignal) => Promise<AssistantToolResult>
  prepareTask?: (id: string, signal: AbortSignal) => Promise<AssistantToolResult>
  metrics?: ReturnType<typeof createMetrics>
}

export function createAssistantMcpServer(
  {
    getStatus = () => 'unavailable',
    routing,
    getGraphStatus,
    searchContext,
    lookupTask,
    suggestTests,
    reviewDiff,
    summarizeDoc,
    analyzeLogs,
    suggestSkill,
    recallDecisions,
    prepareTask,
    metrics,
  }: AssistantDependencies = {},
) {
  const server = new McpServer({ name: 'letar-assistant', version: '0.25.0' })
  async function respond(
    tool: AssistantMetricTool,
    signal: AbortSignal,
    handle: () => Promise<
      Omit<AssistantToolResult, 'status'> & {
        status: AssistantToolResult['status'] | AssistantProviderStatus
      }
    >,
  ) {
    const result = metrics ? await metrics.measure(tool, handle, signal) : await handle()
    return assistantResult(result.status, result.data, result.sources, result.truncated)
  }
  if (routing?.variant !== 'A') {
    server.registerTool(
      'assistant_status',
      {
        description: 'Показать текущее состояние локального помощника без запуска модели.',
        inputSchema: z.strictObject({}),
      },
      (_input, extra) =>
        respond('assistant_status', extra.mcpReq.signal, async () => ({
          status: await getStatus(extra.mcpReq.signal),
          data: getGraphStatus || routing ? { ...routing, graph: getGraphStatus?.() ?? 'disabled' } : null,
          sources: [],
        })),
    )
  }
  if (searchContext) {
    server.registerTool('find_context', {
      description: 'Найти проверенные фрагменты исходников и документации Letar.',
      inputSchema: z.strictObject({
        query: z.string().trim().min(1).max(512),
        kind: z.enum(['code', 'docs', 'all']).default('all'),
        limit: z.number().int().min(1).max(8).default(5),
        target: z.strictObject({
          symbol: z.string().max(160).regex(graphIdentifier),
          path: z.string().min(1).max(1024).optional(),
          line: z.number().int().positive().optional(),
        }).optional(),
      }),
    }, (input, extra) =>
      respond('find_context', extra.mcpReq.signal, async () => {
        const { contextResponse } = await import('./context.js')
        const search = await searchContext(input, extra.mcpReq.signal)
        return contextResponse(search)
      }))
  }
  if (lookupTask) {
    server.registerTool('lookup_task', {
      description: 'Найти карточку Letar по точному номеру LT.',
      inputSchema: z.strictObject({ id: z.string().regex(taskIdPattern) }),
    }, ({ id }, extra) => respond('lookup_task', extra.mcpReq.signal, () => lookupTask(id)))
  }
  if (suggestTests) {
    server.registerTool('suggest_tests', {
      description: 'Предложить проверяемые черновики тестов для публичной функции.',
      inputSchema: z.strictObject({
        path: z.string().min(1).max(1024),
        symbol: z.string().max(160).regex(graphIdentifier),
      }),
    }, (input, extra) => respond('suggest_tests', extra.mcpReq.signal, () => suggestTests(input, extra.mcpReq.signal)))
  }
  if (reviewDiff) {
    server.registerTool('review_diff', {
      description: 'Предварительно проверить добавленные строки одного публичного файла.',
      inputSchema: z.strictObject({ path: z.string().min(1).max(1024), scope: z.enum(['staged', 'worktree']) }),
    }, (input, extra) => respond('review_diff', extra.mcpReq.signal, () => reviewDiff(input, extra.mcpReq.signal)))
  }
  if (summarizeDoc) {
    server.registerTool('summarize_doc', {
      description: 'Ответить короткими выдержками из проверенных строк одного документа Letar.',
      inputSchema: z.strictObject({
        path: z.string().min(1).max(1024).regex(/\.md$/),
        question: z.string().trim().min(1).max(512),
      }),
    }, (input, extra) => respond('summarize_doc', extra.mcpReq.signal, () => summarizeDoc(input, extra.mcpReq.signal)))
  }
  if (analyzeLogs) {
    server.registerTool(
      'analyze_logs',
      {
        description: 'Проверить диагностические строки локального журнала сборки из входной папки.',
        inputSchema: z.strictObject({ logId: z.string().regex(logIdPattern) }),
      },
      ({ logId }, extra) => respond('analyze_logs', extra.mcpReq.signal, () => analyzeLogs(logId, extra.mcpReq.signal)),
    )
  }
  if (suggestSkill) {
    server.registerTool('suggest_skill', {
      description: 'Подобрать доступный навык и показать обязательные правила для публичных путей Letar.',
      inputSchema: z.strictObject({
        query: z.string().trim().min(1).max(512),
        paths: z.array(z.string().min(1).max(1024)).max(12),
      }),
    }, (input, extra) => respond('suggest_skill', extra.mcpReq.signal, () => suggestSkill(input, extra.mcpReq.signal)))
  }
  if (recallDecisions) {
    server.registerTool(
      'recall_decisions',
      {
        description: 'Найти подтверждённые итоги в публичном архиве карточек Letar.',
        inputSchema: z.strictObject({
          query: z.string().trim().min(1).max(512),
          area: z.string().min(1).max(80).optional(),
        }),
      },
      (input, extra) =>
        respond('recall_decisions', extra.mcpReq.signal, () => recallDecisions(input, extra.mcpReq.signal)),
    )
  }
  if (prepareTask) {
    server.registerTool('prepare_task', {
      description: 'Собрать критерии, прямые зависимости и проверенный контекст карточки Letar.',
      inputSchema: z.strictObject({ id: z.string().regex(taskIdPattern) }),
    }, ({ id }, extra) => respond('prepare_task', extra.mcpReq.signal, () => prepareTask(id, extra.mcpReq.signal)))
  }
  return server
}
