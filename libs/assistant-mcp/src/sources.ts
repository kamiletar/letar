import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { type BigIntStats, constants } from 'node:fs'
import { lstat, open, realpath } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'
import { promisify } from 'node:util'
import type { AssistantSourceReference } from './result.js'

const git = promisify(execFile)
const MAX_SOURCE_BYTES = 1024 * 1024
const MAX_FRAGMENT_BYTES = 12 * 1024
const MAX_FRAGMENT_LINES = 120
const graphExtension = /\.(?:[cm]?ts|tsx|[cm]?js|jsx)$/i
const codeExtension = /\.(?:[cm]?ts|tsx|[cm]?js|jsx|py|sh|ps1|sql|zmodel)$/i
const markdownRoots = ['.claude/docs/', '.claude/rules/', '.agents/skills/', 'tasks/']
const graphExcluded = new Set([
  'node_modules',
  'dist',
  'build',
  'out',
  'out-tsc',
  'generated',
  '__generated__',
  'coverage',
])
const reservedSegment = /^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i
// Управляющие символы запрещены в пути, а в тексте разрешены только табуляция и переносы строк.
// eslint-disable-next-line no-control-regex
const invalidPathCharacter = /[<>:"\\|?*\x00-\x1f]|[ .]$/
// eslint-disable-next-line no-control-regex
const binaryCharacter = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/
const secretPatterns = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\b(?:gh[pousr]_[a-z0-9]{20,}|github_pat_[a-z0-9_]{30,}|sk-(?:proj-)?[a-z0-9_-]{20,}|xox[baprs]-[a-z0-9-]{12,}|AKIA[A-Z0-9]{16})\b/i,
  /\b[\w-]*(?:password|passwd|secret|token|api[_-]?key|private[_-]?key)[\w-]*["']?\s*[:=]\s*(?:["'`][^"'`\s]{6,}["'`]|[A-Za-z0-9_.-]{12,}(?=\s|$))/i,
  /\bBearer\s+[A-Za-z0-9._~+/-]{12,}/i,
  /\b[a-z][a-z0-9+.-]*:\/\/[^\s/:@]+:[^\s/@]+@/i,
]

export interface AssistantSourceRange {
  from?: number
  to?: number
  /** Отпечаток файла, показанный в предыдущем ответе. */
  sha256?: string
}

export interface AssistantSource extends AssistantSourceReference {
  text: string
  truncated: boolean
}

export type AssistantSourceRead = { status: 'ok'; source: AssistantSource } | { status: 'missing' | 'review' }
export type GraphSourceRejection = 'submodule' | 'index' | 'policy' | 'unsafe' | 'oversize' | 'unreadable' | 'changed'
export interface GraphSourceText {
  path: string
  sha256: string
  body: string
}

function portablePath(path: string) {
  return path.length <= 1024
    && path.split('/').every((segment) =>
      segment && segment !== '.' && segment !== '..' && !invalidPathCharacter.test(segment)
      && !reservedSegment.test(segment) && !/^\.(?:git|env)/i.test(segment)
    )
}

function allowedPath(path: string, profile: 'default' | 'graph') {
  if (!portablePath(path)) { return false }
  if (profile === 'graph') {
    return /^(?:apps|libs|scripts)\//.test(path) && !path.split('/').some((part) =>
      part.startsWith('.') || graphExcluded.has(part.toLowerCase())
    )
      && (graphExtension.test(path) || /^(?:apps|libs|scripts)\/[^/]+\/package\.json$/.test(path))
  }
  if (path === 'AGENTS.md' || path === 'CLAUDE.md') { return true }
  if (markdownRoots.some((prefix) => path.startsWith(prefix))) { return /\.md$/i.test(path) }
  return (path.startsWith('libs/') || path.startsWith('scripts/')) && codeExtension.test(path)
}

function gitOptions(cwd: string, maxBuffer = 128 * 1024) {
  const env = { ...process.env }
  for (const name of Object.keys(env)) {
    if (name.toUpperCase().startsWith('GIT_')) { delete env[name] }
  }
  return { cwd, env, timeout: 10_000, maxBuffer, windowsHide: true }
}

export async function readSourceGit(cwd: string, args: string[], maxBuffer: number) {
  const { stdout } = await git('git', args, { ...gitOptions(cwd, maxBuffer), encoding: 'buffer' })
  const text = new TextDecoder('utf-8', { fatal: true }).decode(stdout)
  return { text, sha256: createHash('sha256').update(stdout).digest('hex') }
}

export function restrictedSourceText(body: string) {
  return binaryCharacter.test(body) || secretPatterns.some((pattern) => pattern.test(body))
}

