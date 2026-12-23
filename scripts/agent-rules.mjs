import { lstatSync, readdirSync, readFileSync } from 'node:fs'
import { isAbsolute, join, relative, resolve } from 'node:path'

const root = resolve(import.meta.dir, '..')
const directory = join(root, '.claude/rules')

// Читаем сами правила, чтобы у Codex и Claude Code не расходились списки путей.
export function matchingRules(paths, base = root, verified) {
  const files = paths.map((file) => relative(base, resolve(base, file.replaceAll('\\', '/'))).replaceAll('\\', '/'))
  const ruleRoot = base === root ? directory : join(base, '.claude/rules')
  const prefix = '.claude/rules/'
  const names = verified
    ? [...verified.keys()].filter((path) => path.startsWith(prefix)).map((path) => path.slice(prefix.length))
    : readdirSync(ruleRoot, { recursive: true })
  return names.sort().filter((name) => {
    if (!name.endsWith('.md')) { return false }
    const text = (verified ? verified.get(prefix + name) : readFileSync(join(ruleRoot, name), 'utf8')).replace(
      /^\uFEFF/,
      '',
    )
    if (!text.startsWith('---')) { return true }
    const header = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(text)
    if (!header) { throw new Error(`Не закрыт заголовок ${name}`) }
    const patterns = Bun.YAML.parse(header[1])?.paths
    if (patterns === undefined) { return true }
    if (!Array.isArray(patterns) || !patterns.length || patterns.some((p) => typeof p !== 'string' || !p.trim())) {
      throw new Error(`Ожидался непустой список paths в ${name}`)
    }
    return patterns.some((pattern) => {
      const glob = new Bun.Glob(pattern)
      return files.some((file) => glob.match(file))
    })
  }).map((name) => name.replaceAll('\\', '/'))
}

// Codex, запущенный из корня, не получает инструкции дочерних каталогов при старте.
export function nestedInstructions(paths, base = root, verified) {
  const found = new Set()
  for (const file of paths) {
    const path = relative(base, resolve(base, file.replaceAll('\\', '/'))).replaceAll('\\', '/')
    if (!path || isAbsolute(path) || path === '..' || path.startsWith('../')) { continue }
    const parts = path.split('/')
    let prefix = ''
    for (const part of parts) {
      prefix += part + '/'
      // Не читаем инструкции за пределами проекта через junction или символические ссылки.
      if (!lstatSync(join(base, prefix.slice(0, -1)), { throwIfNoEntry: false })?.isDirectory()) { break }
      for (const name of ['AGENTS.override.md', 'AGENTS.md']) {
        const target = join(base, prefix, name)
        const text = verified
          ? verified.get(prefix + name)
          : lstatSync(target, { throwIfNoEntry: false })?.isFile()
          ? readFileSync(target, 'utf8')
          : undefined
        if (text?.trim()) {
          found.add(prefix + name)
          break
        }
      }
    }
  }
  return [...found]
}

if (import.meta.main) {
  // Карта нужна Codex при старте. При подборе по путям она уже прочитана.
  if (process.argv.length === 2) { console.log('scripts/codex-skill-routing.md') }
  for (const path of nestedInstructions(process.argv.slice(2))) { console.log(path) }
  for (const name of matchingRules(process.argv.slice(2))) {
    console.log(`.claude/rules/${name}`)
  }
}
