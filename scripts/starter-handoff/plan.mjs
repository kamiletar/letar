#!/usr/bin/env node
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmdirSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { formatReport, planHandoff } from './report.mjs'

const usage = 'bun scripts/starter-handoff/plan.mjs plan <Nx-проект> [--json] [--allow-private apps/проект]'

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
    },
  })
  if (values.help) {
    process.stdout.write(usage + '\n')
  } else {
    if (positionals.length !== 2 || positionals[0] !== 'plan') { throw new Error(usage) }
    const directory = fileURLToPath(new URL('../..', import.meta.url))
    const report = planHandoff({
      directory,
      graph: nxGraph(directory),
      project: positionals[1],
      allowedPrivate: values['allow-private'],
    })
    process.stdout.write((values.json ? JSON.stringify(report, null, 2) : formatReport(report)) + '\n')
    if (report.status === 'blocked') { process.exitCode = 2 }
  }
} catch (error) {
  if (error.code?.startsWith('ERR_PARSE_ARGS')) { console.error(usage) }
  else { console.error(error.message) }
  process.exitCode = 1
}
