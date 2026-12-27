#!/usr/bin/env bun
// Проверяет локальные ссылки в общих публичных инструкциях и документации.

import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs'
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

function readMarkdown(file) {
  const text = readFileSync(file, 'utf8')
  const targets = new Set()
  const anchors = new Set()
  Bun.markdown.render(text, {
    link(label, { href }) {
      targets.add(href)
      return label
    },
    image(label, { src }) {
      targets.add(src)
      return label
    },
    heading(label) {
      const explicit = /\s+\{#([^\s}]+)\}$/.exec(label)
      if (explicit) {
        anchors.add(explicit[1])
        return label
      }
      const base = label.toLowerCase().replace(/\p{Variation_Selector}/gu, '').replace(/[^\p{L}\p{M}\p{N}_ -]/gu, '')
        .replaceAll(' ', '-')
      let slug = base
      for (let i = 1; anchors.has(slug); i++) {
        slug = base + '-' + i
      }
      anchors.add(slug)
      return label
    },
  })

  // Идентификаторы из HTML учитываются только вне блоков и фрагментов кода.
  if (/\b(?:id|name)\s*=/.test(text)) {
    const html = Bun.markdown.html(text).replace(new RegExp('<!--.*?-->', 'gs'), '')
    for (const tag of html.matchAll(/<[a-z][^>]*>/gi)) {
      for (const match of tag[0].matchAll(/\s(?:id|name)\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/gi)) {
        anchors.add(match[1] ?? match[2] ?? match[3])
      }
    }
  }

  anchors.add('top')
  return { targets, anchors }
}

function isOutside(root, path) {
  const name = relative(root, path)
  return isAbsolute(name) || name === '..' || name.startsWith('..' + sep)
}

function missingSubmodules(root) {
  const config = join(root, '.gitmodules')
  if (!existsSync(config)) return []

  const paths = readFileSync(config, 'utf8').matchAll(/^[ \t]*path\s*=\s*(.+?)\s*$/gm)
  return Array.from(paths, ([, path]) => resolve(root, path)).filter((path) => !existsSync(join(path, '.git')))
}

function localDestination(root, file, target) {
  const [address, anchor = ''] = target.split(/#(.*)/s, 2)
  try {
    const path = decodeURIComponent(address.split('?', 1)[0])
    if (/[\\:\0]/.test(path) || path.startsWith('//')) return { reason: 'недопустимый путь' }
    const destination = !path ? file : path.startsWith('/') ? resolve(root, path.slice(1)) : resolve(dirname(file), path)
    return { destination, fragment: decodeURIComponent(anchor) }
  } catch {
    return { reason: 'некорректное кодирование ссылки' }
  }
}

export function auditDocLinks(root, sources) {
  root = realpathSync(root)
  const unavailableDirs = missingSubmodules(root)
  const markdown = new Map()
  function load(path) {
    if (!markdown.has(path)) markdown.set(path, readMarkdown(path))
    return markdown.get(path)
  }

  const broken = []
  const unavailable = []
  for (const source of sources) {
    const file = join(root, source)
    for (const target of load(file).targets) {
      if (/^(?:[a-z][\w+.-]*:|\/\/)/i.test(target)) continue
      const item = { source, target }
      const { destination, fragment, reason } = localDestination(root, file, target)
      if (reason) {
        broken.push({ ...item, reason })
        continue
      }
      if (isOutside(root, destination) || (existsSync(destination) && isOutside(root, realpathSync(destination)))) {
        broken.push({ ...item, reason: 'за пределами репозитория' })
        continue
      }
      if (!existsSync(destination)) {
        if (unavailableDirs.some((dir) => !isOutside(dir, destination))) unavailable.push(item)
        else broken.push({ ...item, reason: 'путь не найден' })
        continue
      }
      if (fragment && extname(destination).toLowerCase() === '.md' && statSync(destination).isFile()) {
        if (!load(destination).anchors.has(fragment)) broken.push({ ...item, reason: 'якорь не найден' })
      }
    }
  }
  return { broken, unavailable }
}

function listMarkdown(root, dir) {
  return readdirSync(join(root, dir), { withFileTypes: true }).flatMap((entry) => {
    const path = dir + '/' + entry.name
    if (entry.isDirectory()) return listMarkdown(root, path)
    return entry.isFile() && extname(path) === '.md' ? [path] : []
  })
}

if (import.meta.main) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const sources = [
    ...['README.md', 'AGENTS.md', 'CLAUDE.md'].filter((file) => existsSync(join(root, file))),
    ...listMarkdown(root, '.claude/docs'),
    ...listMarkdown(root, '.claude/rules'),
  ].sort()
  const { broken, unavailable } = auditDocLinks(root, sources)
  for (const { source, target, reason } of broken) console.error('❌ ' + source + ' — ' + target + ' — ' + reason)
  for (const { source, target } of unavailable) console.log('⚠ ' + source + ' — ' + target + ' — подмодуль недоступен')
  console.log('Файлов: ' + sources.length + ', битых ссылок: ' + broken.length + ', недоступных: ' + unavailable.length)
  if (broken.length > 0) process.exitCode = 1
}
