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
    env: {
      ...process.env,
      CODEX_HOME: dir,
      CODEX_THREAD_ID: id,
      CLAUDE_CODE_SESSION_ID: claudeId,
      LETAR_JOURNAL_DIR: dir,
    },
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

function completeSession() {
  cli('request', 'close', 'Проверить завершение')
  cli('outcome', 'close', 'done', 'Проверено')
  for (const step of steps) { cli('checkpoint', step, 'Сверено ' + step) }
}

/** @param {string} id @param {string} toml */
function schedule(id, toml) {
  const path = join(dir, 'automations', id)
  mkdirSync(path, { recursive: true })
  appendFileSync(join(path, 'automation.toml'), 'id = "' + id + '"\n' + toml)
}

/** @param {string[]} flags */
function plan(...flags) {
  return JSON.parse(cli('archive-plan', ...flags))
}

test('архив разрешён только для завершённого чата Codex, чтение не меняет журнал', () => {
  expect(plan().action).toBe('keep-open')
  completeSession()
  const before = cli('show')
  expect(plan()).toMatchObject({ action: 'archive', threadId: 'chat-A' })
  expect(plan('--keep-open').action).toBe('keep-open')
  expect(JSON.parse(run(['archive-plan'], '', undefined, 'chat-A').out).action).toBe('keep-open')
  expect(run(['--from', 'chat-A', 'archive-plan']).code).not.toBe(0)
  expect(run(['archive-plan', '--typo']).code).not.toBe(0)
  expect(cli('show')).toBe(before)
  cli('reopen', 'time', 'Появилось новое время')
  expect(plan().action).toBe('keep-open')
})

test('активное расписание блокирует архив только у своего чата, содержимое скрыто', () => {
  completeSession()
  const heartbeat = 'kind = "heartbeat"\nstatus = "ACTIVE"\ntarget_thread_id = "chat-A"\nprompt = "Секрет"'
  schedule('other', heartbeat.replace('chat-A', 'chat-B'))
  schedule('old', heartbeat.replace('ACTIVE', 'PAUSED'))
  expect(plan().action).toBe('archive')
  schedule('local', heartbeat)
  expect(plan()).toMatchObject({ action: 'transfer', pending: ['local'] })
  expect(cli('archive-plan')).not.toContain('Секрет')
  expect(plan('--keep-open').action).toBe('keep-open')
})

test('указанная замена должна быть активной, самостоятельной и вести к исходному чату', () => {
  completeSession()
  const job = 'kind = "cron"\nstatus = "ACTIVE"\ntarget = { type = "project", project_id = "letar" }\n'
    + 'prompt = "Проверка. codex://threads/chat-A set_thread_archived archived=false set_thread_read_state read=false"'
  schedule('ok', job)
  schedule('wrong', job.replace('chat-A', 'chat-A2'))
  schedule('off', job.replace('ACTIVE', 'PAUSED'))
  schedule('detached', job.replace('set_thread_archived', ''))
  schedule('hide', job.replace('archived=false', 'archived=true'))
  schedule('read', job.replace('read=false', 'read=true'))
  for (const id of ['missing', 'wrong', 'off', 'detached', 'hide', 'read']) {
    expect(plan('--watch', 'ok', '--watch', id).action).toBe('keep-open')
  }
  expect(plan('--watch', 'ok').action).toBe('archive')
  schedule('live', 'kind = "heartbeat"\nstatus = "ACTIVE"\ntarget_thread_id = "chat-A"')
  expect(plan('--watch', 'ok')).toMatchObject({ action: 'transfer', pending: ['live'] })
  expect(run(['archive-plan', '--watch']).code).not.toBe(0)
})

test('при нечитаемом расписании или повреждённом журнале архив запрещён', () => {
  completeSession()
  schedule('bad', 'prompt = "Не закрыто')
  expect(plan().action).toBe('keep-open')
  appendFileSync(join(dir, 'automations', 'bad', 'automation.toml'), '"\nkind = "cron"\nstatus = "PAUSED"')
  expect(plan().action).toBe('archive')
  appendFileSync(join(dir, 'session-chat-A.jsonl'), '{oops}\n')
  expect(plan().action).toBe('keep-open')
})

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

const steps = ['audit', 'handoff', 'git', 'cleanup', 'time', 'report']

test('длинный аудит выводится страницами, проверка охватывает все поручения', () => {
  for (let i = 1; i <= 13; i++) {
    cli('request', 'r' + i, 'Поручение ' + i)
    if (i < 13) { cli('outcome', 'r' + i, 'done', 'Проверено') }
  }
  expect(cli('review')).toContain('review 2')
  expect(cli('review')).not.toContain('Поручение 13')
  expect(cli('review', '2')).toContain('Поручение 13 → нет исхода')
  expect(() => cli('checkpoint', 'audit', 'невозможно')).toThrow()
  expect(() => cli('review', '0')).toThrow()
})

