import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const app = new URL('./workspace/<APP_DIRECTORY>/', import.meta.url)
const requireFromApp = createRequire(new URL('./prisma.config.ts', app))
const migrate = spawnSync(process.execPath, [
  requireFromApp.resolve('prisma/build/index.js'),
  'migrate',
  'deploy',
  '--config',
  'prisma.config.ts',
], { cwd: fileURLToPath(app), stdio: 'inherit' })
process.exitCode = migrate.status ?? 1
