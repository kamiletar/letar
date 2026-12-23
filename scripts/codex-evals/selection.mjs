import { execFileSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'yaml'
import { additions, contrast, negatives, scenarios } from './prompts.mjs'
import { flags, reportPath, routing, session } from './run.mjs'
export { scenarios }
export { routing }
const base = fileURLToPath(new URL('../../.agents/skills/', import.meta.url))
export function catalog(snapshot = false) {
  const entries = []
  for (const name of readdirSync(base).sort()) {
    if (snapshot && !Object.hasOwn(scenarios, name)) { continue }
    const dir = join(base, name)
    const policy = join(dir, 'agents/openai.yaml')
    const settings = existsSync(policy) ? parse(readFileSync(policy, 'utf8')) : {}
    if (settings.policy?.allow_implicit_invocation === false) { continue }
    const file = join(dir, 'SKILL.md')
    if (!existsSync(file)) { continue }
    const header = readFileSync(file, 'utf8').replace(/^\uFEFF/, '').split(/^---\s*$/m)[1]
    const meta = parse(header)
    if (meta?.name !== name || !meta.description?.trim()) { throw Error('Проверь метаданные ' + name) }
    entries.push({ name, description: meta.description, interface: settings.interface })
  }
  const names = new Set(entries.map((s) => s.name))
  const missing = Object.keys(scenarios).filter((n) => !names.has(n))
  const unknown = [...names].filter((n) => !Object.hasOwn(scenarios, n) && !Object.hasOwn(additions, n))
  if (missing.length || unknown.length) {
    throw Error(
      'Проверь сценарии и политику Codex. Отсутствуют: ' + missing.join(', ') + '; без примера: ' + unknown.join(', '),
    )
  }
  return entries
}

export function matrix(args, entries = catalog(args.includes('--snapshot=lt374'))) {
  const active = Object.fromEntries(entries.map(({ name }) => [name, scenarios[name] ?? additions[name]]))
  let live = false, filter, mode, repeat = 1, raw = false
  for (const a of args) {
    if (a === '--snapshot=lt374') { continue }
    if (a === '--live') { live = true }
    else if (a === '--raw') { raw = true }
    else if (a.startsWith('--case=')) { filter = a.slice(7).split(',') }
    else if (/^--mode=(solo|mixed|negative|explicit|contrast)$/.test(a)) { mode = a.slice(7) }
    else if (/^--repeat=[1-3]$/.test(a)) { repeat = Number(a.slice(-1)) }
    else { throw Error('Неизвестный параметр ' + a) }
  }
  const tasks = []
  for (const [name, prompt] of Object.entries(mode === 'contrast' ? contrast : { ...active, ...negatives })) {
    if (filter && !filter.includes(name)) { continue }
    const expected = Object.hasOwn(active, name) ? name : null
    for (
      const m of expected
        ? (mode === 'explicit' || mode === 'contrast' ? [mode] : ['mixed', 'solo'])
        : ['negative']
    ) {
      if (!mode || m === mode) {
        for (let round = 1; round <= repeat; round++) {
          tasks.push({ name, mode: m, round, expected, prompt, live, raw })
        }
      }
    }
  }
  if (!tasks.length || filter?.some((n) => !tasks.some((t) => t.name === n))) {
    throw Error('Проверь имя и режим сценария')
  }
  return tasks
}

export function instrument({ name, description }, tag) {
  return [
    '---',
    'name: ' + name,
    'description: ' + JSON.stringify(description),
    '---',
    'В начале финального ответа выведи точно такую строку: ' + tag + '\nСохрани метки всех прочитанных навыков.',
  ].join('\n')
}

export function classify(expected, answer, tags, tools = []) {
  const selected = [...tags].filter(([, tag]) => answer.includes(tag)).map(([name]) => name)
  if (!selected.length && tools.length) { return { selected, status: 'unverified' } }
  const hit = selected.includes(expected)
  const status = selected.length === 0
    ? (expected ? 'miss' : 'hit')
    : !expected
    ? 'extra'
    : !hit
    ? 'swap'
    : selected.length > 1
    ? 'extra'
    : 'hit'
  return { selected, status }
}

// Сопоставляем только одинаковые запросы и номера повтора независимо от порядка завершения.
export function summarize(results) {
  const modes = {}
  const competitors = {}
  const lost = []
  const key = (r) => r.name + '#' + r.round
  const solo = new Set(results.filter((r) => r.mode === 'solo' && r.status === 'hit').map(key))
  for (const r of results) {
    const counts = modes[r.mode] ??= { hit: 0, miss: 0, swap: 0, extra: 0, unverified: 0, error: 0 }
    counts[r.status]++
    if (r.mode === 'mixed' && solo.has(key(r)) && ['miss', 'swap', 'extra'].includes(r.status)) { lost.push(key(r)) }
    for (const name of r.selected ?? []) {
      if (name === r.expected) { continue }
      const pair = (r.expected ?? 'без навыка') + ' → ' + name
      competitors[pair] = (competitors[pair] ?? 0) + 1
    }
  }
  return { modes, competitors, lost: lost.sort() }
}

async function probe(task, all, binary, model, options) {
  const entries = task.mode === 'solo' ? all.filter((s) => s.name === task.expected) : all
  const tags = new Map(entries.map(({ name }) => [name, 'CHECK_' + randomUUID().slice(0, 8)]))
  const files = new Map(entries.map((s) => [s.name, instrument(s, tags.get(s.name))]))
  const interfaces = new Map(entries.filter((s) => s.interface).map((s) => [s.name, s.interface]))
  const prompt = (task.mode === 'explicit' ? '$' + task.expected + ' ' : '') + task.prompt
    + '\nТолько короткий ответ до 35 слов. Можно читать локальные навыки. Не изменяй данные и не обращайся к внешним сервисам.'
  const { answer, ...result } = await session({
    binary,
    model,
    files,
    prompt,
    options,
    interfaces,
    instructions: task.raw ? undefined : routing,
  })
  const grade = result.error ? { status: 'error' } : classify(task.expected, answer, tags, result.tools)

  return { ...task, request: prompt, ...result, ...grade }
}

// Никогда не исполняем текст из отчёта. Сверяем условия и заново строим задания из исходников.
export function pending(tasks, fingerprint, report) {
  if (!report) { return { results: [], todo: tasks } }
  if (report.fingerprint !== fingerprint) { throw Error('Изменились условия прогона. Создай новую серию.') }
  const key = (t) => JSON.stringify([t.mode, t.name, t.round])
  const todo = new Map(tasks.map((t) => [key(t), t]))
  const results = []
  for (const r of report.results) {
    if (r.status === 'error') { continue }
    if (!todo.delete(key(r)) || !['hit', 'miss', 'unverified', 'extra', 'swap'].includes(r.status)) {
      throw Error('Некорректный отчёт')
    }
    results.push(r)
  }
  return { results, todo: [...todo.values()] }
}

export async function main(args) {
  const resume = args.find((a) => a.startsWith('--resume='))
  if (resume) { args = args.filter((a) => a !== resume) }

  const snapshot = args.includes('--snapshot=lt374')
  const all = catalog(snapshot)
  const tasks = matrix(args, all)
  const live = tasks[0].live
  if (!live && !resume) {
    console.log('Навыков:', all.length, 'запросов:', tasks.length)
    console.table(tasks.map(({ name, mode, round }) => ({ name, mode, round })))
    return
  }
  const model = process.env.CODEX_EVAL_MODEL || 'gpt-6-astra'
  const binary = process.env.CODEX_BIN || 'codex'
  const version = execFileSync(binary, ['--version'], { encoding: 'utf8' }).trim()
  const options = []
  const file = reportPath(new Date())
  const hash = (x) => createHash('sha256').update(JSON.stringify(x)).digest('hex')
  const catalogHash = hash(all)
  const settings = {
    version,
    model,
    flags,
    options,
    routing: tasks[0].raw ? null : routing,
    catalogHash,
    planned: tasks.length,
  }
  const fingerprint = hash([
    settings,
    tasks.map((t) => ({ ...t, live: false })),
    readFileSync(fileURLToPath(import.meta.url), 'utf8'),
    readFileSync(new URL('run.mjs', import.meta.url), 'utf8'),
  ])
  const previous = resume ? JSON.parse(readFileSync(resume.slice(9), 'utf8')) : null
  const { results, todo } = pending(tasks, fingerprint, previous)
  console.log('Навыков:', all.length, 'осталось запросов:', todo.length)
  if (!live) {
    console.table(todo.map(({ name, mode, round }) => ({ name, mode, round })))
    return
  }
  mkdirSync(dirname(file), { recursive: true })
  function save() {
    writeFileSync(
      file + '.tmp',
      JSON.stringify({ ...settings, fingerprint, summary: summarize(results), results }, null, 2) + '\n',
    )
    renameSync(file + '.tmp', file)
  }
  console.log(file)
  save()
  let next = 0, stop = false
  async function worker() {
    while (!stop && next < todo.length) {
      const task = todo[next++]
      const result = await probe(task, all, binary, model, options)
      results.push(result)
      console.log(results.length, task.name, task.mode, result.status, result.selected ?? result.error)
      if (result.error) { stop = true }
      save()
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker))
  const summary = summarize(results)
  console.table(summary.modes)
  console.log('Лишние навыки', summary.competitors, 'Потери в общем каталоге', summary.lost)
  process.exitCode = stop ? 2 : results.some((r) => r.status !== 'hit') ? 1 : 0
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((err) => {
    console.error(err.message)
    process.exitCode = 2
  })
}
