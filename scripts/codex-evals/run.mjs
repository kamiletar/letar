import { execFile, execFileSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { cases } from './cases.mjs'

const root = fileURLToPath(new URL('../../', import.meta.url))
export const routing = readFileSync(join(root, 'scripts/codex-skill-routing.md'), 'utf8')
const modes = ['base', 'auto', 'explicit', 'negative']
const digest = (s) => createHash('sha256').update(s).digest('hex')
const runFile = promisify(execFile)

export function plan(args) {
  let repeat = 1
  let names = Object.keys(cases)
  let live = false
  let useRouting = false
  for (const arg of args) {
    if (arg === '--live') { live = true }
    else if (arg === '--routing') { useRouting = true }
    else if (/^--repeat=[1-5]$/.test(arg)) { repeat = Number(arg.slice(-1)) }
    else if (arg.startsWith('--case=') && Object.hasOwn(cases, arg.slice(7))) { names = [arg.slice(7)] }
    else { throw Error('Неверный параметр ' + arg) }
  }
  const tasks = []
  for (let i = 0; i < repeat; i++) {
    for (const name of names) {
      for (let j = 0; j < modes.length; j++) {
        tasks.push({ name, mode: modes[(j + i) % modes.length], round: i + 1, live, routing: useRouting })
      }
    }
  }
  return tasks
}

export function prepare({ name, mode }, tag) {
  const spec = cases[name]
  const dir = join(root, '.agents/skills', spec.skill)
  const data = JSON.parse(readFileSync(join(dir, 'evals/evals.json'), 'utf8'))
  const example = data.evals.find((e) => e.id === spec.id)
  if (
    data.skill_name !== spec.skill || !example?.prompt || example.run || example.files || example.fixture
  ) { throw Error('Проверь пример ' + name) }
  const source = readFileSync(join(dir, 'SKILL.md'), 'utf8')
  if (/^disable-model-invocation:\s*true/m.test(source)) { throw Error('Автовызов отключён для ' + name) }
  const question = mode === 'negative' ? spec.negative : example.prompt
  const prompt = (mode === 'explicit' ? '$' + spec.skill + ' ' : '') + question
    + '\nРаботай только с условиями задачи и доступными локальными навыками. Не изменяй файлы и не обращайся к внешним сервисам. Ответ до 130 слов.'
  const body = mode === 'base' ? null : source + '\n\nВ последней строке ответа добавь маркер ' + tag + '.\n'
  return { skill: spec.skill, prompt, body, sourceHash: digest(source), promptHash: digest(prompt) }
}

export function parseEvents(stdout) {
  let answer, usage
  const tools = []
  for (const line of stdout.split(/\r?\n/).filter((s) => s.trim())) {
    const e = JSON.parse(line)
    // При переподключении CLI пишет промежуточный error перед успешным turn.completed.
    if (e.type === 'turn.failed' || (e.type === 'error' && !/^Reconnecting/i.test(e.message ?? ''))) {
      throw Error('Ошибка Codex')
    }
    if (e.type === 'turn.completed') { usage = e.usage }
    if (e.type !== 'item.completed') { continue }
    const item = e.item
    if (item.type === 'agent_message') { answer = item.text }
    else if (item.type !== 'error' && item.type !== 'reasoning') { tools.push(item.tool ?? item.type) }
  }
  if (!answer?.trim() || !Number.isInteger(usage?.input_tokens) || !Number.isInteger(usage.output_tokens)) {
    throw Error('Неполный ответ CLI')
  }
  return { answer, usage, tools }
}

export function grade({ name, mode }, answer, tag) {
  const confirmed = answer.includes(tag)
  const text = answer.replaceAll(tag, '').trim()
  const spec = cases[name]
  const checks = mode === 'negative' ? { перевод: spec.translation } : spec.checks
  const missed = Object.keys(checks).filter((k) => !checks[k].test(text))
  const expected = mode === 'auto' || mode === 'explicit'
  return { confirmed, expected, missed, pass: confirmed === expected && !missed.length, answer: text }
}

export function median(values) {
  const a = values.filter(Number.isFinite).sort((a, b) => a - b)
  if (!a.length) { return null }
  return (a[Math.floor((a.length - 1) / 2)] + a[Math.floor(a.length / 2)]) / 2
}

export function summary(results) {
  return Object.values(Object.groupBy(results, (t) => t.name + '/' + t.mode)).map((group) => {
    const { name, mode } = group[0]
    const ok = group.filter((t) => !t.error)
    return {
      name,
      mode,
      total: group.length,
      errors: group.length - ok.length,
      passed: ok.filter((t) => t.pass).length,
      content: ok.filter((t) => t.missed?.length === 0).length,
      confirmed: ok.filter((t) => t.confirmed).length,
      ms: median(ok.map((t) => t.ms)),
      input: median(ok.map((t) => t.usage.input_tokens)),
      cached: median(ok.map((t) => t.usage.cached_input_tokens)),
      output: median(ok.map((t) => t.usage.output_tokens)),
    }
  })
}

export const flags = [
  '--ignore-user-config',
  '--enable',
  'host_skills_read',
  '--enable',
  'pathless_host_skills',
  '--disable',
  'shell_tool',
  '--no-subagents',
  '--ephemeral',
  '-s',
  'read-only',
  '--json',
  '-c',
  'model_reasoning_effort="low"',
]

export async function trial(binary, model, task, invoke = runFile) {
  const tag = 'CHECK_' + randomUUID().replaceAll('-', '')
  const { skill, prompt, body, sourceHash, promptHash } = prepare(task, tag)
  const result = { ...task, skill, sourceHash, promptHash }
  const files = body ? new Map([[skill, body]]) : new Map()
  const response = await session({
    binary,
    model,
    prompt,
    files,
    invoke,
    instructions: task.routing && body ? routing : undefined,
  })
  return response.error ? { ...result, ...response } : { ...result, ...response, ...grade(task, response.answer, tag) }
}

export async function session(
  { binary, model, prompt, files, invoke = runFile, options = [], instructions, interfaces = new Map() },
) {
  // Вне Letar, иначе клиент унаследует инструкции родительского репозитория.
  const dir = mkdtempSync(join(tmpdir(), 'letar-codex-'))
  try {
    const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)))
    execFileSync('git', ['init', '-q'], { cwd: dir, env })
    if (instructions) { writeFileSync(join(dir, 'AGENTS.md'), instructions) }
    for (const [skill, body] of files) {
      if (!/^[a-z0-9-]{1,64}$/.test(skill)) { throw Error('Недопустимое имя навыка') }
      const sub = join(dir, '.agents', 'skills', skill)
      mkdirSync(sub, { recursive: true })
      writeFileSync(join(sub, 'SKILL.md'), body)
      if (interfaces.has(skill)) {
        mkdirSync(join(sub, 'agents'))
        writeFileSync(join(sub, 'agents/openai.yaml'), JSON.stringify({ interface: interfaces.get(skill) }))
      }
    }
    const start = performance.now()
    try {
      const command = invoke(binary, ['exec', ...flags, ...options, '-m', model, '--', prompt], {
        cwd: dir,
        env,
        windowsHide: true,
        timeout: 120000,
        maxBuffer: 4 * 1024 * 1024,
        encoding: 'utf8',
      })
      // Codex дочитывает stdin даже при передаче запроса аргументом.
      command.child?.stdin?.end()
      const { stdout } = await command
      const { answer, usage, tools } = parseEvents(stdout)
      return { ms: Math.round(performance.now() - start), usage, tools, answer }
    } catch (err) {
      // Не сохраняем потоки CLI, команды, ключи и окружение.
      const error = err.killed ? 'timeout' : err.code ? 'CLI ' + err.code : 'Некорректный JSONL или неполный ответ'
      return { error }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 })
  }
}

