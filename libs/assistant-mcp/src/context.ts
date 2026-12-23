import { spawn } from 'node:child_process'
import type { ContextEvidence, ContextGraph } from './context-graph.js'
import type { BriefAnnotation } from './graph/brief.js'
import type { GraphImpactTarget } from './graph/impact.js'
import type { AssistantSourceReference } from './result.js'
import { type AssistantSource, createSourceReader, type GraphSourceText, readSearchSources } from './sources.js'

export interface ContextRequest {
  query: string
  kind: 'code' | 'docs' | 'all'
  limit: number
  target?: GraphImpactTarget
}

export interface ContextMatch extends AssistantSource {
  method: 'rg' | 'bm25' | 'dense'
}

export interface ContextSearch {
  matches: ContextMatch[]
  incomplete: boolean
  truncated: boolean
  graph?: ContextGraph
  proof?: ContextEvidence[]
  brief?: BriefAnnotation
}

interface ContextCandidate {
  path: string
  line: number
  score: number
  method: ContextMatch['method']
}

interface SearchOptions {
  rankDocs?: (documents: GraphSourceText[], request: ContextRequest) => ContextCandidate[] | Promise<ContextCandidate[]>
  signal?: AbortSignal
}

const MAX_RG_BYTES = 32 * 1024 * 1024
const MAX_MATCHES = 4096
const MAX_RESULT_BYTES = 6 * 1024
const identifier = /^[$\w]+$/
const normalize = (body: string) => body.replace(/\r\n?/g, '\n').replace(/\n$/, '')
const order = (a: string, b: string) => a < b ? -1 : Number(a > b)

async function rankDocs(documents: GraphSourceText[], request: ContextRequest, sectionsOnly = false) {
  if (!documents.length) { return [] }
  const { Bm25, buildIndex, docCards, hybridHits } = await import('@letar/scout')
  const cards = documents.flatMap(({ path, body }) => {
    const all = docCards({ path, markdown: body })
    return sectionsOnly && all.length > 1 ? all.filter((card) => card.kind === 'section') : all
  })
  const { hits } = await hybridHits(new Bm25(buildIndex(cards)), request.query, {})
  return hits.map(({ card, score }) => ({ path: card.path, line: card.line, score, method: 'bm25' as const }))
}

/** Тот же поиск Scout по разделам строго одного разрешённого файла. */
export async function searchDocument(root: string, path: string, query: string, signal?: AbortSignal) {
  const { sources, skipped } = await readSearchSources(root, 'docs', path)
  const [document] = sources
  if (signal?.aborted) { return { status: 'unavailable' as const } }
  if (!document) { return { status: skipped.changed ? 'review' as const : 'missing' as const } }
  const { parseSections } = await import('@letar/scout')
  const candidates = await rankDocs(sources, { query, kind: 'docs', limit: 3 }, true)
  const boundaries = parseSections(document.body).map(({ line }) => line)
  const reader = createSourceReader(root)
  const fragments: AssistantSource[] = []
  for (const { line } of candidates.slice(0, 3).sort((a, b) => a.line - b.line)) {
    const next = boundaries.find((boundary) => boundary > line)
    const result = await reader.readSource(path, {
      from: line,
      to: next ? next - 1 : undefined,
      sha256: document.sha256,
    })
    if (signal?.aborted) { return { status: 'unavailable' as const } }
    if (result.status !== 'ok') { return { status: 'review' as const } }
    fragments.push(result.source)
  }
  return { status: 'ok' as const, fragments }
}

function codeScore(query: string, line: string) {
  if (!identifier.test(query)) { return 2 }
  const escaped = query.replaceAll('$', '\\$')
  const words = new RegExp(`(?<![$\\w])${escaped}(?![$\\w])`)
  if (!words.test(line)) { return 0 }
  const declaration = new RegExp(
    `^\\s*(?:(?:export|default|async|declare)\\s+)*(?:function|class|interface|type|(?:const|let|var))\\s+${escaped}(?![$\\w])`,
  )
  return declaration.test(line) ? 4 : 2
}

function ripgrep(input: string, query: string, signal?: AbortSignal) {
  return new Promise<{ lines: number[]; incomplete: boolean }>((resolve) => {
    const child = spawn('rg', [
      '--fixed-strings',
      '--line-number',
      '--no-heading',
      '--color=never',
      '--max-count',
      String(MAX_MATCHES),
      '-o',
      '-e',
      query,
      '-',
    ], {
      shell: false,
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'ignore'],
      signal,
      timeout: 3500,
    })
    const output: Buffer[] = []
    let length = 0
    child.stdout.on('data', (buffer: Buffer) => {
      length += buffer.length
      if (length <= 3 * 1024 * 1024) { output.push(buffer) }
      else { child.kill() }
    })
    child.stdin.on('error', () => undefined)
    child.on('error', () => resolve({ lines: [], incomplete: true }))
    child.on('close', (code) => {
      const lines = [
        ...new Set(
          Buffer.concat(output).toString('utf8').split('\n').flatMap((line) => {
            const match = /^(\d+):/.exec(line)
            return match ? [Number(match[1])] : []
          }),
        ),
      ]
      resolve({
        lines,
        incomplete: code !== 0 && code !== 1 || lines.length >= MAX_MATCHES || length > 3 * 1024 * 1024,
      })
    })
    child.stdin.end(input, 'utf8')
  })
}

