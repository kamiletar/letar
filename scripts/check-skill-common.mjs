import { lstatSync, readdirSync, readFileSync } from 'node:fs'
import { isAbsolute, relative, resolve } from 'node:path'

const root = process.cwd()
export const base = '.agents/skills'

// Не переходим по ссылкам и junction даже при проверке отсутствующей цели.
export function inspect(file) {
  const local = relative(root, resolve(file)).replaceAll('\\', '/')
  if (isAbsolute(local) || local === '..' || local.startsWith('../')) { return 'outside' }
  let path = root
  for (const part of local.split('/')) {
    path = resolve(path, part)
    const stat = lstatSync(path, { throwIfNoEntry: false })
    if (!stat) { return 'missing' }
    if (stat.isSymbolicLink()) { return 'outside' }
  }
  return 'ok'
}
export function read(path) {
  if (inspect(path) !== 'ok') { throw new Error('Недоступен файл ' + path) }
  return readFileSync(path, 'utf8').replace(/^\uFEFF/, '').replaceAll('\r\n', '\n')
}
export function* skills() {
  if (inspect(base) !== 'ok') { throw new Error('Недоступен каталог ' + base) }
  const dirs = readdirSync(base).sort()
  let found = false
  for (const name of dirs) {
    const folder = base + '/' + name
    const stat = lstatSync(folder)
    if (stat.isSymbolicLink()) { throw new Error('Ссылка вместо каталога ' + folder) }
    if (!stat.isDirectory()) { continue }
    const path = folder + '/SKILL.md'
    found = true
    yield { name, folder, path, text: read(path) }
  }
  if (!found) { throw new Error('Нет навыков в ' + base) }
}
export function check(run) {
  try {
    process.exitCode = run() ? 1 : 0
  } catch (error) {
    console.error('Проверка не завершена:', error.message)
    process.exitCode = 2
  }
}
