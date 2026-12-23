import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const files = execFileSync('git', ['ls-files', '-z', ':(glob)**/project.json'], { encoding: 'utf8' })
  .split('\0').filter(Boolean)
const commands = files.flatMap((file) => {
  const project = JSON.parse(readFileSync(file, 'utf8'))
  const target = project.targets?.['typecheck:tsgo']
  const command = target?.options?.command ?? target?.command
  const entries = target?.options?.commands ?? (command ? [command] : [])
  return entries.flatMap((entry, index) => {
    const [binary, ...args] = entry.split(/\s+/)
    if (binary !== 'tsgo') { return [] }
    return [{ name: project.name, index, cwd: target.options?.cwd ?? '.', args }]
  })
})
const noEmit = commands.filter(({ args }) => args.includes('--noEmit'))
const emit = commands.filter(({ args }) => args.includes('--emitDeclarationOnly'))
assert.equal(noEmit.length, 39, 'Изменился набор команд --noEmit')
assert.equal(new Set(noEmit.map(({ name }) => name)).size, 35, 'Изменился набор целей --noEmit')
assert.equal(emit.length, 57, 'Изменился набор опубликованных конфигураций выпуска')

if (process.argv.includes('--inventory')) {
  console.log(JSON.stringify({ noEmit, emit }, null, 2))
  process.exit(0)
}

const tsc = process.env.LT007_TSC
const report = process.env.LT007_REPORT
assert.ok(tsc && report, 'Задайте LT007_TSC и LT007_REPORT')
mkdirSync(report, { recursive: true })

function run(binary, args, cwd, name) {
  const result = spawnSync(binary, args, {
    cwd,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  })
  const log = (result.stdout ?? '') + (result.stderr ?? '')
  writeFileSync(resolve(report, name + '.log'), log + (result.error?.message ?? ''))
  if (result.status === null) {
    console.error(name, result.error ?? result.signal)
  }
  return { code: result.status, log }
}

const tsVersion = run(process.execPath, [tsc, '--version'], '.', 'typescript-version')
assert.equal(tsVersion.code, 0)
assert.equal(tsVersion.log.trim(), 'Version 7.1.2')
const bunVersion = run('bun', ['--version'], '.', 'bun-version')
assert.equal(bunVersion.code, 0)
assert.equal(bunVersion.log.trim(), '1.5.0')

function diagnostics(log, cwd) {
  return log.split(/\r?\n/).filter((line) => /error TS\d+:/.test(line)).map((line) => {
    const match = line.match(/^(.*?)\((\d+),(\d+)\): (error TS\d+:.*)$/)
    if (!match) { return line.trim() }
    const [, file, row, column, message] = match
    return [resolve(cwd, file), row, column, message].join(':')
  }).sort()
}

const comparisons = noEmit.map(({ name, index, cwd, args }) => {
  const key = name.replace(/[^a-z0-9_-]/gi, '_') + '-' + index
  const bun = run('bun', ['check', '--no-script', '--no-pretty', '--all', ...args], cwd, key + '-bun')
  const ts = run(
    process.execPath,
    [
      tsc,
      ...args,
      '--checkers',
      '1',
      '--pretty',
      'false',
      '--tsBuildInfoFile',
      resolve(report, key + '.tsbuildinfo'),
    ],
    cwd,
    key + '-tsc',
  )
  const bunDiagnostics = diagnostics(bun.log, cwd)
  const tscDiagnostics = diagnostics(ts.log, cwd)
  const match = JSON.stringify(bunDiagnostics) === JSON.stringify(tscDiagnostics)
  const result = { name, index, cwd, args, bunCode: bun.code, tscCode: ts.code, match, bunDiagnostics, tscDiagnostics }
  console.log(name, index, 'bun=' + bun.code, 'tsc=' + ts.code, 'диагностика совпала=' + match)
  return result
})
const noEmitOk = comparisons.every(({ bunCode, tscCode, match }) => bunCode === 0 && tscCode === 0 && match)

const fixture = resolve(report, 'negative')
mkdirSync(fixture, { recursive: true })
writeFileSync(resolve(fixture, 'index.ts'), 'export const value: number = "bad"\n')
writeFileSync(resolve(fixture, 'tsconfig.json'), '{"compilerOptions":{"strict":true},"files":["index.ts"]}\n')
const invalidBun = run('bun', ['check', '--no-script', '--no-pretty', '-p', fixture], '.', 'negative-bun')
const invalidTs = run(process.execPath, [tsc, '--noEmit', '--pretty', 'false', '-p', fixture], '.', 'negative-tsc')
const invalidBunDiagnostics = diagnostics(invalidBun.log, '.')
const invalidTsDiagnostics = diagnostics(invalidTs.log, '.')
const negativeOk = invalidBun.code === 1 && invalidTs.code === 2
  && invalidBunDiagnostics.length === 1 && invalidBunDiagnostics[0].includes('error TS2322:')
  && JSON.stringify(invalidBunDiagnostics) === JSON.stringify(invalidTsDiagnostics)

const configs = emit.map(({ cwd, args }) => {
  assert.equal(args[0], '--build')
  return resolve(cwd, args[1])
})
const emitted = new Set()
const batches = []
for (let offset = 0; offset < configs.length; offset += 10) {
  const batch = configs.slice(offset, offset + 10)
  const result = run(
    process.execPath,
    [
      tsc,
      '--build',
      ...batch,
      '--emitDeclarationOnly',
      '--force',
      '--checkers',
      '1',
      '--pretty',
      'false',
      '--listEmittedFiles',
    ],
    '.',
    'emit-' + offset,
  )
  const declarations = result.log.split(/\r?\n/)
    .filter((line) => line.startsWith('TSFILE: ') && line.endsWith('.d.ts'))
    .map((line) => line.slice('TSFILE: '.length))
  for (const file of declarations) { emitted.add(file) }
  batches.push({ configs: batch, code: result.code, declarations: declarations.length })
  console.log('Декларации:', batch.length, 'конфигураций; код', result.code, '; файлов', declarations.length)
}
const declarationsNearSources = [...emitted].filter((file) => file.includes('/src/') && !file.includes('/dist/'))
const emitOk = batches.every(({ code, declarations }) => code === 0 && declarations > 0)
  && declarationsNearSources.length === 0
const summary = {
  noEmitOk,
  negativeOk,
  emitOk,
  comparisons,
  batches,
  declarations: emitted.size,
  declarationsNearSources,
}
writeFileSync(resolve(report, 'summary.json'), JSON.stringify(summary, null, 2) + '\n')
const lines = [
  '### LT-007',
  '',
  '- Bun 1.5.0 / tsc 7.1.2.',
  '- Проверки без emit: ' + comparisons.length + ' команд, ' + (noEmitOk ? 'успех' : 'ошибка') + '.',
  '- Выпуск деклараций: ' + configs.length + ' конфигураций, ' + emitted.size + ' уникальных .d.ts, '
  + (emitOk ? 'успех' : 'ошибка') + '.',
]
console.log(lines.join('\n'))
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join('\n') + '\n')
}
process.exitCode = Number(!noEmitOk || !negativeOk || !emitOk)
