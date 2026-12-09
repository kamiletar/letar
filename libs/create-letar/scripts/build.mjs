import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
const dist = join(root, 'dist')
const read = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'))
const pkg = read('package.json')
const compatibility = read('../nx-starter/src/compatibility/compatibility.json')

if (
  pkg.version !== compatibility.pluginVersion
  || pkg.dependencies['create-nx-workspace'] !== compatibility.dependencies['create-nx-workspace']
) {
  throw new Error('Версии create-letar, пресета и create-nx-workspace расходятся.')
}

mkdirSync(dist, { recursive: true })
const { eslint, typescript } = compatibility.dependencies
writeFileSync(join(dist, 'compatibility.json'), JSON.stringify({ eslint, typescript, ...compatibility.runtime }) + '\n')
execFileSync(process.execPath, [require.resolve('typescript/bin/tsc'), '-p', 'tsconfig.lib.json'], {
  cwd: root,
  stdio: 'inherit',
})
for (const file of ['README.md', 'CHANGELOG.md', 'LICENSE']) { cpSync(join(root, file), join(dist, file)) }
execFileSync(process.execPath, [resolve(root, '../../scripts/write-publish-package-json.mjs')], {
  cwd: root,
  stdio: 'inherit',
})
