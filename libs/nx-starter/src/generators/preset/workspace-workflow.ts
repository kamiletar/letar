import { readJson, type Tree, updateJson, writeJson } from '@nx/devkit'
import { readFileSync } from 'node:fs'

const queueCommand = 'letar-tasks --root .'
const queueCheck = queueCommand + ' check'

export function installWorkspaceWorkflow(tree: Tree) {
  updateJson<{ name: string; scripts?: Record<string, string> }>(tree, 'package.json', (pkg) => {
    const scripts: Record<string, string> = { tasks: queueCommand, 'tasks:check': queueCheck, ...pkg.scripts }
    const check = scripts.check
    if (check !== queueCheck && !check?.startsWith(queueCheck + ' && ')) {
      scripts.check = check ? queueCheck + ' && ' + check : queueCheck
    }
    return { ...pkg, scripts }
  })

  if (!tree.exists('CHANGELOG.md')) {
    tree.write('CHANGELOG.md', readFileSync(new URL('./files-workflow/CHANGELOG.md', import.meta.url)))
  }

  const configPath = 'tasks/tasks.json'
  if (!tree.exists(configPath)) {
    // Существующую очередь без конфигурации команда регистрирует сама, сохраняя её идентификаторы.
    if (tree.children('tasks').some((entry) => entry !== 'README.md')) { return }
    const registered = ['apps', 'libs'].flatMap((group) =>
      tree.children(group).map((name) => group + '/' + name + '/tasks/tasks.json')
        .filter((path) => tree.exists(path))
        .map((path) => readJson<{ project: string; prefix: string }>(tree, path))
    )
    const workspace = readJson<{ name: string }>(tree, 'package.json').name
    let project = workspace
    while (registered.some((entry) => entry.project === project)) { project += '-workspace' }
    const prefix = ['REPO', ...Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ', (letter) => 'REPO' + letter)]
      .find((candidate) => registered.every((entry) => entry.prefix !== candidate))
    if (!prefix) { throw new Error('Укажи свободный префикс корневой очереди в tasks/tasks.json.') }
    writeJson(tree, configPath, { project, prefix, frozen: [] })
  }
  if (!tree.exists('tasks/README.md')) {
    tree.write('tasks/README.md', readFileSync(new URL('./files-workflow/tasks.md', import.meta.url)))
  }
}
