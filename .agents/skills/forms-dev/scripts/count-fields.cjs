// Считаем прямые JSX-вызовы в приложениях. Граф Nx читается из локального артефакта.
const { execFileSync, spawnSync } = require('node:child_process')
const { readFileSync } = require('node:fs')
const ts = require('typescript')

const nodes = JSON.parse(readFileSync('.claude/artifacts/fm-graph.json', 'utf8')).graph.nodes
const roots = Object.values(nodes).map((node) => node.data.root).sort((a, b) => b.length - a.length)
const registry = readFileSync('libs/forms/src/lib/declarative/index.ts', 'utf8')
const fields = new Map()
for (const group of ['Field', 'Document']) {
  const block = registry.split('const Form' + group + ' = {')[1]?.split('\n}')[0]
  if (!block) { throw new Error('Изменился формат реестра Form' + group) }
  for (const [, key] of block.matchAll(/^  (\w+):/gm)) { fields.set(group + '.' + key, new Set()) }
}
for (const key of ['PlainText', 'RichText', 'DataGrid', 'TableEditor']) { fields.set('Field.' + key, new Set()) }
const files = execFileSync('rg', ['-l', '-0', '-g', '*.{ts,tsx,js,jsx,mjs,mts}', '\\.(Field|Document)\\.', 'apps'], {
  encoding: 'utf8',
}).split('\0').filter(Boolean)
function inspect(path, root, read) {
  if (
    !root || root.startsWith('apps/form-') || root.endsWith('-e2e')
    || /\/(generated|__tests__|e2e)\/|\.(spec|test|stories)\.|\.d\.ts$/.test(path)
  ) { return }
  const file = ts.createSourceFile(path, read(), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  function walk(node) {
    if (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) {
      const key = node.tagName.getText(file).match(/\.(Field\.\w+|Document\.\w+)$/)?.[1]
      fields.get(key)?.add(root)
    }
    ts.forEachChild(node, walk)
  }
  walk(file)
}
for (const name of files) {
  const path = name.replaceAll('\\', '/')
  inspect(path, roots.find((r) => path.startsWith(r + '/')), () => readFileSync(path, 'utf8'))
}

// Для пустых каталогов читаем закреплённые объекты Git без checkout и сети.
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const archived = []
const missing = []
for (const line of git('submodule', 'status').split('\n')) {
  const match = line.match(/^-([a-f0-9]+) (apps\/\S+)/)
  if (!match) { continue }
  const [, sha, root] = match
  try {
    const repo = ['--git-dir=' + git('rev-parse', '--git-path', 'modules/' + root), '--work-tree=.']
    const projects = git(...repo, 'ls-tree', '-r', '--name-only', sha).split('\n').filter((p) =>
      p.endsWith('project.json')
    )
    if (projects.length !== 1 || projects[0] !== 'project.json') { throw new Error('Проверь границы проектов вручную') }
    const hits = spawnSync('git', [
      ...repo,
      'grep',
      '-IlzE',
      '\\.(Field|Document)\\.',
      sha,
      '--',
      '*.tsx',
      '*.ts',
      '*.jsx',
      '*.js',
      '*.mts',
      '*.mjs',
    ], { encoding: 'utf8' })
    if (hits.status !== 0 && hits.status !== 1) { throw new Error('Не удалось проверить подмодуль') }
    for (const ref of hits.stdout.split('\0').filter(Boolean)) {
      inspect(root + '/' + ref.slice(sha.length + 1), root, () => git(...repo, 'show', ref))
    }
    archived.push({ root, sha })
  } catch {
    missing.push(root)
  }
}
if (missing.length) { process.exitCode = 1 }
const used = [...fields.values()].filter((s) => s.size)
console.log(
  JSON.stringify(
    {
      archived,
      missing,
      projects: new Set(used.flatMap((s) => [...s])).size,
      used: used.length,
      counts: Object.fromEntries([...fields].map(([k, v]) => [k, v.size])),
    },
    null,
    2,
  ),
)
