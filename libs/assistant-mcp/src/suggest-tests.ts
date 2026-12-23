import { z } from 'zod'
import type { ContextRequest, ContextSearch } from './context.js'
import type { createInference } from './inference.js'
import type { AssistantToolResult } from './result.js'
import { type AssistantSource, createSourceReader } from './sources.js'

export interface TestSuggestionRequest {
  path: string
  symbol: string
}

type Inference = ReturnType<typeof createInference>['inferChecked']

interface TestExample {
  path: string
  kind: 'related' | 'style'
  chain?: string[]
}

const proposals = z.strictObject({
  proposals: z.array(z.strictObject({
    input: z.string().min(1).max(240),
    expected: z.string().min(1).max(360),
    basisLine: z.number().int().positive(),
    draft: z.string().min(1).max(1200),
  })).max(3),
})

const testFile = /(?:\/__tests__\/|\.(?:test|spec)\.[cm]?[jt]sx?$)/
const normalize = (text: string) => text.replace(/\s+/g, '')

export function createTestSuggestions(root: string, {
  search,
  infer,
}: { search: (input: ContextRequest, signal?: AbortSignal) => Promise<ContextSearch>; infer: Inference }) {
  const reader = createSourceReader(root, 'graph')
  return async ({ path, symbol }: TestSuggestionRequest, signal?: AbortSignal): Promise<AssistantToolResult> => {
    const none = (status: AssistantToolResult['status'], message: string) => ({
      status,
      data: { message, proposals: [] },
      sources: [],
    })
    const initial = await reader.readSource(path)
    if (initial.status !== 'ok') { return none(initial.status, 'Исходник недоступен для чтения.') }
    const context = await search({ query: symbol, kind: 'code', limit: 8, target: { path, symbol } }, signal)
    if (context.graph?.status === 'ask') { return none('ask', 'Уточни определение функции в указанном файле.') }
    const { extractFacts } = await import('./graph/symbols.js')
    const byId = new Map(context.proof?.map((source) => [source.id, source]))
    const graph = context.graph?.status === 'ready' ? context.graph : undefined
    const selected = graph && byId.get(graph.definition.source)
    if (selected && (selected.path !== path || selected.sha256 !== initial.source.sha256)) {
      return none('review', 'Снимок функции изменился.')
    }

    let line = selected?.from
    if (line === undefined) {
      const candidates = context.matches.filter((match) =>
        match.path === path && match.sha256 === initial.source.sha256
      )
        .map(({ from }) => from)
      for (const from of [...new Set([1, ...candidates])]) {
        const body = from === 1
          ? initial
          : await reader.readSource(path, { from, to: from + 20, sha256: initial.source.sha256 })
        if (body.status !== 'ok') { continue }
        const matches = extractFacts({ path, body: body.source.text }).definitions.filter((item) =>
          item.name === symbol
          && (item.kind === 'function' || item.kind === 'arrow' || item.kind === 'method')
        )
        if (matches.length > 1) { return none('ask', 'Найдено несколько определений в указанном файле.') }
        if (matches[0]) {
          line = from + matches[0].line - 1
          break
        }
      }
    }
    if (!line) { return none('missing', 'Определение не найдено в проверенных фрагментах файла.') }
    const definition = await reader.readSource(path, { from: line, to: line + 32, sha256: initial.source.sha256 })
    if (definition.status !== 'ok') { return none('review', 'Снимок функции изменился.') }

    const examples: TestExample[] = []
    const sources: AssistantSource[] = [definition.source]
    const inspect = async (item: TestExample, source: { path: string; from: number; sha256: string }) => {
      if (examples.some((previous) => previous.path === item.path) || examples.length >= 3) { return }
      const evidence = await reader.readSource(source.path, {
        from: Math.max(1, source.from - 5),
        to: source.from + 12,
        sha256: source.sha256,
      })
      if (evidence.status === 'ok') {
        examples.push(item)
        sources.push(evidence.source)
      }
    }
    if (graph) {
      const links = new Map(graph.links.map((link) => [link.id, link]))
      for (const chain of graph.chains.filter((chain) => chain.test)) {
        const ordered = chain.links.flatMap((id) => {
          const link = links.get(id)
          return link ? [byId.get(link.from), byId.get(link.to)] : []
        }).filter((item) => item !== undefined)
        const first = ordered[0]
        if (first && testFile.test(first.path) && ordered.at(-1)?.path === path) {
          await inspect(
            { path: first.path, kind: 'related', chain: [...new Set(ordered.map(({ path }) => path))] },
            first,
          )
        }
      }
    } else {
      for (const sample of context.matches.filter((match) => testFile.test(match.path))) {
        await inspect({ path: sample.path, kind: 'style' }, sample)
      }
    }

    const answer = await infer({
      instruction:
        'Предложи до трёх черновиков тестов. Поле data содержит proposals с полями input, expected, basisLine и draft. '
        + 'basisLine указывает строку определения в S1. Приложи цитату из S1. Используй только подтверждённые импорты и новые входы.',
      query: `Проверь граничные исходы ${symbol}. Подтверждённые примеры: ${JSON.stringify(examples)}.`,
      schema: proposals,
      sources,
      signal,
    })
    const base = {
      draft: true,
      examples,
      incomplete: context.incomplete || !graph,
      coverage: 'Статические связи не подтверждают покрытие веток.',
    }
    if (answer.status !== 'ok') {
      return {
        status: answer.status === 'disabled' ? 'unavailable' : answer.status,
        data: { ...base, proposals: [] },
        sources: [],
      }
    }

    const knownImports = new Set(
      sources.flatMap((source) =>
        extractFacts({ path: source.path, body: source.text }).modules.map(({ specifier, imported }) =>
          JSON.stringify([specifier, imported])
        )
      ),
    )
    const oldTests = sources.slice(1).map(({ text }) => normalize(text))
    const usedInputs = new Set<string>()
    const accepted: z.infer<typeof proposals>['proposals'] = []
    for (const proposal of answer.data.proposals) {
      const input = normalize(proposal.input)
      if (
        !answer.sources.some((source) =>
          source.path === path && source.from <= proposal.basisLine && source.to >= proposal.basisLine
        )
        || usedInputs.has(input) || oldTests.some((test) =>
          test.includes(normalize(proposal.draft)) || test.includes(`${symbol}(${input})`)
        )
      ) { continue }
      const draft = extractFacts({ path: 'draft.spec.ts', body: proposal.draft })
      if (
        draft.incomplete || draft.unknown.some(({ reason }) => reason === 'dynamic' || reason === 'module')
        || draft.modules.some(({ specifier, imported }) => !knownImports.has(JSON.stringify([specifier, imported])))
      ) { continue }
      usedInputs.add(input)
      accepted.push(proposal)
    }
    const references = sources.map(({ path, from, to, sha256 }) => ({ path, from, to, sha256 }))
    return { status: accepted.length ? 'ok' : 'review', data: { ...base, proposals: accepted }, sources: references }
  }
}
