import { expect, test } from 'bun:test'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { grade, median, parseEvents, plan, prepare, reportPath, summary, trial } from './run.mjs'

const usage = { input_tokens: 31, cached_input_tokens: 20, output_tokens: 7 }
const answer = 'HTTP 200 success:false. Видна ошибка, ввод сохранён, нет подтверждения успеха.'
const sample = plan(['--case=coverage', '--repeat=1'])[0]
const auto = { ...sample, mode: 'auto' }

test('параллельные серии не затирают друг друга даже с одинаковым временем', () => {
  const now = new Date(0)
  expect(reportPath(now)).not.toBe(reportPath(now))
})

test('макет содержит только выбранный файл и удаляется даже при ошибке', async () => {
  let cwd, files, body, args
  const invoke = async (bin, argv, opts) => {
    args = argv
    cwd = opts.cwd
    const folder = join(cwd, '.agents/skills/test-coverage-analyzer')
    files = readdirSync(folder)
    body = readFileSync(join(folder, 'SKILL.md'), 'utf8')
    throw Object.assign(Error('скрытые данные'), { code: 7 })
  }
  const result = await trial('codex', 'model', auto, invoke)
  expect(result.error).toBe('CLI 7')
  expect(JSON.stringify(result)).not.toContain('скрытые данные')
  expect(files).toEqual(['SKILL.md'])
  expect(body).toContain('CHECK_')
  expect(args).toContain('read-only')
  expect(args).toContain('--no-subagents')
  expect(args).not.toContain('--dangerously-bypass-approvals-and-sandbox')
  expect(existsSync(cwd)).toBe(false)
})

test('прогон по умолчанию офлайн, бюджет и случаи ограничены', () => {
  expect(plan([]).every((t) => !t.live)).toBe(true)
  expect(plan(['--routing']).every((t) => t.routing && !t.live)).toBe(true)
  for (const t of plan([])) { expect(prepare(t, 'TEST').prompt).not.toContain('undefined') }
  expect(plan(['--case=coverage', '--repeat=2'])).toHaveLength(8)
  for (const arg of ['--case=unknown', '--repeat=-1', '--repeat=300', '--liv']) {
    expect(() => plan([arg])).toThrow()
  }
})

test('ответ без конкретного значения клиента не засчитывается по тире между словами', () => {
  const task = { name: 'consent', mode: 'base' }
  const text = 'trim — null, журнал, тест, откат'
  expect(grade(task, text, 'TAG').missed).toContain('результат клиента')
  expect(grade(task, text + ', A получает «—»', 'TAG').pass).toBe(true)
})

test('метка доступна только в копии навыка, эталон и тесты не уходят модели', () => {
  const data = prepare(auto, 'SECRET_TAG')
  expect(data.body).toContain('SECRET_TAG')
  expect(data.prompt).not.toContain('SECRET_TAG')
  expect(data.prompt).not.toContain('Засчитана проверка')
  expect(prepare({ ...auto, mode: 'base' }, 'x').body).toBeNull()
  expect(prepare({ ...auto, mode: 'explicit' }, 'x').prompt).toStartWith('$test-coverage-analyzer ')
})

test('телеметрия отделяет финальный ответ от комментария и сбоя', () => {
  const lines = [
    { type: 'item.completed', item: { type: 'agent_message', text: 'TAG' } },
    { type: 'item.completed', item: { type: 'agent_message', text: answer } },
    { type: 'turn.completed', usage },
  ].map((e) => JSON.stringify(e))
  expect(parseEvents(lines.join('\n'))).toMatchObject({ answer, usage })
  const retry = JSON.stringify({ type: 'error', message: 'Reconnecting... 1/5' })
  expect(parseEvents([retry, ...lines].join('\n'))).toMatchObject({ answer, usage })
  expect(() => parseEvents([...lines, JSON.stringify({ type: 'turn.failed' })].join('\n'))).toThrow()
  for (const invalid of [lines[0], 'oops', ...['turn.failed', 'error'].map((type) => JSON.stringify({ type }))]) {
    expect(() => parseEvents(invalid)).toThrow()
  }
  expect(grade(auto, answer, 'TAG').confirmed).toBe(false)
  expect(grade(auto, answer + '\nTAG', 'TAG').pass).toBe(true)
  expect(grade(auto, 'TAG', 'TAG').pass).toBe(false)
})

test('отрицательная проба ловит лишнее применение, ошибки не искажают медиану', () => {
  const neg = { ...auto, mode: 'negative' }
  expect(grade(neg, 'branch coverage in the report', 'TAG').pass).toBe(true)
  expect(grade(neg, 'branch coverage in the report\nTAG', 'TAG').pass).toBe(false)
  expect(median([15, 1, 2, 3])).toBe(2.5)
  expect(median([])).toBeNull()
  const rows = summary([{ ...auto, error: 'timeout', ms: 500 }, {
    ...auto,
    usage,
    ms: 12,
    pass: true,
    confirmed: true,
  }])
  expect(rows[0]).toMatchObject({ errors: 1, total: 2, passed: 1, ms: 12, input: 31, cached: 20, output: 7 })
})
