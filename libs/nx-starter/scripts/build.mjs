import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
const require = createRequire(import.meta.url)
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const compatibility = JSON.parse(readFileSync(join(root, 'src/compatibility/compatibility.json'), 'utf8'))
if (version !== compatibility.pluginVersion) {
  throw new Error('Версия compatibility manifest должна совпадать с package.json')
}

// Удаляется только dist этого пакета, вычисленный относительно самого скрипта.
rmSync(dist, { recursive: true, force: true })
mkdirSync(dist, { recursive: true })
execFileSync(process.execPath, [require.resolve('typescript/bin/tsc'), '-p', 'tsconfig.build.json'], {
  cwd: root,
  stdio: 'inherit',
})

// Сохраняем расположение шаблонов рядом с JS генераторов и переносим JSON/Markdown.
function copyAssets(source, target) {
  for (const entry of readdirSync(source, { withFileTypes: true })) {
    const from = join(source, entry.name)
    const to = join(target, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === 'files' || entry.name.startsWith('files-')) {
        cpSync(from, to, { recursive: true })
      } else {
        copyAssets(from, to)
      }
    } else if (/\.(json|md)$/.test(entry.name)) {
      mkdirSync(target, { recursive: true })
      cpSync(from, to)
    }
  }
}
copyAssets(join(root, 'src'), dist)

const taskSources = resolve(root, '../../scripts')
const taskTarget = join(dist, 'tasks')
mkdirSync(join(taskTarget, 'lib'), { recursive: true })
cpSync(join(taskSources, 'lib/repo-root.mjs'), join(taskTarget, 'lib/repo-root.mjs'))
const taskScript = readFileSync(join(taskSources, 'tasks.mjs'), 'utf8')
writeFileSync(
  join(taskTarget, 'tasks.mjs'),
  taskScript.replace(/^#![^\r\n]*/, '#!/usr/bin/env node')
    .replaceAll('bun scripts/tasks.mjs', 'bun run tasks')
    .replace('.claude/docs/tasks-per-file.md', 'tasks/README.md'),
  { mode: 0o755 },
)
for (const file of ['generators.json', 'migrations.json', 'README.md', 'CHANGELOG.md', 'LICENSE']) {
  cpSync(join(root, file), join(dist, file))
}
execFileSync(process.execPath, [resolve(root, '../../scripts/write-publish-package-json.mjs')], {
  cwd: root,
  stdio: 'inherit',
})
