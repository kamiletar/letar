import { z } from 'zod'
import { searchDocument } from './context.js'
import type { createInference } from './inference.js'
import type { AssistantSourceReference, AssistantToolResult } from './result.js'

const MAX_BYTES = 3 * 1024
const summarySchema = z.strictObject({
  conflict: z.boolean(),
  claims: z.array(z.strictObject({
    kind: z.enum(['fact', 'opinion']),
    quote: z.string().trim().min(1).max(300),
  })).max(5),
})
const instruction = 'Выдели до пяти относящихся к вопросу выдержек. Для каждой заполни data.claims: '
  + 'kind fact или opinion и дословный quote до 300 символов. У каждого quote должна быть точная цитата в citations. '
  + 'Не перефразируй факты. Если редакции противоречат друг другу, пометь data.conflict: true и процитируй обе. '
  + 'Для конфликта со ссылками верни status ok, проверка выставит review. Если материала мало, верни ask.'

export interface SummaryRequest {
  path: string
  question: string
}

function fits(result: AssistantToolResult) {
  return Buffer.byteLength(JSON.stringify({ truncated: false, ...result })) <= MAX_BYTES
}

/** Возвращает только выдержки, для которых исходные строки и редакция проверены. */
export function createDocumentSummary(root: string, infer: ReturnType<typeof createInference>['inferChecked']) {
  return async ({ path, question }: SummaryRequest, signal: AbortSignal): Promise<AssistantToolResult> => {
    const selection = await searchDocument(root, path, question, signal)
    if (selection.status !== 'ok') {
      return { status: selection.status, data: null, sources: [] }
    }
    const fragments = selection.fragments
    if (!fragments.length) { return { status: 'ask', data: { reason: 'no-matching-section' }, sources: [] } }
    const response = await infer({
      instruction,
      schema: summarySchema,
      query: question,
      sources: fragments,
      signal,
      reuseDocumentPrefix: true,
    })
    if (response.status === 'disabled' || response.status === 'busy' || response.status === 'unavailable') {
      const sources: AssistantSourceReference[] = []
      const result: AssistantToolResult = {
        status: response.status === 'disabled' ? 'unavailable' : response.status,
        data: { reason: response.status },
        sources,
      }
      for (const { path, from, to, sha256 } of fragments) {
        sources.push({ path, from, to, sha256 })
        if (fits(result)) { continue }
        sources.pop()
        result.truncated = true
        break
      }
      return result
    }
    if (response.status !== 'ok' || !('data' in response)) {
      return { status: response.status, data: null, sources: [] }
    }
    const { claims, conflict } = response.data
    const sources: AssistantSourceReference[] = []
    const excerpts: { kind: 'fact' | 'opinion'; text: string; source: number }[] = []
    const result: AssistantToolResult = {
      status: conflict ? 'review' : 'ok',
      data: { conflict, claims: excerpts },
      sources,
    }
    for (const { quote, kind } of claims) {
      const citation = response.sources.find((candidate) => candidate.quote === quote)
      if (!citation) { return { status: 'review', data: null, sources: [] } }
      if (excerpts.some((excerpt) => excerpt.text === quote)) { continue }
      const { path, from, to, sha256 } = citation
      sources.push({ path, from, to, sha256 })
      excerpts.push({ kind, text: quote, source: sources.length - 1 })
      if (fits(result)) { continue }
      excerpts.pop()
      sources.pop()
      result.truncated = true
    }
    if (conflict && excerpts.length < 2 || !excerpts.length) {
      return { status: 'review', data: null, sources: [] }
    }
    return result
  }
}
