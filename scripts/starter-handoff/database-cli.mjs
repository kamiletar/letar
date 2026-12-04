#!/usr/bin/env node
import { readFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { makeDatabaseBundle, restoreDatabase } from './database.mjs'

const usage = [
  'bun scripts/starter-handoff/database-cli.mjs snapshot --service <источник> --output <новый каталог>',
  '  --checks <проверки.json> --revision <Git SHA>',
  'bun scripts/starter-handoff/database-cli.mjs plan|restore --service <админ-сервис> --bundle <закрытый каталог>',
  '  --sha256 <полученный отдельно SHA-256> --database <новая БД> --owner <роль> --free-bytes <байты>',
  '  [--report <новый приватный файл> для restore]',
].join('\n')

try {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      help: { type: 'boolean', short: 'h' },
      service: { type: 'string' },
      output: { type: 'string' },
      checks: { type: 'string' },
      revision: { type: 'string' },
      bundle: { type: 'string' },
      sha256: { type: 'string' },
      database: { type: 'string' },
      owner: { type: 'string' },
      'free-bytes': { type: 'string' },
      report: { type: 'string' },
    },
  })
  const [action] = positionals
  if (values.help) {
    console.log(usage)
  } else if (positionals.length !== 1 || !values.service) {
    throw new Error(usage)
  } else if (action === 'snapshot' && values.output && values.checks && values.revision) {
    console.log(JSON.stringify(
      await makeDatabaseBundle({
        service: values.service,
        output: values.output,
        checks: JSON.parse(await readFile(values.checks, 'utf8')),
        sourceRevision: values.revision,
      }),
    ))
  } else if (
    ['plan', 'restore'].includes(action) && values.bundle && values.sha256 && values.database && values.owner
    && values['free-bytes'] && (action === 'plan' || values.report)
  ) {
    const report = await restoreDatabase({
      service: values.service,
      bundle: values.bundle,
      expectedSha256: values.sha256,
      database: values.database,
      owner: values.owner,
      freeBytes: values['free-bytes'],
      report: values.report,
    }, action === 'restore')
    console.log(JSON.stringify(
      action === 'plan'
        ? {
          status: report.state,
          version: report.target.version,
          requiredBytes: report.target.requiredBytes,
          reportedFreeBytes: report.target.reportedFreeBytes,
        }
        : report,
    ))
  } else {
    throw new Error(usage)
  }
} catch (error) {
  console.error(error instanceof SyntaxError ? 'Некорректный JSON параметров или закрытого пакета.' : error.message)
  process.exitCode = 1
}
