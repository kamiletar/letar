import { afterEach, beforeEach, expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { appendFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const artifacts = resolve(root, '.claude/artifacts')
const script = join(root, 'scripts/session-journal.mjs')
const hook = join(root, '.claude/hooks/session-journal.js')
/** @type {string} */
let dir

beforeEach(() => {
  mkdirSync(artifacts, { recursive: true })
  dir = mkdtempSync(join(artifacts, 'session-journal-'))
})

afterEach(() => {
  if (dir.startsWith(artifacts + sep + 'session-journal-')) { rmSync(dir, { recursive: true }) }
})

/**
 * @param {string[]} args
 * @param {string} [id]
 * @param {string} [input]
 * @param {string} [claudeId]
 */
function run(args, id = 'chat-A', input, claudeId = '') {
  const result = spawnSync(input === undefined ? 'bun' : 'node', input === undefined ? [script, ...args] : [hook], {
    cwd: join(root, 'scripts'),
    env: { ...process.env, CODEX_THREAD_ID: id, CLAUDE_CODE_SESSION_ID: claudeId, LETAR_JOURNAL_DIR: dir },
    encoding: 'utf8',
    input,
  })
  if (result.error) { throw result.error }
  return { code: result.status, out: result.stdout.trim(), error: result.stderr.trim() }
}

/** @param {string[]} args */
function cli(...args) {
  const r = run(args)
  if (r.code !== 0) { throw Error(r.error) }
  return r.out
}

const refactor = ['refactor', 'src/a.ts#parse', 'Два разбора', 'Объединить', 'Тест пустого ввода']

test('повторный старт после сжатия сохраняет ранние решения и не смешивает чаты', () => {
  cli('start')
  cli('note', 'decision', 'Сохраняем старый контракт')
  cli('note', 'focus', 'LT-1. Осталась проверка')
  const before = cli('show')
  expect(cli('start')).toContain('Осталась проверка')
  expect(cli('show')).toBe(before)
  expect(run(['note', 'focus', 'Другая задача'], 'chat-B').code).toBe(0)
  expect(cli('show')).not.toContain('Другая задача')
  expect(cli('--from', 'chat-B', 'show')).toContain('Другая задача')
  expect(run(['--from', 'chat-B', 'note', 'focus', 'Нет']).code).not.toBe(0)
  expect(cli('show', 'decision')).toContain('старый контракт')
})

test('точка рефакторинга имеет четыре поля, видна до разбора и остаётся в истории', () => {
  expect(run(refactor.slice(0, -1)).code).not.toBe(0)
  const id = cli(...refactor)
  expect(id).toMatch(/^[a-f0-9]{12}$/)
  expect(cli(...refactor)).toBe(id)
  expect(cli('start')).toContain('Два разбора')
  expect(run(['resolve', 'unknown', 'LT-1']).code).not.toBe(0)
  cli('resolve', id, 'Уже учтено в LT-1')
  expect(cli('start')).not.toContain('Два разбора')
  const history = cli('show', 'refactor')
  for (const field of refactor.slice(1)) { expect(history).toContain(field) }
  expect(history).toContain('Уже учтено в LT-1')
  expect(history.match(/Два разбора/g)).toHaveLength(1)
})

test('чтение без файла, пустой и небезопасный идентификаторы не создают общий журнал', () => {
  expect(cli('show')).toContain('нет')
  for (const id of ['', '../x', 'x/y', 'C:\\x']) { expect(run(['start'], id).code).not.toBe(0) }
  expect(run(['note', 'unknown', 'x']).code).not.toBe(0)
  expect(readdirSync(dir)).toEqual([])
})

test('CLI поддерживает сессии Claude и не выбирает между двумя разными ID наугад', () => {
  expect(run(['note', 'focus', 'Контекст Claude'], '', undefined, 'claude-id').code).toBe(0)
  expect(cli('--from', 'claude-id', 'show')).toContain('Контекст Claude')
  expect(run(['start'], 'codex-id', undefined, 'claude-id').code).not.toBe(0)
  expect(readdirSync(dir)).toHaveLength(1)
})

test('переход по страницам чужой сессии сохраняет источник', () => {
  for (let i = 1; i <= 13; i++) { cli('note', 'check', 'Шаг ' + i) }
  const first = run(['--from', 'chat-A', 'show', 'check'], 'chat-B')
  expect(first.out).toContain('--from chat-A show check 2')
  expect(run(['--from', 'chat-A', 'show', 'check', '2'], 'chat-B').out).toContain('Шаг 13')
})

test('обрыв записи не скрывает исправления до и после него', () => {
  cli('note', 'correction', 'Первая правка')
  appendFileSync(join(dir, readdirSync(dir)[0]), '{"kind":')
  cli('note', 'correction', 'Вторая правка')
  const result = run(['show', 'correction'])
  expect(result.error).toContain('поврежд')
  expect(result.out).toContain('Первая правка')
  expect(result.out).toContain('Вторая правка')
})

test('ограниченная сводка указывает на остальные страницы, фильтр видит раннюю запись', () => {
  cli('note', 'decision', 'Первый выбор')
  for (let i = 1; i <= 20; i++) { cli('note', 'check', 'Проверка ' + i + ' ' + 'я'.repeat(250)) }
  expect(cli('start').length).toBeLessThan(2500)
  expect(cli('show')).toContain('show all 2')
  expect(cli('show', 'all', '2')).toContain('Проверка 20')
  expect(cli('show', 'decision')).toContain('Первый выбор')
})

test('Claude Code запускает журнал из вложенного каталога на каждом SessionStart', () => {
  const settings = JSON.parse(readFileSync(join(root, '.claude/settings.json'), 'utf8'))
  const commands = []
  for (const group of settings.hooks.SessionStart) {
    if (group.matcher) { continue }
    for (const item of group.hooks) {
      if (item.command.endsWith(' session-journal.js')) { commands.push(item.command) }
    }
  }
  expect(commands).toHaveLength(1)
  const bootstrap = /^node -e "([^"]+)" session-journal\.js$/.exec(commands[0])
  if (!bootstrap) { throw Error('Проверь команду SessionStart') }
  const r = spawnSync('node', ['-e', bootstrap[1], 'session-journal.js'], {
    cwd: join(root, 'scripts'),
    env: { ...process.env, LETAR_JOURNAL_DIR: dir },
    input: JSON.stringify({ session_id: 'nested', source: 'compact' }),
    encoding: 'utf8',
  })
  expect(r.status).toBe(0)
  expect(r.stdout).toContain('Журнал сессии nested')
  expect(readdirSync(dir)).toEqual(['session-nested.jsonl'])
})

test('SessionStart берёт ID события, не сохраняет ввод и не вкладывает содержимое в инструкции', () => {
  for (const source of ['startup', 'resume', 'compact']) {
    const input = JSON.stringify({ session_id: 'child', source, prompt: 'Личный текст' })
    const r = run([], 'parent', input)
    expect(r.code).toBe(0)
    expect(r.out).toContain('session-journal.mjs start')
    expect(r.out).not.toContain('Личный текст')
    expect(r.out).not.toContain('Текст заметки')
    if (source === 'startup') { expect(run(['note', 'skill', 'Текст заметки'], 'child').code).toBe(0) }
  }
  const files = readdirSync(dir)
  expect(files).toHaveLength(1)
  expect(readFileSync(join(dir, files[0]), 'utf8')).not.toContain('Личный текст')
  expect(run([], 'parent', '{').code).toBe(0)
  expect(readdirSync(dir)).toEqual(files)
})
