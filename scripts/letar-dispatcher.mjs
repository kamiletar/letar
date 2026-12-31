#!/usr/bin/env bun
// Вход только через фиксированные команды. Рабочий каталог, URL и имя агента не принимаются от вызывающего.
import { execFileSync } from 'node:child_process'
import { closeSync, fstatSync, lstatSync, opendirSync, openSync, readSync, realpathSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { errorText, text } from '../libs/mcp-server-kit/src/index.ts'
import { mailSnapshot } from './letar-dispatcher-mail.mjs'
import { CLOSED, isUnblocked, sortQueue, validateTask } from './tasks.mjs'

const code = resolve(import.meta.dir, '..')
// Ветка изолирует код, но оператору нужны данные основной копии, включая незакоммиченные карточки.
const local = process.platform === 'win32' ? resolve('C:/web/letar') : code
const projectPattern = /^[a-z0-9][a-z0-9-]{0,63}$/
const idPattern = /^[A-Z]{2,5}-[0-9]{3,10}$/
const areas = new Set([
  'agents',
  'auth',
  'auth-entry',
  'cleanup',
  'compliance',
  'deploy',
  'deps',
  'docs',
  'forms',
  'infra',
  'libs',
  'npm',
  'observability',
  'quality',
  'repo',
  'rollout',
  'security',
  'seo',
  'testing',
  'tooling',
  'ui',
  'ux',
])
function check(ok) {
  if (!ok) { throw new Error('unavailable') }
}

// Только имена проектов из доверенной ревизии. Никаких shell, fetch, настроек Git из окружения или путей из запроса.
function git(cwd, args) {
  return execFileSync(process.platform === 'win32' ? 'C:/Program Files/Git/cmd/git.exe' : '/usr/bin/git', [
    '--no-optional-locks',
    '--no-lazy-fetch',
    ...args,
  ], {
    cwd,
    timeout: 2500,
    maxBuffer: 2 * 1024 * 1024,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    env: {
      GIT_CONFIG_NOSYSTEM: '1',
      GIT_CONFIG_GLOBAL: process.platform === 'win32' ? 'NUL' : '/dev/null',
      GIT_TERMINAL_PROMPT: '0',
      SystemRoot: process.env.SystemRoot,
    },
  })
}

function sha(value) {
  check(/^[a-f0-9]{40}$/.test(value.trim()))
  return value.trim()
}

function localStatus() {
  const head = sha(git(local, ['rev-parse', '--verify', 'HEAD']))
  let cachedOriginMain = null
  try {
    cachedOriginMain = sha(git(local, ['rev-parse', '--verify', 'refs/remotes/origin/main']))
  } catch {}
  return { head, cachedOriginMain, dispatcherHead: sha(git(code, ['rev-parse', '--verify', 'HEAD'])) }
}

export async function remoteHead(send = fetch) {
  const r = await send('https://api.github.com/repos/kamiletar/letar/commits/main', {
    headers: { accept: 'application/vnd.github.sha', 'user-agent': 'Letar-Dispatcher' },
    redirect: 'error',
    credentials: 'omit',
    signal: AbortSignal.timeout(5000),
  })
  if (!r.ok || !r.body) {
    await r.body?.cancel()
    check(false)
  }
  const reader = r.body.getReader()
  let result = ''
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) { break }
      check(result.length + value.length <= 64)
      result += Buffer.from(value).toString('utf8')
    }
  } finally {
    await reader.cancel()
  }
  return sha(result)
}

function safePath(root, parts) {
  let current = root
  for (const part of parts) {
    check(/^[a-zA-Z0-9][a-zA-Z0-9.-]*$/.test(part))
    current = join(current, part)
    check(!lstatSync(current).isSymbolicLink())
  }
  check(realpathSync.native(current) === current)
  return current
}

function boundedRead(file, budget) {
  const before = lstatSync(file)
  check(before.isFile() && before.nlink === 1 && before.size <= 256 * 1024)
  budget.bytes -= before.size
  check(budget.bytes >= 0)
  const fd = openSync(file, 'r')
  try {
    const now = fstatSync(fd)
    check(now.isFile() && now.ino === before.ino && now.dev === before.dev && now.size === before.size)
    const data = Buffer.alloc(now.size)
    check(readSync(fd, data, 0, data.length, 0) === data.length)
    return data.toString('utf8')
  } finally {
    closeSync(fd)
  }
}

function scan(dir, relative, project, byId, budget) {
  const entries = opendirSync(dir)
  try {
    for (let entry; (entry = entries.readSync());) {
      check(--budget.entries >= 0 && Date.now() < budget.until && !entry.isSymbolicLink())
      const name = entry.name
      if (name === 'README.md' || name === 'tasks.json') { continue }
      if (entry.isDirectory()) {
        check(!relative ? name === 'done' : relative === 'done/' && /^\d{4}-\d{2}$/.test(name))
        scan(safePath(dir, [name]), relative + name + '/', project, byId, budget)
        continue
      }
      if (!name.endsWith('.md')) { continue }
      const file = safePath(dir, [name])
      const { meta, errors } = validateTask({ project, relPath: relative + name, text: boundedRead(file, budget) })
      check(!errors.length && idPattern.test(meta.id) && !byId.has(meta.id))
      const task = { meta, num: Number(meta.id.split('-')[1]), project }
      byId.set(meta.id, task)
      project.tasks.push(task)
    }
  } finally {
    entries.closeSync()
  }
}