async function rankCode(files: readonly GraphSourceText[], query: string, signal?: AbortSignal) {
  const ranges: Array<{ path: string; start: number; end: number; lines: string[] }> = []
  let start = 1
  let total = 0
  let incomplete = false
  const input: string[] = []
  for (const file of files) {
    const body = normalize(file.body)
    const bytes = Buffer.byteLength(body) + 1
    if (total + bytes > MAX_RG_BYTES) {
      incomplete = true
      break
    }
    total += bytes
    const lines = body.split('\n')
    const end = start + lines.length - 1
    ranges.push({ path: file.path, start, end, lines })
    start = end + 1
    input.push(body + '\n')
  }
  if (!input.length) { return { candidates: [], incomplete } }
  const ranked = await ripgrep(input.join(''), query, signal)
  const candidates: ContextCandidate[] = []
  let nextRange = 0
  for (const absoluteLine of ranked.lines.sort((a, b) => a - b)) {
    while (ranges[nextRange] && ranges[nextRange]!.end < absoluteLine) { nextRange++ }
    const range = ranges[nextRange]
    if (!range || absoluteLine < range.start) { continue }
    const index = absoluteLine - range.start
    candidates.push({ path: range.path, line: index + 1, score: codeScore(query, range.lines[index]!), method: 'rg' })
  }
  return { candidates, incomplete: incomplete || ranked.incomplete }
}

/** Поиск по проверенным локальным текстам. rg получает содержимое через stdin и не открывает файлы. */
export async function searchBase(
  root: string,
  request: ContextRequest,
  options: SearchOptions = {},
): Promise<ContextSearch> {
  const { signal } = options
  if (signal?.aborted) { return { matches: [], incomplete: true, truncated: false } }
  const { sources, skipped } = await readSearchSources(root, request.kind)
  const sorted = sources.sort((a, b) => order(a.path, b.path))
  const sourceByPath = new Map(sorted.map((source) => [source.path, source]))
  const docs = sorted.filter(({ path }) => path.endsWith('.md'))
  const query = request.query.replace(/\s+/g, ' ').trim()
  const [code, rankedDocs] = await Promise.all([
    rankCode(sorted.filter(({ path }) => !path.endsWith('.md')), query, signal),
    (options.rankDocs ?? rankDocs)(docs, request),
  ])
  const candidates = [...code.candidates, ...rankedDocs].sort((a, b) =>
    b.score - a.score || order(a.path, b.path) || a.line - b.line
  )
  const physical = createSourceReader(root)
  const apps = createSourceReader(root, 'graph')
  const matches: ContextMatch[] = []
  let incomplete = code.incomplete || skipped.changed > 0 || skipped.unreadable > 0 || skipped.unsafe > 0
    || skipped.index > 0 || skipped.oversize > 0
  let truncated = false
  for (const candidate of candidates) {
    if (signal?.aborted) { return { matches: [], incomplete: true, truncated: false } }
    const source = sourceByPath.get(candidate.path)
    if (!source) {
      incomplete = true
      continue
    }
    if (
      matches.some((other) =>
        other.path === candidate.path && other.from <= candidate.line && other.to >= candidate.line
      )
    ) { continue }
    if (matches.length >= request.limit) {
      truncated = true
      break
    }
    const reader = candidate.path.startsWith('apps/') ? apps : physical
    const result = await reader.readSource(candidate.path, {
      from: candidate.line,
      to: candidate.line + (candidate.method === 'rg' ? 0 : 3),
      sha256: source.sha256,
    })
    if (result.status !== 'ok') {
      incomplete = true
      continue
    }
    const limited = Buffer.from(result.source.text).subarray(0, 420).toString('utf8').replace(/\ufffd$/, '')
    matches.push({
      ...result.source,
      text: limited,
      method: candidate.method,
      truncated: result.source.truncated || limited !== result.source.text,
    })
  }
  return { matches, incomplete, truncated }
}

export interface ContextResponseData {
  matches: ContextMatch[]
  incomplete: boolean
  message?: string
  graph?: ContextGraph
  brief?: BriefAnnotation
}

export function contextResponse(search: ContextSearch) {
  const data: ContextResponseData = {
    matches: [],
    incomplete: search.incomplete,
    ...(search.graph ? { graph: search.graph } : {}),
    ...(search.brief ? { brief: search.brief } : {}),
  }
  const sources: Array<AssistantSourceReference & { id?: string }> = [...search.proof ?? []]
  let truncated = search.truncated
  let status: 'ok' | 'missing' | 'ask' | 'review' = search.brief?.status === 'review'
    ? 'review'
    : search.graph?.status === 'ask'
    ? 'ask'
    : 'ok'
  for (const match of search.matches) {
    const { path, from, to, sha256 } = match
    const source = sources.some((entry) =>
        entry.path === path && entry.from === from && entry.to === to && entry.sha256 === sha256
      )
      ? undefined
      : { path, from, to, sha256 }
    const nextData = { ...data, matches: [...data.matches, match] }
    if (
      Buffer.byteLength(
        JSON.stringify({ status, data: nextData, sources: source ? [...sources, source] : sources, truncated: false }),
      )
        > MAX_RESULT_BYTES
    ) {
      truncated = true
      break
    }
    if (source) { sources.push(source) }
    data.matches.push(match)
    truncated ||= match.truncated
  }
  if (status !== 'review' && !data.matches.length && (!data.graph || data.graph.status === 'fallback')) {
    status = 'missing'
    data.message = 'В проверенной области совпадений нет.'
  }
  return { status, data, sources, truncated }
}

export { collectContext } from './context-graph.js'
