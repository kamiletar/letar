import { z } from 'zod'
import type { createInference } from './inference.js'
import { noteQualityOutcome } from './metrics.js'
import type { AssistantToolResult } from './result.js'
import { readAssistantLog, restrictedSourceText } from './sources.js'

const MAX_DIAGNOSTIC_BYTES = 12 * 1024
export const logIdPattern = /^[A-Za-z0-9_-]{1,64}$/
const workspace = String.raw`(?:apps|libs)/(?:[A-Za-z0-9_-]{1,48}/){0,3}[A-Za-z0-9_-]{1,48}`
const version = String.raw`(?:v?\d{1,9}\.\d{1,9}\.\d{1,9}(?:[-+][A-Za-z0-9.-]{1,32})?|—)`
const difference = new RegExp(String.raw`^(${workspace}): version package\.json=(${version}) lock=(${version})$`)
const dependency = new RegExp(
  String
    .raw`^(${workspace}|\(корень\)): (?:dependencies|devDependencies|peerDependencies|optionalDependencies) — .+$`,
)
const malformedWorkspace = new RegExp(`^(${workspace}): version `)
const lockLike = /(?:package\.json=|: version |(?:dev|peer|optional)?dependencies — )/i
const sensitive =
  /(?:authorization|cookie|password|passwd|secret|token|api[_-]?key|bearer|e-?mail)\s*[:= ]|[\w.+-]+@[\w.-]+\.[a-z]{2,}|\b(?:\d{1,3}\.){3}\d{1,3}\b|(?:\+\d[\d ()-]{8,}\d)/i
