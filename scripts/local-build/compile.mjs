// Запускается только в изолированном этапе сборки.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs'
const name = process.argv[2]
const cwd = 'apps/' + name
const read = (path) => JSON.parse(readFileSync(path, 'utf8'))
const project = read(cwd + '/project.json')
const command = project.targets.build?.options?.command ?? 'next build --webpack'
if (!/^next build( --webpack)?$/.test(command)) { throw Error('Неподдерживаемая цель Nx: ' + command) }
mkdirSync('node_modules/@letar', { recursive: true })
for (const lib of readdirSync('libs')) {
  const pkg = read('libs/' + lib + '/package.json')
  symlinkSync('../../libs/' + lib, 'node_modules/' + pkg.name)
}
// В минимальном workspace нет плагинов и целей разработки монорепозитория.
writeFileSync('nx.json', '{}')
writeFileSync(
  cwd + '/project.json',
  JSON.stringify({ name, targets: { build: { executor: 'nx:run-commands', options: { cwd, command } } } }),
)
const run = (bin, args) => execFileSync(bin, args, { cwd, stdio: 'inherit' })
if (existsSync('generate.mjs')) {
  const { generate } = await import('./generate.mjs')
  generate(name, project, run)
}
if (name === 'pravda') {
  run('node', ['scripts/update-sw-version.mjs'])
  run('tsx', ['scripts/generate-og-images.ts'])
  if (!existsSync(cwd + '/public/og/home.png')) { throw Error('Нет OG-изображений') }
}
execFileSync('nx', ['run', name + ':build', '--skip-nx-cache', '--parallel=1', '--outputStyle=static'], {
  stdio: 'inherit',
})
if (name === 'pravda') { run('node', ['scripts/fix-rsc-paths.mjs']) }
const assets = cwd + (name === 'pravda' ? '/out' : '/.next/static')
for (const file of readdirSync(assets, { recursive: true })) {
  if (file.endsWith('.map')) { unlinkSync(assets + '/' + file) }
}
