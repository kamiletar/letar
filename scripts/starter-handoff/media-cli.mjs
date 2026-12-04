#!/usr/bin/env node
import { parseArgs } from 'node:util'
import { makeMediaBundle, restoreMedia } from './media.mjs'

const usage = [
  'bun scripts/starter-handoff/media-cli.mjs snapshot --source <каталог медиа> --output <новый каталог пакета>',
  'bun scripts/starter-handoff/media-cli.mjs restore --bundle <закрытый пакет> --sha256 <SHA файлового манифеста>',
  '  --output <новый каталог медиа>',
].join('\n')

try {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      help: { type: 'boolean', short: 'h' },
      source: { type: 'string' },
      bundle: { type: 'string' },
      sha256: { type: 'string' },
      output: { type: 'string' },
    },
  })
  const [action] = positionals
  if (values.help) {
    console.log(usage)
  } else if (positionals.length !== 1 || !values.output) {
    throw new Error(usage)
  } else if (action === 'snapshot' && values.source) {
    console.log(JSON.stringify(await makeMediaBundle({ source: values.source, output: values.output })))
  } else if (action === 'restore' && values.bundle && values.sha256) {
    console.log(JSON.stringify(
      await restoreMedia({
        bundle: values.bundle,
        output: values.output,
        expectedSha256: values.sha256,
      }),
    ))
  } else {
    throw new Error(usage)
  }
} catch (error) {
  console.error(error instanceof SyntaxError ? 'Некорректный JSON манифеста медиа.' : error.message)
  process.exitCode = 1
}