// В отличие от полного CLI здесь нельзя обходить произвольные каталоги и ссылки.
export function readQueues(root, configs) {
  const projects = new Map(), byId = new Map(), prefixes = new Set()
  const budget = { bytes: 32 * 1024 * 1024, entries: 5000, until: Date.now() + 10000 }
  check(configs.length > 0 && configs.length <= 64)
  const base = realpathSync.native(root)
  for (const path of configs) {
    const match = /^(?:(?:apps|libs)\/([a-z0-9-]+)\/)?tasks\/tasks\.json$/.exec(path)
    check(match)
    const name = match[1] ?? 'letar'
    const config = safePath(base, path.split('/'))
    const { project, prefix } = JSON.parse(boundedRead(config, budget))
    check(project === name && projectPattern.test(name) && typeof prefix === 'string' && /^[A-Z]{2,5}$/.test(prefix))
    check(!projects.has(name) && !prefixes.has(prefix))
    const item = { name, prefix, tasks: [] }
    projects.set(name, item)
    prefixes.add(prefix)
    scan(resolve(config, '..'), '', item, byId, budget)
  }
  return { projects, byId }
}

function snapshot() {
  const paths = git(code, ['ls-tree', '-rz', '--name-only', 'HEAD']).split('\0')
  return readQueues(local, paths.filter((p) => /^(?:(?:apps|libs)\/[^/]+\/)?tasks\/tasks\.json$/.test(p)))
}

function group(task, byId) {
  const status = task.meta.status
  if (status === 'ready') { return isUnblocked(task, byId) ? 'available' : 'waiting' }
  return status === 'blocked' ? 'waiting' : status
}

// Пользовательские строки, даже заголовки и пути, в результат не попадают.
function card(task, byId) {
  check(task)
  const m = task.meta
  const deps = m.blocked_by ?? []
  return {
    project: task.project.name,
    id: m.id,
    status: m.status,
    group: group(task, byId),
    size: m.size || null,
    priority: m.priority ?? 3,
    area: areas.has(m.area) ? m.area : null,
    assigned: Boolean(m.owner),
    updated: typeof m.updated === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(m.updated) ? m.updated : null,
    blockers: deps.length,
    dependencies: deps.filter((x) => typeof x === 'string' && idPattern.test(x) && byId.has(x)).slice(0, 8),
  }
}

const groups = ['doing', 'review', 'available', 'waiting', 'idea']
function queue(project, byId, filter) {
  check(project)
  const counts = Object.fromEntries(groups.map((g) => [g, 0]))
  const items = []
  for (const task of project.tasks) {
    if (CLOSED.includes(task.meta.status)) { continue }
    const key = group(task, byId)
    counts[key]++
    if (!filter || key === filter) { items.push(task) }
  }
  items.sort((a, b) => groups.indexOf(group(a, byId)) - groups.indexOf(group(b, byId)) || sortQueue(a, b))
  return {
    project: project.name,
    prefix: project.prefix,
    counts,
    more: Math.max(0, items.length - 12),
    items: items.slice(0, 12).map((t) => card(t, byId)),
  }
}

export async function dispatch(args, services = { snapshot }) {
  const [cmd, key, filter] = args
  if (args.length === 1) {
    if (cmd === 'mail') { return mailSnapshot() }
    if (cmd === 'status') { return localStatus() }
    if (cmd === 'github') {
      const remote = await remoteHead()
      return {
        githubMain: remote,
        checkedAt: new Date().toISOString(),
        matchesLocalHead: remote === localStatus().head,
      }
    }
    if (cmd === 'projects') {
      const { projects, byId } = services.snapshot()
      return [...projects.values()].map((p) => {
        const { project, prefix, counts } = queue(p, byId)
        return { project, prefix, counts }
      })
    }
  }
  if (cmd === 'task' && args.length === 2 && idPattern.test(key)) {
    const { byId } = services.snapshot()
    return card(byId.get(key), byId)
  }
  if (
    cmd === 'queue' && (args.length === 2 || args.length === 3 && groups.includes(filter)) && projectPattern.test(key)
  ) {
    const { projects, byId } = services.snapshot()
    return queue(projects.get(key), byId, filter)
  }
  throw new Error('invalid')
}

export async function dispatcherTool(args) {
  try {
    const data = await dispatch(args)
    const json = JSON.stringify({
      source: args[0] === 'github' ? 'github' : args[0] === 'mail' ? 'agent-mail' : 'local',
      observedAt: new Date().toISOString(),
      data,
    })
    check(Buffer.byteLength(json) <= 16384)
    return text(json)
  } catch {
    return errorText(JSON.stringify({ error: 'invalid_or_unavailable', observedAt: new Date().toISOString() }))
  }
}

if (import.meta.main) {
  const result = await dispatcherTool(process.argv.slice(2))
  console.log(result.content[0].text)
  if (result.isError) { process.exitCode = 1 }
}