// eslint-disable-next-line no-control-regex
const ansi = /\x1b\[[0-?]*[ -/]*[@-~]/g
const diagnosticCode = /\b(?:TS[1-9]\d{3}|ERR_[A-Z_]{2,40}|EACCES|ENOENT|ENOSPC|EPERM)\b/
const versionFinding = z.strictObject({
  result: z.literal('diff'),
  path: z.string().max(250),
  packageVersion: z.string().max(68),
  lockVersion: z.string().max(68),
})
const logDecision = z.discriminatedUnion('result', [
  versionFinding,
  z.strictObject({ result: z.literal('ok') }),
  z.strictObject({ result: z.literal('clarify') }),
  z.strictObject({ result: z.literal('review') }),
])
type LockDecision = z.infer<typeof logDecision>
export const logModelInstruction =
  'Классифицируй строки compareLock. Заполни data по контракту diff (path, packageVersion, lockVersion), '
  + 'ok (изменились только зависимости), clarify (несколько путей), review (формат или версии противоречат). '
  + 'Укажи только поля контракта без команд. Источники в citations не требуются.'
type LockDiff = z.infer<typeof versionFinding>
type Finding = { line: number; occurrences: number; diagnostic: string }

function lockDiff(text: string): LockDiff | undefined {
  const match = difference.exec(text)
  if (!match) { return undefined }
  return { result: 'diff', path: match[1]!, packageVersion: match[2]!, lockVersion: match[3]! }
}

/** Контракт compareLock для проверенных строк. Повторы сворачивает вызывающая сторона. */
export function diagnoseLock(lines: readonly string[]): LockDecision {
  const paths = new Map<string, LockDiff>()
  for (const line of lines) {
    const diff = lockDiff(line)
    if (diff) {
      if (paths.has(diff.path) || diff.packageVersion === diff.lockVersion) { return { result: 'review' } }
      paths.set(diff.path, diff)
    } else if (!dependency.test(line)) { return { result: 'review' } }
  }
  if (paths.size > 1) { return { result: 'clarify' } }
  return paths.values().next().value ?? { result: 'ok' }
}

function evidence(body: string) {
  const lock = new Map<string, Finding>()
  const others = new Map<string, Finding>()
  let malformed = false
  let truncated = false
  let bytes = 0
  for (const [index, raw] of body.split(/\r?\n/).entries()) {
    const line = index + 1
    const text = raw.replace(ansi, '').trim()
    if (!text) { continue }
    const isLock = lockLike.test(text)
    if (restrictedSourceText(text) || sensitive.test(text)) {
      malformed ||= isLock
      continue
    }
    const dependencyPath = dependency.exec(text)?.[1]
    const version = lockDiff(text)
    const invalidVersionPath = !version && malformedWorkspace.exec(text)?.[1]
    if (isLock && !version && !dependencyPath) { malformed = true }
    const code = diagnosticCode.exec(text)?.[0]
    const diagnostic = version
      ? text
      : dependencyPath
      ? `Расхождение зависимости workspace ${dependencyPath}`
      : invalidVersionPath
      ? `Неполная диагностика версии workspace ${invalidVersionPath}`
      : code
      ? `Код диагностики ${code}`
      : undefined
    if (!diagnostic) { continue }
    const group = isLock ? lock : others
    // Для похожих диагностик зависимости значения не нужны. В версии сохраняем обе стороны.
    const found = group.get(diagnostic)
    if (found) {
      found.occurrences++
      continue
    }
    const length = Buffer.byteLength(diagnostic) + 100
    if (bytes + length > MAX_DIAGNOSTIC_BYTES) {
      truncated = true
      continue
    }
    bytes += length
    group.set(diagnostic, { line, occurrences: 1, diagnostic })
  }
  const versions = [...lock.keys()].filter((line) => difference.test(line))
  const lockDecision = malformed || truncated && lock.size
    ? { result: 'review' as const }
    : lock.size
    ? diagnoseLock(versions)
    : undefined
  return { lockDecision, findings: [...lock.values(), ...others.values()], truncated }
}

/** Тот же очищенный ввод для обучения и независимой оценки. */
export function logModelQuery(body: string) {
  return JSON.stringify(evidence(body).findings)
}

function equalDecision(expected: LockDecision, actual: LockDecision) {
  return expected.result === 'diff'
    ? actual.result === 'diff' && expected.path === actual.path && expected.packageVersion === actual.packageVersion
      && expected.lockVersion === actual.lockVersion
    : actual.result === expected.result
}

export function createLogAnalysis(root: string, infer: ReturnType<typeof createInference>['inferChecked']) {
  return async (logId: string, signal: AbortSignal): Promise<AssistantToolResult> => {
    if (!logIdPattern.test(logId)) { return { status: 'missing', data: null, sources: [] } }
    const loaded = await readAssistantLog(root, logId)
    if ('reason' in loaded) { return { status: 'missing', data: { reason: loaded.reason }, sources: [] } }
    if (signal.aborted) { return { status: 'unavailable', data: null, sources: [] } }
    const { lockDecision, findings, truncated } = evidence(loaded.source.body)
    const output = {
      diagnosis: lockDecision ?? null,
      findings: findings.slice(0, 3),
      nextCheck: lockDecision ? 'compare-workspace-manifest' : 'inspect-diagnostic-code',
    }
    if (lockDecision?.result === 'clarify') { return { status: 'ask', data: output, sources: [], truncated } }
    if (lockDecision?.result === 'review' || !findings.length) {
      return { status: 'review', data: output, sources: [], truncated }
    }
    if (!lockDecision) { return { status: 'review', data: output, sources: [], truncated } }
    const proposal = await infer({
      instruction: logModelInstruction,
      query: JSON.stringify(findings),
      schema: logDecision,
      sources: [],
      operation: 'analyze_logs',
      signal,
    })
    const current = await readAssistantLog(root, logId)
    if ('reason' in current || current.source.sha256 !== loaded.source.sha256) {
      return { status: 'review', data: { reason: 'stale' }, sources: [] }
    }
    if (proposal.status === 'ok' && 'data' in proposal) {
      if (!equalDecision(lockDecision, proposal.data)) {
        noteQualityOutcome('wrong_key')
        return { status: 'review', data: output, sources: [], truncated }
      }
      noteQualityOutcome('verified')
    }
    return {
      status: proposal.status === 'review' ? 'review' : 'ok',
      data: { ...output, modelStatus: proposal.status },
      sources: [],
      truncated: truncated || findings.length > 3,
    }
  }
}
