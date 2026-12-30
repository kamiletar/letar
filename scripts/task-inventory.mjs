#!/usr/bin/env bun
// Снимок нижних границ. Ничего не выдаёт и не изменяет в проверяемых репозиториях.
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { discoverProjects } from './tasks.mjs'

function git(dir, ...args) {
  return execFileSync('git', args, { cwd: dir, encoding: 'utf8', maxBuffer: 128 * 1024 * 1024 })
}

export function collectInventory(root) {
  const queues = new Map()
  const repositories = new Set()
  function include(prefix, high, project = null) {
    const current = queues.get(prefix)
    if (!/^[A-Z]{2,5}$/.test(prefix) || !Number.isSafeInteger(high)) {
      throw new Error('Некорректная граница номера ' + prefix)
    }
    if (current?.project && project && current.project !== project) {
      throw new Error('Префикс занят разными проектами: ' + prefix)
    }
    queues.set(prefix, {
      prefix,
      project: project ?? current?.project ?? null,
      high: Math.max(current?.high ?? 0, high),
    })
  }
  function record(path) {
    const match = /(?:^|\/)tasks\/(?:[^/]+\/)*([A-Z]{2,5})-(\d+)-[^/]+\.md$/.exec(path)
    if (match) { include(match[1], Number(match[2])) }
  }
  function visit(dir) {
    const common = git(dir, 'rev-parse', '--path-format=absolute', '--git-common-dir').trim()
    if (repositories.has(common)) { return }
    repositories.add(common)
    if (git(dir, 'rev-parse', '--is-shallow-repository').trim() === 'true') {
      throw new Error('Для снимка нужна полная история ' + dir)
    }
    // Включая удалённые файлы, старые имена, теги и ещё не слитые ветки.
    const history = git(
      dir,
      'log',
      '--all',
      '--reflog',
      '--full-history',
      '-m',
      '--no-renames',
      '--format=',
      '--name-only',
      '-z',
      '--',
      'tasks',
      ':(glob)apps/*/tasks/**',
      ':(glob)libs/*/tasks/**',
    )
    for (const path of history.split('\0')) { record(path) }
    const trees = git(dir, 'worktree', 'list', '--porcelain', '-z').split('\0')
    for (const line of trees) {
      if (!line.startsWith('worktree ')) { continue }
      const tree = line.slice(9)
      // У встроенного подмодуля Git может назвать основной рабочей копией его gitdir.
      const checkout = tree === common ? dir : tree
      if (!existsSync(checkout)) { throw new Error('Недоступная рабочая копия ' + checkout) }
      for (const config of discoverProjects(checkout)) {
        include(config.prefix, 0, config.name)
        for (const path of readdirSync(config.tasksDir, { recursive: true })) {
          record('tasks/' + path.replaceAll('\\', '/'))
        }
      }
      const staged = git(
        checkout,
        'ls-files',
        '--cached',
        '-z',
        '--',
        'tasks',
        ':(glob)apps/*/tasks/**',
        ':(glob)libs/*/tasks/**',
      )
      for (const path of staged.split('\0')) { record(path) }
    }
  }
  visit(root)
  const modules = join(root, '.gitmodules')
  if (existsSync(modules)) {
    for (const match of readFileSync(modules, 'utf8').matchAll(/^\s*path\s*=\s*(.+)$/gm)) {
      const dir = join(root, match[1].trim())
      if (!existsSync(join(dir, '.git'))) { throw new Error('Не инициализирован подмодуль ' + dir) }
      visit(dir)
    }
  }
  return [...queues.values()].sort((a, b) => a.prefix.localeCompare(b.prefix))
}

if (import.meta.main) {
  console.log(JSON.stringify(collectInventory(resolve(process.argv[2] ?? '.')), null, 2))
}
