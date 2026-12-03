#!/usr/bin/env node
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmdirSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { formatReport, planHandoff } from './report.mjs'

const usage = [
  'bun scripts/starter-handoff/plan.mjs plan <Nx-проект> [--json] [--allow-private apps/проект]',
  'bun scripts/starter-handoff/plan.mjs export <Nx-проект> --plan <отчёт.json> --include <проект> --output <каталог>',
  '  [--include <ещё-проект>] [--allow-private apps/проект] [--plugin-tarball <архив.tgz>]',
].join('\n')

function nxGraph(directory) {
  const require = createRequire(join(directory, 'package.json'))
  const nxManifest = require.resolve('nx/package.json')
  const executable = join(dirname(nxManifest), require(nxManifest).bin.nx)
  const scratch = mkdtempSync(join(tmpdir(), 'letar-handoff-'))
  const output = join(scratch, 'graph.json')
  try {
    execFileSync(process.execPath, [executable, 'graph', '--file=' + output], {
      cwd: directory,
      env: { ...process.env, NX_DAEMON: 'false', NX_NO_CLOUD: 'true', NX_WORKSPACE_ROOT_PATH: directory },
      stdio: 'ignore',
      timeout: 120_000,
    })
    return JSON.parse(readFileSync(output, 'utf8')).graph
  } catch {
    throw new Error('Nx не построил граф. Проверь локальный nx graph и доступность исходных проектов.')
  } finally {
    rmSync(output, { force: true })
    rmdirSync(scratch)
  }
}

try {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      json: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
      'allow-private': { type: 'string', multiple: true },
      include: { type: 'string', multiple: true },
      plan: { type: 'string' },
      output: { type: 'string' },
      'plugin-tarball': { type: 'string' },
    },
  })
  if (values.help) {
    process.stdout.write(usage + '\n')
  } else {
    const [command, project] = positionals
    if (positionals.length !== 2 || !['plan', 'export'].includes(command)) { throw new Error(usage) }
    const directory = fileURLToPath(new URL('../..', import.meta.url))
    const allowedPrivate = values['allow-private']
    if (command === 'plan') {
      const report = planHandoff({ directory, graph: nxGraph(directory), project, allowedPrivate })
      process.stdout.write((values.json ? JSON.stringify(report, null, 2) : formatReport(report)) + '\n')
      if (report.status === 'blocked') { process.exitCode = 2 }
    } else {
      if (!values.plan || !values.output || !values.include?.length) { throw new Error(usage) }
      const { exportHandoff } = await import('./export.mjs')
      const destination = await exportHandoff({
        directory,
        graph: nxGraph(directory),
        project,
        allowedPrivate,
        approved: JSON.parse(readFileSync(values.plan, 'utf8')),
        include: values.include,
        output: values.output,
        pluginTarball: values['plugin-tarball'],
      })
      console.log(`Репозиторий подготовлен в ${destination}. Проверь его по README перед передачей.`)
    }
  }
} catch (error) {
  if (error.code?.startsWith('ERR_PARSE_ARGS')) { console.error(usage) }
  else { console.error(error.message) }
  process.exitCode = 1
}
