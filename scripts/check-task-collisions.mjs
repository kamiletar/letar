// Проверяем только новые номера корневой очереди в двух коммитах, без изменения рабочего дерева.
import { execFileSync } from 'node:child_process'
import { basename } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseTask } from './tasks.mjs'

function git(args, input) {
  return execFileSync('git', args, {
    cwd: fileURLToPath(new URL('../', import.meta.url)),
    input,
    maxBuffer: 64 * 1024 * 1024,
    stdio: 'pipe',
  })
}

export function resolveCommit(ref) {
  return git(['rev-parse', '--verify', '--end-of-options', ref + '^{commit}']).toString().trim()
}

export function readTree(tree) {
  const tasks = new Map()
  for (const entry of tree.split('\0')) {
    if (!entry) { continue }
    const [info, path] = entry.split('\t')
    const id = /^LT-\d+(?=-)/.exec(basename(path))?.[0]
    if (!id || !path.endsWith('.md')) { continue }
    if (tasks.has(id)) { throw new Error('Два файла для ' + id + ' в одном дереве') }
    tasks.set(id, { path, sha: info.split(' ')[2] })
  }
  return tasks
}

function snapshot(commit) {
  return readTree(git(['ls-tree', '-rz', commit, '--', 'tasks']).toString())
}

function loadTitles(entries) {
  if (!entries.length) { return }
  // Длины из cat-file заданы в байтах, включая многобайтный текст карточек.
  const data = git(['cat-file', '--batch'], entries.map((t) => t.sha + '\n').join(''))
  let offset = 0
  for (const entry of entries) {
    const end = data.indexOf(10, offset)
    const [sha, type, length] = data.toString('utf8', offset, end).split(' ')
    if (sha !== entry.sha || type !== 'blob' || !/^\d+$/.test(length)) { throw new Error(entry.path) }
    offset = end + 1 + Number(length)
    const { meta, error } = parseTask(data.toString('utf8', end + 1, offset))
    if (error || !meta.title || !basename(entry.path).startsWith(meta.id + '-')) {
      throw new Error(entry.path + ': ' + (error ?? 'проверьте id и title'))
    }
    entry.title = meta.title
    offset++
  }
}

export function compareTasks(base, left, right) {
  const result = []
  for (const [id, a] of left) {
    const b = right.get(id)
    if (base.has(id) || !b) { continue }
    if (basename(a.path) !== basename(b.path) || a.title !== b.title) {
      result.push({ id, left: a, right: b })
    }
  }
  return result.sort((a, b) => a.id.localeCompare(b.id))
}

function main(leftRef = 'HEAD', rightRef = 'origin/main') {
  const a = resolveCommit(leftRef)
  const b = resolveCommit(rightRef)
  const common = git(['merge-base', a, b]).toString().trim()
  const base = snapshot(common)
  const left = snapshot(a)
  const right = snapshot(b)
  const shared = [...left.keys()].filter((id) => !base.has(id) && right.has(id))
  loadTitles(shared.flatMap((id) => [left.get(id), right.get(id)]))
  const conflicts = compareTasks(base, left, right)
  console.log(`База ${common}, слева ${a}, справа ${b}`)
  for (const { id, left, right } of conflicts) {
    console.log(`${id}\n  < ${left.path} — ${left.title}\n  > ${right.path} — ${right.title}`)
  }
  console.log(`Требуют сверки: ${conflicts.length}`)
  return conflicts.length ? 1 : 0
}

if (import.meta.main) {
  try {
    process.exitCode = main(...process.argv.slice(2))
  } catch (error) {
    console.error('Проверка не завершена:', error.message)
    process.exitCode = 2
  }
}
