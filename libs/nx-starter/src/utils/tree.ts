import { getProjects, readJson, type Tree } from '@nx/devkit'

const segment = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/
const reserved = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/i

/** Валидирует относительный каталог и npm-имя до любых изменений Tree. */
export function projectLocation(name: string, scope: string, directory: string) {
  if (typeof name !== 'string' || !segment.test(name)) {
    throw new Error('name должен быть в kebab-case без scope и пути')
  }
  if (typeof scope !== 'string' || !segment.test(scope)) { throw new Error('scope должен быть в kebab-case без @') }
  if (typeof directory !== 'string' || !directory.split('/').every((part) => segment.test(part))) {
    throw new Error('directory должен быть относительным путём из kebab-case сегментов')
  }
  if ([name, ...directory.split('/')].some((part) => reserved.test(part))) {
    throw new Error('Имя каталога зарезервировано в Windows')
  }
  if (`@${scope}/${name}`.length > 214) { throw new Error('npm-имя длиннее 214 символов') }
  return { directory: `${directory}/${name}`, packageName: `@${scope}/${name}` }
}

/** Отказ при коллизии каталога или имени проекта, включая различия регистра. */
export function assertProjectIsFree(tree: Tree, directory: string, name: string, packageName: string): void {
  const names = new Set([name.toLowerCase(), packageName.toLowerCase()])
  const target = directory.toLowerCase()
  for (const [projectName, project] of getProjects(tree)) {
    const root = project.root.toLowerCase()
    const manifest = root ? `${project.root}/package.json` : 'package.json'
    const npmName = tree.exists(manifest) ? readJson<{ name?: string }>(tree, manifest).name : undefined
    if (
      names.has(projectName.toLowerCase()) || (npmName && names.has(npmName.toLowerCase()))
      || root === target || root.startsWith(`${target}/`)
      || (root && target.startsWith(`${root}/`))
    ) {
      throw new Error(`${directory} или имя ${packageName} уже существует`)
    }
  }
  // Tree.exists недостаточно для каталогов, отличающихся регистром на Linux.
  function visit(path: string): void {
    for (const child of tree.children(path)) {
      const next = path ? `${path}/${child}` : child
      if (tree.isFile(next) && target.startsWith(`${next.toLowerCase()}/`)) {
        throw new Error(`${next} уже существует как файл`)
      }
      if (next.toLowerCase() === target) { throw new Error(`${directory} уже существует`) }
      if (!tree.isFile(next) && target.startsWith(`${next.toLowerCase()}/`)) { visit(next) }
    }
  }
  visit('')
}