test('сводка не пишет на диск, каждое поручение требует исхода и подтверждения', () => {
  expect(cli('review')).toContain('audit')
  expect(readdirSync(dir)).toEqual([])
  for (const status of ['done', 'partial', 'deferred', 'blocked', 'cancelled']) {
    cli('request', status, 'Поручение ' + status)
    expect(() => cli('checkpoint', 'audit', 'сверено')).toThrow()
    cli('outcome', status, status, 'Подтверждение ' + status)
  }
  expect(() => cli('outcome', 'other', 'done', 'нет')).toThrow()
  expect(() => cli('outcome', 'done', 'wrong', 'ошибка')).toThrow()
  expect(() => cli('request', 'done', 'Иная задача')).toThrow()
  cli('request', 'done', 'Поручение done')
  cli('outcome', 'partial', 'done', 'Исправлено')
  cli('checkpoint', 'audit', 'Сверено с сообщениями')
  const report = cli('review')
  expect(report).toContain('Исправлено')
  expect(report).not.toContain('Подтверждение partial')
  expect(report).toContain('Подтверждение cancelled')
  expect(cli('show', 'request').split('\n')).toHaveLength(5)
})

test('возобновление идёт по порядку, повторный вызов не создаёт вторую отметку', () => {
  cli('request', 'r1', 'Обсудить решение')
  cli('outcome', 'r1', 'done', 'Ответ дан')
  expect(() => cli('checkpoint', 'cleanup', 'рано')).toThrow()
  for (const step of steps) {
    expect(cli('review')).toContain('Далее ' + step)
    cli('checkpoint', step, 'Сверено ' + step)
    cli('checkpoint', step, 'Сверено ' + step)
    expect(cli('start')).toContain(step)
  }
  expect(cli('show', 'checkpoint').split('\n')).toHaveLength(6)
  expect(cli('review')).toContain('Завершение подтверждено')
  cli('note', 'focus', 'Итоги перед паузой')
  expect(cli('review')).toContain('Завершение подтверждено')
  cli('reopen', 'git', 'Изменилась вершина')
  expect(cli('review')).toContain('Далее git')
  expect(() => cli('checkpoint', 'time', 'пропуск')).toThrow()
  cli('note', 'correction', 'Уточнение задачи')
  expect(cli('review')).toContain('Далее audit')
  cli('checkpoint', 'audit', 'Повторная проверка')
  cli('request', 'r2', 'Новый запрос')
  expect(cli('review')).toContain('Далее audit')
  expect(cli('show', 'checkpoint')).toContain('Сверено report')
})

test('нельзя забыть оценку и перенос открытой точки, старые записи по-прежнему читаются', () => {
  cli('note', 'focus', 'Задача до появления реестра')
  cli('request', 'r1', 'Проверить экспорт')
  cli('outcome', 'r1', 'done', 'Экспорт проверен')
  const id = cli('refactor', 'a.js', 'дубль', 'выделить', 'тест')
  expect(() => cli('checkpoint', 'audit', 'проверено')).toThrow()
  expect(() => cli('assess', id, 'app', 'huge', 'low', 'next', 'Упростит поддержку')).toThrow()
  cli('assess', id, 'app', 'S', 'low', 'next', 'Упростит поддержку')
  expect(cli('review')).toContain('Упростит поддержку')
  cli('checkpoint', 'audit', 'Оценено')
  cli('note', 'focus', 'Пауза перед передачей')
  expect(cli('review')).toContain('Далее handoff')
  expect(() => cli('checkpoint', 'handoff', 'пропуск')).toThrow()
  cli('resolve', id, 'Уже есть LT-10')
  cli('checkpoint', 'handoff', 'Сверено LT-10')
  expect(cli('review')).toContain('Далее git')
  expect(cli('show', 'refactor')).toContain('LT-10')
  expect(cli('show', 'focus')).toContain('Задача до появления реестра')
})

test('повторения считают отдельные чаты и не раскрывают тексты и посторонние метки', () => {
  /** @param {string[]} args */
  function other(...args) {
    expect(run(args, 'other').code).toBe(0)
  }
  other('note', 'lesson', 'Закрытые подробности')
  other('tag', 'other-tag')
  other('tag', 'stale-index')
  cli('note', 'automation', 'Проверка индекса до коммита')
  cli('tag', 'stale-index')
  cli('tag', 'stale-index')
  expect(() => cli('tag', '../x')).toThrow()
  expect(() => cli('tag', 'имя клиента')).toThrow()
  const report = cli('review')
  expect(report).toContain('stale-index × 2')
  expect(report).not.toContain('Закрытые подробности')
  expect(report).not.toContain('other-tag')
  const markers = readdirSync(join(dir, 'patterns'))
  expect(markers).toHaveLength(3)
  for (const file of markers) { expect(readFileSync(join(dir, 'patterns', file)).length).toBe(0) }
})
