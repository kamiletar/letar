import { lstatSync, readdirSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import { check, inspect, read, skills } from './check-skill-common.mjs'

function* markdown(dir) {
  for (const file of readdirSync(dir).sort()) {
    const path = dir + '/' + file
    if (inspect(path) !== 'ok') { throw new Error('Недоступен путь ' + path) }
    if (file.endsWith('.md')) { yield path }
    else if (lstatSync(path).isDirectory()) { yield* markdown(path) }
  }
}

function hasAnchor(file, id) {
  const text = read(file)
  if (
    text.includes('{#' + id + '}') || text.includes('id="' + id + '"') || text.includes("id='" + id + "'")
  ) { return true }
  return [...text.matchAll(/^#+ (.+)$/gm)].some(([, heading]) =>
    heading.trim().toLowerCase().replace(/[^\p{L}\p{N}_ -]/gu, '').replaceAll(' ', '-') === id
  )
}

check(() => {
  const modules = inspect('.gitmodules') === 'missing'
    ? []
    : [...read('.gitmodules').matchAll(/^\s*path\s*=\s*(.+)$/gm)].map((m) => m[1].trim().replace(/^"|"$/g, ''))
  const tasks = read('scripts/tasks.mjs')
  const commands = new Set([...tasks.matchAll(/(?:\bcase\s+|\bcmd\s*===\s*)['"]([\w-]+)['"]/g)].map((m) => m[1]))
  if (!commands.size) { throw new Error('Не найден диспетчер tasks.mjs') }
  let errors = 0
  const stats = { ссылка: [0, 0], команда: [0, 0] }
  for (const { folder } of skills()) {
    for (const path of markdown(folder)) {
      for (const [index, line] of read(path).split('\n').entries()) {
        function report(kind, target, reason) {
          const skip = reason === 'пропуск'
          stats[kind][Number(skip)]++
          if (!reason) { return }
          if (!skip) { errors++ }
          console.log(path + ':' + (index + 1), kind, reason, target)
        }
        function verify(kind, target, local, anchor = '', command = '') {
          const state = inspect(local)
          if (state === 'outside') { return report(kind, target, 'вне корня или ссылка') }
          const key = relative('.', local).replaceAll('\\', '/')
          if (state === 'missing') {
            const sub = modules.find((m) => key === m || key.startsWith(m + '/'))
            if (sub && inspect(sub + '/.git') === 'missing') { return report(kind, target, 'пропуск') }
            return report(kind, target, 'нет файла')
          }
          if (anchor && local.endsWith('.md') && !hasAnchor(local, anchor)) { return report(kind, target, 'нет якоря') }
          if (command && !commands.has(command)) { return report(kind, target, 'нет подкоманды') }
          report(kind, target)
        }
        for (const [, url] of line.matchAll(/\]\(((?:[^()\s]|\([^()]*\))+)\)/g)) {
          if (/^(?:[a-z]+:|\/\/)/i.test(url) || /[<>{}$]/.test(url)) {
            stats.ссылка[1]++
            continue
          }
          const [target, hash] = url.split('#')
          const file = decodeURIComponent(target.split('?')[0])
          const local = file ? resolve(file.startsWith('/') ? '.' : dirname(path), file.replace(/^\//, '')) : path
          verify('ссылка', url, local, hash ? decodeURIComponent(hash) : '')
        }
        for (const match of line.matchAll(/\bbun[ \t]+(scripts\/[^\s`"'|;&)]+)(?:[ \t]+([^\s`"'|;&)]+))?/g)) {
          const [, script, arg] = match
          // В контейнере рабочий каталог отличается от корня репозитория.
          if (/\bdocker\b[^;&|`]*\bexec\b[^;&|`]*$/.test(line.slice(0, match.index))) {
            stats.команда[1]++
            continue
          }
          if (!/^scripts\/[\w./-]+$/.test(script)) {
            stats.команда[1]++
            continue
          }
          const cmd = script === 'scripts/tasks.mjs' && /^[a-z][\w-]*$/.test(arg ?? '') ? arg : ''
          verify('команда', cmd ? script + ' ' + cmd : script, script, '', cmd)
        }
      }
    }
  }
  for (const [kind, [checked, skipped]] of Object.entries(stats)) {
    console.log(kind, 'проверено', checked, 'пропущено', skipped)
  }
  console.log('Находок:', errors)
  return errors
})
