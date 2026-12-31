#!/usr/bin/env bun
// Журнал одного чата. Хук только создаёт файл, содержательные записи делает агент.
import { randomBytes } from 'node:crypto'
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { isAbsolute, join } from 'node:path'
import { archivePlan } from './session-archive.mjs'
import {
  recordTag,
  reviewKinds,
  reviewMark,
  reviewReport,
  reviewState,
  reviewUsage,
  validMark,
} from './session-review.mjs'

/** @typedef {{ at: string, kind: 'refactor', id: string, path: string, issue: string, change: string, check: string, resolution?: string }} Point */
/** @typedef {{ at: string, kind: string, text: string, key?: string } | Point} Entry */

const topics = [
  'focus',
  'decision',
  'correction',
  'attempt',
  'finding',
  'skill',
  'lesson',
  'automation',
  'check',
  'question',
  'resource',
  'stage',
  'result',
]
const pageSize = 12
const usage = [
  'bun scripts/session-journal.mjs start',
  '  note <' + topics.join('|') + '> "текст"',
  '  refactor "путь" "проблема" "изменение" "проверка"',
  '  resolve <id> "итог разбора"',
  reviewUsage,
  '  archive-plan [--keep-open] [--watch <id> ...]',
  '  [--from <id чата>] show [all|refactor|тема] [страница]',
].join('\n')

export function currentSession() {
  const { CODEX_THREAD_ID: codex, CLAUDE_CODE_SESSION_ID: claude } = process.env
  if (codex && claude && codex !== claude) {
    throw Error('Два разных ID. Оставь для этой команды только переменную текущего клиента.')
  }
  return codex || claude
}

/**
 * @param {unknown} id
 * @param {boolean} create
 */
function journalPath(id, create) {
  if (typeof id !== 'string' || !/^[\w-]{1,128}$/.test(id)) {
    throw Error('Нужен ID текущего чата из CODEX_THREAD_ID или CLAUDE_CODE_SESSION_ID.')
  }
  const dir = process.env.LETAR_JOURNAL_DIR || join(homedir(), '.letar', 'session-journals')
  if (!isAbsolute(dir)) { throw Error('Укажи абсолютный LETAR_JOURNAL_DIR.') }
  if (create) { mkdirSync(dir, { recursive: true, mode: 0o700 }) }
  return join(dir, 'session-' + id + '.jsonl')
}

/** @param {unknown} id */
export function startJournal(id) {
  const file = journalPath(id, true)
  appendFileSync(file, '', { mode: 0o600 })
  return file
}

/** @param {unknown} value */
function validText(value) {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= 1000
}

/** @param {string} file */
function readJournal(file) {
  let raw
  try {
    raw = readFileSync(file, 'utf8')
  } catch (err) {
    if (err instanceof Error && 'code' in err && err.code === 'ENOENT') {
      return { entries: [], partial: false, damaged: false }
    }
    throw err
  }
  /** @type {Entry[]} */
  const entries = []
  const points = new Map()
  let damaged = false
  for (const [i, line] of raw.split('\n').entries()) {
    if (!line.trim()) { continue }
    try {
      const { at, kind, text, id, path, issue, change, check, key } = JSON.parse(line)
      if (validText(at)) {
        if (reviewKinds.includes(kind) && validText(text) && validMark(kind, key, text)) {
          entries.push({ at, kind, key, text })
          continue
        }
        if (topics.includes(kind) && validText(text)) {
          entries.push({ at, kind, text })
          continue
        }
        if (kind === 'refactor' && /^[a-f0-9]{12}$/.test(id) && [path, issue, change, check].every(validText)) {
          /** @type {Point} */
          const point = { at, kind, id, path, issue, change, check }
          entries.push(point)
          points.set(id, point)
          continue
        }
        if (kind === 'resolve' && points.has(id) && validText(text)) {
          points.get(id).resolution = text
          continue
        }
      }
    } catch {
      // После аварийного обрыва читаем все остальные строки.
    }
    damaged = true
    console.error('Строка ' + (i + 1) + ' повреждена. Сверь историю с задачами и Git.')
  }
  return { entries, damaged, partial: raw.length > 0 && !raw.endsWith('\n') }
}

/** @param {Entry[]} entries */
function openPoints(entries) {
  return entries.filter((e) => 'id' in e).filter((point) => !point.resolution)
}