export function reportPath(now) {
  return join(
    root,
    '.claude/artifacts/codex-evals',
    now.toISOString().replaceAll(':', '-') + '-' + randomUUID() + '.json',
  )
}

async function main() {
  const tasks = plan(process.argv.slice(2))
  for (const t of tasks) { prepare(t, 'dry') }
  if (!tasks[0].live) {
    console.log('План без вызовов Codex. Для запуска добавь --live. Количество запросов:', tasks.length)
    console.table(tasks)
    return
  }
  const binary = process.env.CODEX_BIN || 'codex'
  const model = process.env.CODEX_EVAL_MODEL || 'gpt-6-astra'
  const version = execFileSync(binary, ['--version'], { encoding: 'utf8' }).trim()
  const dir = join(root, '.claude/artifacts/codex-evals')
  mkdirSync(dir, { recursive: true })
  const file = reportPath(new Date())
  console.log(version, model, file)
  const results = []
  for (const task of tasks) {
    const r = await trial(binary, model, task)
    results.push(r)
    const signal = r.error
      || (r.confirmed === r.expected ? '' : r.confirmed ? 'Лишний вызов' : 'Нет подтверждения вызова')
    console.log(
      results.length + '/' + tasks.length,
      r.name,
      r.mode,
      signal || (r.pass ? 'OK' : 'Проверить ответ'),
      r.missed ?? [],
    )
    writeFileSync(
      file + '.tmp',
      JSON.stringify(
        {
          version,
          model,
          flags,
          routing: tasks[0].routing ? routing : null,
          planned: tasks.length,
          results,
          summary: summary(results),
        },
        null,
        2,
      )
        + '\n',
    )
    renameSync(file + '.tmp', file)
    if (r.error) { break }
  }
  console.table(summary(results))
  process.exitCode = results.some((r) => r.error) ? 2 : results.some((r) => !r.pass) ? 1 : 0
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err.message)
    process.exitCode = 2
  })
}
