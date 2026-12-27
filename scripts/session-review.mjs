// Сверка локальных записей. Действия в Git, очереди, Agent Mail и трекере выполняет сам агент.
import { createHash } from 'node:crypto'
import { appendFileSync, mkdirSync, readdirSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'

/** @typedef {{ kind: string, key: string, text: string }} Mark */
/** @typedef {{ kind: string, key?: string, text?: string, id?: string, issue?: string, resolution?: string }} Row */

export const reviewKinds = ['request', 'outcome', 'assess', 'checkpoint', 'reopen']
const stages = ['audit', 'handoff', 'git', 'cleanup', 'time', 'report']
const statuses = ['done', 'partial', 'deferred', 'blocked', 'cancelled']
export const reviewUsage = [
  '  request <ключ> "поручение"',
  '  outcome <ключ> <' + statuses.join('|') + '> "подтверждение или причина"',
  '  assess <id> <component|app|repo> <S|M|L> <low|medium|high> <now|next|later> "польза"',
  '  tag <общая-метка>',
  '  review [страница]',
  '  checkpoint|reopen <' + stages.join('|') + '> "подтверждение или причина"',
].join('\n')

/** @param {string} kind @param {string} key @param {string} text */
export function validMark(kind, key, text) {
  if (typeof key !== 'string' || !/^[\w-]{1,48}$/.test(key)) { return false }
  if (kind === 'request') { return true }
  if (kind === 'outcome') { return statuses.some((s) => text.startsWith(s + ' ') && text.slice(s.length).trim()) }
  if (kind === 'assess') {
    return /^[a-f0-9]{12}$/.test(key) && /^(component|app|repo) [SML] (low|medium|high) (now|next|later) \S/.test(text)
  }
  return (kind === 'checkpoint' || kind === 'reopen') && stages.includes(key)
}

/** @param {Row[]} entries */
export function reviewState(entries) {
  /** @type {Map<string, string>} */
  const requests = new Map()
  /** @type {Map<string, string>} */
  const outcomes = new Map()
  /** @type {Map<string, string>} */
  const assessments = new Map()
  /** @type {Map<string, string>} */
  const completed = new Map()
  for (const { kind, key, text } of entries) {
    if (['request', 'outcome', 'assess', 'correction', 'refactor'].includes(kind)) { completed.clear() }
    if (!key || !text) { continue }
    if (kind === 'request') { requests.set(key, text) }
    if (kind === 'outcome') { outcomes.set(key, text) }
    if (kind === 'assess') { assessments.set(key, text) }
    if (kind === 'checkpoint' && stages[completed.size] === key) { completed.set(key, text) }
    if (kind === 'reopen') {
      for (const stage of stages.slice(stages.indexOf(key))) { completed.delete(stage) }
    }
  }
  const points = entries.filter((e) => e.kind === 'refactor' && !e.resolution)
  const next = stages[completed.size]
  const progress = next ? 'Далее ' + next : 'Завершение подтверждено'
  const last = stages[completed.size - 1]
  const summary = (last ? 'Пройдено ' + last + '. ' : '') + progress
  return { requests, outcomes, assessments, points, completed, next, summary }
}

/** @param {Row[]} entries @param {string} kind @param {string[]} fields @returns {Mark | undefined} */
export function reviewMark(entries, kind, fields) {
  const [key, ...details] = fields
  const text = details.join(' ')
  const required = kind === 'assess' ? 5 : kind === 'outcome' ? 2 : 1
  if (details.length !== required || text.length > 1000 || !validMark(kind, key, text)) { throw Error(reviewUsage) }
  const state = reviewState(entries)
  const { requests, outcomes, assessments, points, completed, next } = state
  if (kind === 'request' && requests.has(key)) {
    if (requests.get(key) === text) { return }
    throw Error('Ключ уже занят другим поручением.')
  }
  if (kind === 'outcome') {
    if (!requests.has(key)) { throw Error('Сначала запиши поручение через request.') }
    if (outcomes.get(key) === text) { return }
  }
  if (kind === 'assess') {
    if (!points.some((p) => p.id === key)) { throw Error('Нет такой открытой точки.') }
    if (assessments.get(key) === text) { return }
  }
  if (kind === 'reopen' && !completed.has(key)) { throw Error('Этап ещё не пройден. ' + state.summary) }
  if (kind === 'checkpoint') {
    if (completed.get(key) === text) { return }
    if (key !== next) { throw Error(state.summary + '. Для пересмотра пройденного этапа используй reopen.') }
    if (key === 'audit') {
      if (!requests.size || [...requests.keys()].some((k) => !outcomes.has(k))) {
        throw Error('Сверь поручения и укажи исход каждого через outcome.')
      }
      if (points.some((p) => !p.id || !assessments.has(p.id))) { throw Error('Оцени открытые точки через assess.') }
    }
    if (key === 'handoff' && points.length) { throw Error('Остались точки без подтверждённого разбора.') }
  }
  return { kind, key, text }
}

// Для совпадений достаточно пустых файлов с явной меткой и отпечатком ID чата.
// Истории других чатов не открываем.
/** @param {string} file */
function patternStore(file) {
  return { dir: join(dirname(file), 'patterns'), hash: createHash('sha256').update(basename(file)).digest('hex') }
}

/** @param {string} file @param {string} tag */
export function recordTag(file, tag) {
  if (!/^[a-z][a-z0-9-]{1,47}$/.test(tag)) { throw Error('Используй общую метку из 2–48 символов a-z, 0-9 и дефиса.') }
  const { dir, hash } = patternStore(file)
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  appendFileSync(join(dir, hash + '.' + tag), '', { mode: 0o600 })
}

/** @param {string} file */
function patterns(file) {
  const { dir, hash } = patternStore(file)
  const counts = new Map()
  const mine = []
  try {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isFile() || !/^[a-f0-9]{64}\.[a-z][a-z0-9-]{1,47}$/.test(entry.name)) { continue }
      const [id, tag] = entry.name.split('.')
      counts.set(tag, (counts.get(tag) ?? 0) + 1)
      if (id === hash) { mine.push(tag) }
    }
  } catch (err) {
    if (!(err instanceof Error && 'code' in err && err.code === 'ENOENT')) { throw err }
  }
  return mine.sort().map((tag) => tag + ' × ' + counts.get(tag))
}

/** @param {Row[]} entries @param {string} file */
export function reviewReport(entries, file) {
  const state = reviewState(entries)
  const header = [state.summary]
  for (const [key, text] of state.completed) { header.push(key + ' · ' + text) }
  const lines = []
  if (!state.requests.size) { lines.push('Поручения не записаны. Сверь историю и карточки.') }
  for (const [key, request] of state.requests) {
    lines.push(key + ' · ' + request + ' → ' + (state.outcomes.get(key) ?? 'нет исхода'))
  }
  for (const point of state.points) {
    if (point.id) {
      lines.push(point.id + ' · ' + point.issue + ' → ' + (state.assessments.get(point.id) ?? 'нет оценки'))
    }
  }
  const tags = patterns(file)
  if (tags.length) { header.push('Чатов с меткой — ' + tags.join(', ')) }
  return { header, lines }
}
