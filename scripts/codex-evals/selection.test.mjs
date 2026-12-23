import { expect, test } from 'bun:test'
import { execFileSync } from 'node:child_process'
import { catalog, classify, instrument, matrix, pending, routing, scenarios, summarize } from './selection.mjs'

test('после сбоя сохраняются успехи и несовпадения, а при изменении условий продолжение запрещено', () => {
  const tasks = matrix(['--case=letar,repo'])
  const report = {
    fingerprint: 'abc',
    results: [{ ...tasks[2], status: 'hit' }, { ...tasks[0], status: 'miss' }, { ...tasks[1], status: 'error' }],
  }
  const rest = pending(tasks, 'abc', report)
  expect(rest.todo).toEqual([tasks[1], tasks[3]])
  expect(rest.results).toHaveLength(2)
  expect(() => pending(tasks, 'other', report)).toThrow()
  expect(() => pending(tasks, 'abc', { ...report, results: [report.results[0], report.results[0]] })).toThrow()
})

test('Codex читает карту при старте один раз, без изменения профильных правил', () => {
  const list = (args) =>
    execFileSync(process.execPath, ['scripts/agent-rules.mjs', ...args], { encoding: 'utf8' }).split(/\r?\n/)
  expect(list([])).toContain('scripts/codex-skill-routing.md')
  expect(list(['scripts/example.mjs'])).not.toContain('scripts/codex-skill-routing.md')
  for (const { name } of catalog(true)) { expect(routing.split(/[^a-z0-9-]+/)).toContain(name) }
})

test('дополнительные режимы не увеличивают число запросов без явного выбора', () => {
  expect(matrix(['--snapshot=lt374'])).toHaveLength(78)
  expect(matrix([])).toHaveLength(2 * catalog().length + 4)
  const tasks = matrix(['--mode=contrast'])
  expect(tasks.length).toBe(12)
  for (const t of tasks) {
    expect(t.expected).toBe(t.name)
    expect(t.prompt).not.toBe(scenarios[t.name])
  }
  expect(matrix(['--mode=explicit', '--case=repo', '--repeat=2', '--raw'])).toHaveLength(2)
  expect(() => matrix(['--case=repo', '--mode=negative'])).toThrow()
  expect(() => matrix(['--repeat=10'])).toThrow()
})

test('отчёт отличает потерю в общем каталоге от отсутствия сигнала и технического сбоя', () => {
  const solo = { round: 1, mode: 'solo', name: 'one', expected: 'one', selected: ['one'], status: 'hit' }
  const mixed = { ...solo, mode: 'mixed', selected: ['two'], status: 'swap' }
  const r = summarize([mixed, solo, { ...mixed, status: 'error', round: 2, selected: undefined }])
  expect(r.lost).toEqual(['one#1'])
  expect(r.competitors).toEqual({ 'one → two': 1 })
  expect(r.modes.mixed.error).toBe(1)
  expect(classify('one', 'без метки', new Map(), ['exec']).status).toBe('unverified')
})

test('каждый доступный для автовызова навык имеет независимую и общую пробу', () => {
  const names = catalog(true).map((s) => s.name)
  expect(names.length).toBe(37)
  expect(Object.keys(scenarios).sort()).toEqual(names.sort())
  expect(new Set(Object.values(scenarios)).size).toBe(names.length)
  const plan = matrix(['--snapshot=lt374'])
  expect(plan.filter((t) => t.mode === 'solo')).toHaveLength(names.length)
  expect(plan.filter((t) => t.mode === 'mixed')).toHaveLength(names.length)
  expect(plan.every((t) => !t.live)).toBe(true)
})
test('метка отличает замену от лишнего чтения и от отсутствия выбора', () => {
  const tags = new Map([['one', 'CHECK_1'], ['two', 'CHECK_2']])
  expect(classify('one', 'CHECK_1', tags).status).toBe('hit')
  expect(classify('one', 'CHECK_2', tags).status).toBe('swap')
  expect(classify('one', 'CHECK_1 CHECK_2 CHECK_2', tags).status).toBe('extra')
  expect(classify('one', 'one', tags).status).toBe('miss')
  expect(classify(null, 'CHECK_2', tags).status).toBe('extra')
  expect(classify(null, 'перевод', tags).status).toBe('hit')
})
test('макет не содержит рабочих команд, правильный ответ не указан в запросе', () => {
  const body = instrument({ name: 'one', description: 'a: "b"', text: 'DO NOT COPY' }, 'CHECK_1')
  expect(body).not.toContain('DO NOT COPY')
  expect(body).toContain('CHECK_1')
  expect(Bun.YAML.parse(body.split('---')[1])).toEqual({ name: 'one', description: 'a: "b"' })
  expect(() => matrix(['--case=unknown'])).toThrow()
})
