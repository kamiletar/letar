// Только чтение. Расписания и чаты меняет агент через инструменты Codex.
import { readdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { isAbsolute, join } from 'node:path'

/** @param {unknown} value @returns {value is Record<string, unknown>} */
function record(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/** @param {string} root */
function schedules(root) {
  if (!isAbsolute(root)) { throw Error('Нужен абсолютный путь Codex.') }
  const dir = join(root, 'automations')
  let folders
  try {
    folders = readdirSync(dir, { withFileTypes: true })
  } catch (e) {
    if (e instanceof Error && 'code' in e && e.code === 'ENOENT') { return [] }
    throw e
  }
  const tasks = []
  for (const folder of folders) {
    if (!folder.isDirectory() || folder.name.startsWith('.')) { continue }
    const file = join(dir, folder.name, 'automation.toml')
    const task = Bun.TOML.parse(readFileSync(file, 'utf8'))
    if (
      !record(task) || task.id !== folder.name || typeof task.kind !== 'string' || typeof task.status !== 'string'
    ) { throw Error('Неполная запись.') }
    const target = record(task.target) ? task.target : {}
    const thread = task.target_thread_id ?? target.thread_id
    if (thread != null && typeof thread !== 'string') { throw Error('Неизвестный чат.') }
    tasks.push({
      id: folder.name,
      kind: task.kind,
      status: task.status,
      thread,
      project: target.type === 'project' && typeof target.project_id === 'string' && target.project_id,
      prompt: typeof task.prompt === 'string' ? task.prompt : '',
    })
  }
  return tasks
}

/**
 * Вывод содержит только идентификаторы и решение. Не выводим чужие названия,
 * тексты заданий и сообщения парсера, которые могут содержать строки файла.
 * @param {string[]} args
 * @param {boolean} finished
 */
export function archivePlan(args, finished) {
  const threadId = process.env.CODEX_THREAD_ID
  const watch = new Set()
  let keep = false
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--keep-open') { keep = true }
    else if (args[i] === '--watch' && /^[\w][\w-]*$/.test(args[i + 1] ?? '')) { watch.add(args[++i]) }
    else { throw Error('Допустимы --keep-open и --watch <id>.') }
  }
  if (keep || !threadId) { return { action: 'keep-open', reason: keep ? 'requested' : 'no-codex' } }

  let tasks
  try {
    tasks = schedules(process.env.CODEX_HOME || join(homedir(), '.codex'))
  } catch {
    return { action: 'keep-open', reason: 'unverified-schedules' }
  }
  const pending = []
  for (const task of tasks) {
    const target = task.thread
    if (task.kind === 'heartbeat' && task.status === 'ACTIVE' && !target) {
      return { action: 'keep-open', reason: 'unknown-thread' }
    }
    if (target === threadId && task.status !== 'PAUSED' && task.status !== 'FINISHED') {
      pending.push(task.id)
    }
    if (!watch.has(task.id)) { continue }
    const prompt = task.prompt
    const link = 'codex://threads/' + threadId
    if (
      task.kind === 'cron' && task.status === 'ACTIVE' && !target && task.project
      && prompt.split(/\s+/).includes(link)
      && /\bset_thread_archived\b/.test(prompt) && /\barchived=false\b/.test(prompt)
      && /\bset_thread_read_state\b/.test(prompt) && /\bread=false\b/.test(prompt)
      && !/\b(?:archived|read)=true\b/.test(prompt)
    ) { watch.delete(task.id) }
  }
  if (watch.size) { return { action: 'keep-open', reason: 'unverified-watch', missing: [...watch] } }
  if (pending.length) { return { action: 'transfer', threadId, pending } }
  if (!finished) { return { action: 'keep-open', reason: 'incomplete-report' } }
  return { action: 'archive', threadId }
}