async function trackedFile(root: string, path: string) {
  const options = gitOptions(root)
  const { stdout: prefix } = await git('git', ['rev-parse', '--show-prefix'], options)
  if (prefix.trim() !== '') { return false }
  const { stdout } = await git('git', ['--literal-pathspecs', 'ls-files', '--stage', '-z', '--', path], options)
  const tab = stdout.indexOf('\t')
  return tab > 0 && /^100(?:644|755) [a-f0-9]+ 0$/.test(stdout.slice(0, tab)) && stdout.slice(tab + 1) === path + '\0'
}

async function configuredSubmodules(root: string) {
  const path = join(root, '.gitmodules')
  const info = await lstat(path).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') { return null }
    throw error
  })
  if (!info) { return [] }
  if (!info.isFile() || info.nlink !== 1 || info.size > 128 * 1024 || relative(path, await realpath(path)) !== '') {
    throw new Error('Небезопасный перечень подмодулей.')
  }
  const { stdout } = await git('git', [
    'config',
    '--no-includes',
    '--null',
    '--file',
    path,
    '--get-regexp',
    '^submodule\\..*\\.path$',
  ], gitOptions(root))
    .catch((error: NodeJS.ErrnoException & { stderr?: string }) => {
      if (Number(error.code) === 1 && !error.stderr) { return { stdout: '' } }
      throw error
    })
  return stdout.split('\0').filter(Boolean).map((entry) => {
    const modulePath = entry.slice(entry.indexOf('\n') + 1)
    if (!portablePath(modulePath)) { throw new Error('Недопустимый путь подмодуля.') }
    return modulePath.toLowerCase()
  })
}

function insideSubmodule(path: string, submodules: readonly string[]) {
  const normalized = path.toLowerCase()
  return submodules.some((parent) => normalized === parent || normalized.startsWith(parent + '/'))
}

async function inspectPath(
  root: string,
  path: string,
  segments: string[],
  directories?: Map<string, Promise<boolean>>,
) {
  let current = root
  for (const segment of segments.slice(0, -1)) {
    current = join(current, segment)
    let check = directories?.get(current)
    if (!check) {
      check = lstat(current).then((info) => info.isDirectory())
      directories?.set(current, check)
    }
    if (!await check) { return null }
  }
  const info = await lstat(path, { bigint: true })
  if (!info.isFile() || info.nlink !== 1n || relative(path, await realpath(path)) !== '') { return null }
  return info
}

function sameFile(left: BigIntStats, right: BigIntStats) {
  return right.isFile() && right.nlink === 1n && left.ino === right.ino && left.dev === right.dev
    && left.size === right.size && left.ctimeNs === right.ctimeNs && left.mtimeNs === right.mtimeNs
}

type VerifiedFile = { source: GraphSourceText } | { reason: 'unsafe' | 'oversize' | 'unreadable' | 'changed' }

async function verifiedFile(
  root: string,
  path: string,
  directories?: Map<string, Promise<boolean>>,
  { maxBytes = MAX_SOURCE_BYTES, allowRestrictedText = false } = {},
): Promise<VerifiedFile> {
  const segments = path.split('/')
  const absolute = join(root, ...segments)
  try {
    const expected = await inspectPath(root, absolute, segments, directories)
    if (!expected) { return { reason: 'unsafe' } }
    if (expected.size > maxBytes) { return { reason: 'oversize' } }

    const flags = constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0)
    await using file = await open(absolute, flags)
    if (!sameFile(expected, await file.stat({ bigint: true }))) { return { reason: 'changed' } }
    const bytes = Buffer.alloc(Number(expected.size) + 1)
    let offset = 0
    while (offset < bytes.length) {
      const { bytesRead } = await file.read(bytes, offset, bytes.length - offset, offset)
      if (bytesRead === 0) { break }
      offset += bytesRead
    }
    const current = await inspectPath(root, absolute, segments, directories).catch(() => null)
    if (
      offset !== Number(expected.size) || !current || !sameFile(expected, current)
      || !sameFile(expected, await file.stat({ bigint: true }))
    ) { return { reason: 'changed' } }

    const content = bytes.subarray(0, offset)
    const body = new TextDecoder('utf-8', { fatal: true }).decode(content)
    if (!allowRestrictedText && restrictedSourceText(body)) {
      return { reason: 'unsafe' }
    }
    return { source: { path, sha256: createHash('sha256').update(content).digest('hex'), body } }
  } catch (error) {
    return { reason: error instanceof TypeError ? 'unsafe' : 'unreadable' }
  }
}