/** @param {Entry[]} entries */
function brief(entries) {
  const counts = new Map()
  for (const { kind } of entries) { counts.set(kind, (counts.get(kind) || 0) + 1) }
  const open = openPoints(entries)
  const lines = ['Записей ' + entries.length + '. Открытых точек рефакторинга ' + open.length + '.']
  if (entries.length) {
    if (counts.has('request') || counts.has('checkpoint')) {
      lines.push(
        'Для /end-session. ' + reviewState(entries).summary + '. Подробности — bun scripts/session-journal.mjs review.',
      )
    }
    lines.push([...counts].map(([name, n]) => name + ' ' + n).join(', '))
    for (const topic of ['focus', 'correction', 'result']) {
      const last = entries.findLast((e) => e.kind === topic)
      if (last && 'text' in last) { lines.push(last.at + ' ' + topic + ' · ' + last.text.slice(0, 350)) }
    }
    for (const point of open.slice(0, 3)) {
      lines.push(point.id + ' · ' + point.path.slice(0, 80) + ' · ' + point.issue.slice(0, 120))
    }
    lines.push('Сводка неполна. Читай по темам или целиком через bun scripts/session-journal.mjs show.')
  }
  return lines.join('\n')
}

/** @param {string[]} rows @param {string} command */
function paginate(rows, command, page = '1') {
  if (!/^[1-9]\d*$/.test(page)) { throw Error(usage) }
  const offset = (Number(page) - 1) * pageSize
  if (offset && offset >= rows.length) { throw Error('Такой страницы нет.') }
  const lines = rows.slice(offset, offset + pageSize)
  if (offset + pageSize < rows.length) {
    lines.push('Следующая страница — ' + command + ' ' + (Number(page) + 1))
  }
  return lines
}

/**
 * @param {Entry[]} entries
 * @param {string} prefix
 */
function show(entries, prefix, topic = 'all', page = '1') {
  if (!['all', 'refactor', ...topics, ...reviewKinds].includes(topic)) { throw Error(usage) }
  const lines = entries.filter((e) => topic === 'all' || e.kind === topic).map((e) => {
    const line = 'id' in e
      ? [e.id, e.path, e.issue, e.change, e.check, e.resolution ?? 'Открыто'].join(' · ')
      : (e.key ? e.key + ' · ' : '') + e.text
    return e.at + ' ' + e.kind + ' · ' + line
  })
  return paginate(lines, prefix + 'show ' + topic, page).join('\n') || 'Записей нет.'
}

/** @param {string[]} args */
function main(args) {
  if (!args.length || args[0] === '--help') { return usage }
  const from = args[0] === '--from'
  const session = from ? args[1] : currentSession()
  const [command, ...fields] = args.slice(from ? 2 : 0).map((s) => s.trim())
  if (from && command !== 'show') { throw Error('Другой журнал доступен только для чтения.') }
  if (command === 'start' && !fields.length) { return brief(readJournal(startJournal(session)).entries) }
  const file = journalPath(session, false)
  const { entries, partial, damaged } = readJournal(file)
  if (command === 'archive-plan') {
    const finished = !partial && !damaged && reviewState(entries).completed.has('report')
    return JSON.stringify(archivePlan(fields, finished))
  }
  if (command === 'review' && fields.length <= 1) {
    const { header, lines } = reviewReport(entries, file)
    return [...header, ...paginate(lines, 'review', fields[0])].join('\n')
  }
  if (command === 'tag' && fields.length === 1) {
    recordTag(file, fields[0])
    return 'Метка учтена.'
  }
  if (command === 'show' && fields.length <= 2) {
    return show(
      entries,
      from ? '--from ' + session + ' ' : '',
      ...fields,
    )
  }
  if (!fields.every(validText)) { throw Error('Каждое поле должно содержать от 1 до 1000 символов.') }
  let event
  if (reviewKinds.includes(command)) {
    event = reviewMark(entries, command, fields)
    if (!event) { return 'Уже записано.' }
  } else if (command === 'note' && fields.length === 2 && topics.includes(fields[0])) {
    event = { kind: fields[0], text: fields[1] }
  } else if (command === 'refactor' && fields.length === 4) {
    const [path, issue, change, check] = fields
    const prior = openPoints(entries).find((e) =>
      e.path === path && e.issue === issue && e.change === change && e.check === check
    )
    if (prior) { return prior.id }
    event = { kind: command, id: randomBytes(6).toString('hex'), path, issue, change, check }
  } else if (command === 'resolve' && fields.length === 2) {
    const [id, text] = fields
    if (!openPoints(entries).some((e) => e.id === id)) {
      throw Error('Открытая точка не найдена. Сверь show refactor.')
    }
    event = { kind: command, id, text }
  } else {
    throw Error(usage)
  }
  const line = JSON.stringify({ at: new Date().toISOString(), ...event })
  appendFileSync(journalPath(session, true), (partial ? '\n' : '') + line + '\n', { mode: 0o600 })
  return 'id' in event ? event.id : 'Записано.'
}

if (import.meta.main) {
  try {
    console.log(main(process.argv.slice(2)))
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'Не удалось открыть журнал.')
    process.exitCode = 1
  }
}
