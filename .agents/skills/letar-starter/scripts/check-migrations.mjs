import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

// Запуск из корня проверяемого чекаута. Для исторического SHA используем установленный здесь Nx.
const ref = process.argv[2]
function read(path) {
  return ref
    ? execFileSync('git', ['show', '--end-of-options', ref + ':' + path], { encoding: 'utf8' })
    : readFileSync(path, 'utf8')
}

const require = createRequire(resolve('package.json'))
const { Migrator } = require('./node_modules/nx/dist/src/command-line/migrate/migrate.js')
const { name, version } = JSON.parse(read('libs/nx-starter/package.json'))
const config = JSON.parse(read('libs/nx-starter/migrations.json'))
const test = read('libs/create-letar/scripts/test-upgrade.mjs')

// Прерываем проверку, если тест перешёл на другой способ задания ожидаемого плана.
const baseline = test.match(/const baseline = '([^']+)'/)?.[1]
const steps = test.match(/const steps = \[([^\]]+)\]/)?.[1]
const tail = test.match(/\.\.\.steps,([^\]]+)\]/)?.[1]
assert.ok(baseline && steps && tail, 'Сверь формат test-upgrade.mjs вручную')
function names(list) {
  assert.match(list, /^(?:\s*'[a-z0-9-]+'\s*,)*\s*'[a-z0-9-]+'\s*,?\s*$/)
  return Array.from(list.matchAll(/'([^']+)'/g), (match) => match[1])
}

const migrator = new Migrator({
  from: { [name]: baseline },
  getInstalledPackageVersion: () => baseline,
  fetch: async () => ({ ...config, version }),
})
migrator.packageUpdates = { [name]: { version } }
const { migrations } = await migrator.createMigrateJson({})
const actual = migrations.map((migration) => migration.name)
assert.deepEqual(actual, [...names(steps), ...names(tail)])
process.stdout.write(JSON.stringify({ ref, baseline, version, actual }) + '\n')