/** Читает один временный лог. Вызывающая сторона очищает его до использования. */
export async function readAssistantLog(checkout: string, id: string): Promise<VerifiedFile> {
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(id) || reservedSegment.test(id)) { return { reason: 'unsafe' } }
  try {
    const root = await sourceRoot(resolve(checkout))
    return await verifiedFile(root, `.claude/artifacts/letar-assistant/inbox/${id}.log`, undefined, {
      maxBytes: 2 * 1024 * 1024,
      allowRestrictedText: true,
    })
  } catch {
    return { reason: 'unreadable' }
  }
}

async function sourceRoot(absolute: string) {
  if (!(await lstat(absolute)).isDirectory()) { throw new Error('Недопустимый корень исходников.') }
  return realpath(absolute)
}

async function graphIndex(root: string) {
  const options = gitOptions(root, 32 * 1024 * 1024)
  const { stdout: prefix } = await git('git', ['rev-parse', '--show-prefix'], options)
  if (prefix.trim()) { throw new Error('Требуется корень рабочей копии.') }
  const [{ stdout }, configured] = await Promise.all([
    git('git', ['ls-files', '--stage', '-z'], options),
    configuredSubmodules(root),
  ])
  const entries = stdout.split('\0').filter(Boolean).map((entry) => {
    const tab = entry.indexOf('\t')
    const [mode, , stage] = entry.slice(0, tab).split(' ')
    return { path: entry.slice(tab + 1), mode, stage }
  })
  const submodules = [
    ...configured,
    ...entries.filter(({ mode }) => mode === '160000').map(({ path }) => path.toLowerCase()),
  ].sort()
  return { entries, submodules, fingerprint: JSON.stringify([stdout, submodules]) }
}

/** Отбирает файлы по Git до чтения и передаёт проверенные тексты только локальному анализатору. */
async function readRepositorySources(
  checkout: string,
  permit: (path: string) => boolean,
  scope = (_path: string) => true,
) {
  const skipped: Record<GraphSourceRejection, number> = {
    submodule: 0,
    index: 0,
    policy: 0,
    unsafe: 0,
    oversize: 0,
    unreadable: 0,
    changed: 0,
  }
  const sources: GraphSourceText[] = []
  try {
    const root = await sourceRoot(resolve(checkout))
    const before = await graphIndex(root)
    const allowed: string[] = []
    for (const { path, mode, stage } of before.entries) {
      if (!scope(path)) { continue }
      if (insideSubmodule(path, before.submodules)) { skipped.submodule++ }
      else if (mode !== '100644' && mode !== '100755' || stage !== '0') { skipped.index++ }
      else if (!permit(path)) { skipped.policy++ }
      else { allowed.push(path) }
    }
    const directories = new Map<string, Promise<boolean>>()
    for (let start = 0; start < allowed.length; start += 24) {
      const group = await Promise.all(
        allowed.slice(start, start + 24).map((path) => verifiedFile(root, path, directories)),
      )
      for (const result of group) {
        if ('source' in result) { sources.push(result.source) }
        else { skipped[result.reason]++ }
      }
    }
    if ((await graphIndex(root)).fingerprint !== before.fingerprint) {
      skipped.changed++
      return { skipped, sources: [] }
    }
  } catch {
    skipped.unreadable++
    return { skipped, sources: [] }
  }
  return { skipped, sources }
}

export function readGraphSources(checkout: string) {
  return readRepositorySources(checkout, (path) => allowedPath(path, 'graph'))
}

export function readTaskSources(checkout: string, id: string) {
  const matching = (path: string) => {
    const match = /^tasks\/(?:done\/\d{4}-\d{2}\/)?(LT-\d{3,})(?:-[^/]+)?\.md$/.exec(path)
    return match?.[1] === id
  }
  return readRepositorySources(checkout, (path) => allowedPath(path, 'default'), matching)
}

export function readArchivedTasks(checkout: string) {
  return readRepositorySources(
    checkout,
    (path) => allowedPath(path, 'default'),
    (path) => /^tasks\/done\/\d{4}-\d{2}\/LT-\d{3,9}(?:-[^/]+)?\.md$/.test(path),
  )
}

/** Проверяет существующие пути и имена новых файлов под уже существующим публичным каталогом. */
async function publicWorkingPaths(root: string, paths: readonly string[]) {
  const { submodules } = await graphIndex(root)
  for (const path of paths) {
    if (!portablePath(path) || insideSubmodule(path, submodules)) { return false }
    const parts = path.split('/')
    if (parts.some((part) => graphExcluded.has(part.toLowerCase()))) { return false }
    if (
      !(allowedPath(path, 'default') || /^(?:apps|libs|scripts)\//.test(path)
          && parts.every((part) => !part.startsWith('.')))
    ) { return false }
    let current = root
    for (const [index, part] of parts.entries()) {
      current = join(current, part)
      const last = index === parts.length - 1
      const info = await lstat(current).catch((error: NodeJS.ErrnoException) => {
        if (error.code === 'ENOENT' && last) { return undefined }
        throw error
      })
      if (info && !(last ? info.isFile() || info.isDirectory() : info.isDirectory())) { return false }
      if (info && relative(current, await realpath(current)) !== '') { return false }
    }
  }
  return true
}

