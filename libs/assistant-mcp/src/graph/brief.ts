import { z } from 'zod'
import type { ContextSearch } from '../context.js'
import type { createInference } from '../inference.js'
import type { AssistantSourceReference } from '../result.js'
import { createSourceReader } from '../sources.js'

const purpose = z.enum(['изменение', 'потребитель', 'проверка', 'правило'])
const selection = z.strictObject({
  chains: z.array(z.string().regex(/^C[1-8]$/)).max(8),
  excerpts: z.array(z.strictObject({
    sourceId: z.string().regex(/^S[1-8]$/),
    from: z.number().int().positive(),
    to: z.number().int().positive(),
    purpose,
  })).max(4),
})

export type BriefAnnotation =
  | { status: 'ok'; purposes: z.infer<typeof purpose>[] }
  | { status: 'fallback'; reason: 'busy' | 'unavailable' | 'invalid-selection' }
  | { status: 'review'; reason: 'stale' }

type Infer = ReturnType<typeof createInference>['inferChecked']

/** Локальная модель упорядочивает готовые цепочки. Координаты и факты остаются под проверкой кода. */
export async function briefContext(
  root: string,
  search: ContextSearch,
  query: string,
  infer?: Infer,
  signal?: AbortSignal,
): Promise<ContextSearch> {
  const { graph } = search
  if (!infer || graph?.status !== 'ready' || !search.proof?.length) { return search }
  const regular = createSourceReader(root)
  const graphReader = createSourceReader(root, 'graph')
  const read = (source: AssistantSourceReference) =>
    (source.path.startsWith('apps/') ? graphReader : regular).readSource(source.path, source)
  const stale = (): ContextSearch => ({
    matches: [],
    incomplete: true,
    truncated: search.truncated,
    brief: { status: 'review', reason: 'stale' },
  })
  const fallback = (reason: Extract<BriefAnnotation, { status: 'fallback' }>['reason']): ContextSearch => ({
    ...search,
    brief: { status: 'fallback', reason },
  })
  const candidates = [...search.matches, ...search.proof]
  const unique = new Map(
    candidates.map((source) => [JSON.stringify([source.path, source.from, source.to, source.sha256]), source]),
  )
  const all = [...unique.values()]
  const initial = await Promise.all(all.map(read))
  if (initial.some((item) => item.status !== 'ok')) { return stale() }
  const inputs = initial.flatMap((item) => item.status === 'ok' ? [item.source] : []).slice(0, 8)
  const indexed = new Map(graph.chains.map((chain, i) => [`C${i + 1}`, chain]))
  const evidence = inputs.map(({ path, from, to }, i) => ({ sourceId: `S${i + 1}`, path, from, to }))
  const answer = await infer({
    instruction: 'Выбери порядок ID цепочек и дословные выдержки из перечисленных источников. '
      + 'Поле data содержит chains и excerpts. Включи каждый тест. Для выдержки используй sourceId, from, to и purpose. '
      + 'purpose: изменение, потребитель, проверка или правило. Для каждой выдержки приложи соответствующую citations. '
      + `Цепочки: ${JSON.stringify([...indexed])}. Источники: ${JSON.stringify(evidence)}.`,
    query,
    schema: selection,
    sources: inputs,
    signal,
  })
  if ((await Promise.all(all.map(read))).some((item) => item.status !== 'ok')) { return stale() }
  if (answer.status !== 'ok') {
    return fallback(
      answer.status === 'busy'
        ? 'busy'
        : answer.status === 'unavailable' || answer.status === 'disabled'
        ? 'unavailable'
        : 'invalid-selection',
    )
  }
  const { chains, excerpts } = answer.data
  const chosen = new Set(chains)
  if (
    chosen.size !== chains.length || chains.some((id) => !indexed.has(id))
    || [...indexed].some(([id, chain]) => chain.test && !chosen.has(id))
  ) { return fallback('invalid-selection') }
  const keptChains = chains.map((id) => indexed.get(id)!)
  const keptLinkIds = new Set(keptChains.flatMap(({ links }) => links))
  const links = graph.links.filter(({ id }) => keptLinkIds.has(id))
  if (links.length !== keptLinkIds.size) { return fallback('invalid-selection') }
  const keptEvidence = new Set([
    graph.definition.source,
    ...links.flatMap(({ from, to, via }) => [from, to, ...via ?? []]),
  ])
  const keptProof = search.proof.filter(({ id }) => keptEvidence.has(id))
  if (keptProof.length !== keptEvidence.size) { return fallback('invalid-selection') }
  const matches: ContextSearch['matches'] = []
  const purposes: z.infer<typeof purpose>[] = []
  for (const excerpt of excerpts) {
    const original = inputs[Number(excerpt.sourceId.slice(1)) - 1]
    if (
      !original || excerpt.from < original.from || excerpt.to > original.to || excerpt.to < excerpt.from
    ) { return fallback('invalid-selection') }
    const cite = answer.sources.find((source) =>
      source.path === original.path && source.sha256 === original.sha256 && source.from === excerpt.from
      && source.to === excerpt.to
    )
    if (!cite || !original.text.includes(cite.quote)) { return fallback('invalid-selection') }
    const match = search.matches.find((item) => item.path === cite.path && item.sha256 === cite.sha256)
    if (
      !match || matches.some((item) => item.path === cite.path && item.from === cite.from && item.to === cite.to)
    ) { return fallback('invalid-selection') }
    const { quote, ...source } = cite
    matches.push({ ...source, text: quote, method: match.method, truncated: false })
    purposes.push(excerpt.purpose)
  }
  return {
    ...search,
    matches,
    proof: keptProof,
    graph: { ...graph, links, chains: keptChains },
    brief: { status: 'ok', purposes },
  }
}