/** Читает каталог навыков и подходящие отслеживаемые инструкции, исключая подмодули. */
export async function readSkillInputs(checkout: string, paths: string[]) {
  try {
    const root = await sourceRoot(resolve(checkout))
    if (!await publicWorkingPaths(root, paths)) { return null }
    const skillsPath = /^\.agents\/skills\/[a-z0-9-]+\/SKILL\.md$/
    const ancestorRules = new Set<string>()
    for (const path of paths) {
      const segments = path.split('/')
      for (let index = 1; index <= segments.length; index++) {
        const parent = segments.slice(0, index).join('/')
        ancestorRules.add(`${parent}/AGENTS.md`)
        ancestorRules.add(`${parent}/AGENTS.override.md`)
      }
    }
    const scope = (path: string) =>
      skillsPath.test(path) || ancestorRules.has(path)
      || path.startsWith('.claude/rules/') && path.endsWith('.md')
    const { sources, skipped } = await readRepositorySources(root, portablePath, scope)
    if (skipped.changed || skipped.unreadable || !await publicWorkingPaths(root, paths)) { return null }
    const ordered = sources.sort((a, b) => a.path < b.path ? -1 : Number(a.path > b.path))
    return {
      skills: ordered.filter(({ path }) => skillsPath.test(path)),
      instructions: ordered.filter(({ path }) => !skillsPath.test(path)),
      fingerprint: createHash('sha256').update(JSON.stringify(ordered.map(({ path, sha256 }) => [path, sha256])))
        .digest('hex'),
    }
  } catch {
    return null
  }
}

export function readSearchSources(checkout: string, kind: 'code' | 'docs' | 'all', exactPath?: string) {
  return readRepositorySources(checkout, (path) => {
    if (path.endsWith('.md')) {
      return kind !== 'code' && !path.startsWith('.claude/docs/external/') && allowedPath(path, 'default')
    }
    return kind !== 'docs' && !path.split('/').some((part) => graphExcluded.has(part.toLowerCase()))
      && (allowedPath(path, 'default') || graphExtension.test(path) && allowedPath(path, 'graph'))
  }, exactPath === undefined ? undefined : (path) => path === exactPath)
}

function fragment(body: string, path: string, range: AssistantSourceRange, sha256: string): AssistantSourceRead {
  const lines = body.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n')
  const from = range.from ?? 1
  const requestedTo = Math.min(range.to ?? lines.length, lines.length)
  if (from > requestedTo || !body) { return { status: 'missing' } }
  const limit = Math.min(requestedTo, from + MAX_FRAGMENT_LINES - 1)
  const bytes = Buffer.from(lines.slice(from - 1, limit).join('\n'))
  let end = Math.min(bytes.length, MAX_FRAGMENT_BYTES)
  while (end < bytes.length && (bytes[end]! & 0xc0) === 0x80) { end-- }
  const text = bytes.subarray(0, end).toString('utf8')
  const to = from + text.split('\n').length - 1
  return { status: 'ok', source: { path, from, to, sha256, text, truncated: to < requestedTo || end < bytes.length } }
}

/** Читает проверенный фрагмент рабочей копии. Корень задаёт доверенная конфигурация сервера. */
export function createSourceReader(configuredRoot: string, profile: 'default' | 'graph' = 'default') {
  const absoluteRoot = resolve(configuredRoot)
  return {
    async readSource(path: string, range: AssistantSourceRange = {}): Promise<AssistantSourceRead> {
      if (
        !allowedPath(path, profile)
        || [range.from, range.to].some((line) => line !== undefined && (!Number.isSafeInteger(line) || line < 1))
      ) {
        return { status: 'missing' }
      }
      try {
        const root = await sourceRoot(absoluteRoot)
        const permitted = async () =>
          await trackedFile(root, path) && !insideSubmodule(path, await configuredSubmodules(root))
        if (!await permitted()) { return { status: 'missing' } }
        const result = await verifiedFile(root, path)
        if ('reason' in result) { return { status: result.reason === 'changed' ? 'review' : 'missing' } }
        if (!await permitted()) { return { status: 'review' } }
        const { body, sha256 } = result.source
        if (range.sha256 !== undefined && range.sha256 !== sha256) { return { status: 'review' } }
        return fragment(body, path, range, sha256)
      } catch {
        return { status: 'missing' }
      }
    },
  }
}
