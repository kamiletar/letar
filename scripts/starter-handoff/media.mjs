import { constants, createWriteStream } from 'node:fs'
import { lstat, mkdir, mkdtemp, open, readdir, readFile, realpath, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { isDeepStrictEqual } from 'node:util'
import { privatePath, requireNewPath, sha256 } from './private-artifacts.mjs'

const digest = /^[0-9a-f]{64}$/
const reserved = /^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i

function portableSegment(value) {
  return value !== '.' && value !== '..' && !/[<>:"/\\|?*\x00-\x1f]|[ .]$/.test(value) && !reserved.test(value)
}

function identity(stat) {
  return { ino: stat.ino, dev: stat.dev, size: stat.size, mtimeMs: stat.mtimeMs, ctimeMs: stat.ctimeMs }
}

async function mediaRoot(path) {
  const absolute = resolve(path)
  if (!(await lstat(absolute)).isDirectory()) {
    throw new Error('В источнике нужен обычный каталог без символической ссылки.')
  }
  return realpath(absolute)
}

function outside(source, output) {
  const relation = relative(source, output).replaceAll('\\', '/')
  if (!isAbsolute(relation) && relation !== '..' && !relation.startsWith('../')) {
    throw new Error('Каталог назначения должен находиться вне источника.')
  }
}

async function inventory(root) {
  const entries = []
  async function scan(path, prefix) {
    const names = await readdir(path)
    const canonicalNames = new Set()
    for (const segment of names.sort()) {
      const key = segment.normalize('NFC').toLowerCase()
      if (!portableSegment(segment) || canonicalNames.has(key)) {
        throw new Error('В дереве медиа встретилось имя, которое нельзя безопасно перенести на другую платформу.')
      }
      canonicalNames.add(key)
      const absolute = join(path, segment)
      const info = await lstat(absolute)
      const relativePath = prefix + segment
      if (info.isDirectory()) {
        entries.push({ path: relativePath, kind: 'directory', identity: identity(info) })
        await scan(absolute, relativePath + '/')
      } else if (info.isFile()) {
        entries.push({ path: relativePath, kind: 'file', identity: identity(info) })
      } else {
        throw new Error('Каталог медиа содержит символическую ссылку или специальный файл.')
      }
    }
  }
  await scan(root, '')
  return entries
}

async function copyStableFile(source, target, expected) {
  const opened = await open(source, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0))
  try {
    const before = await opened.stat()
    if (!before.isFile() || !isDeepStrictEqual(identity(before), expected)) {
      throw new Error('Источник изменился после инвентаризации. Приостанови запись и повтори копирование.')
    }
    await pipeline(
      opened.createReadStream({ autoClose: false }),
      createWriteStream(target, { flags: 'wx', mode: 0o600 }),
    )
    const after = await opened.stat()
    if (!isDeepStrictEqual(identity(after), expected)) {
      throw new Error('Файл изменился во время копирования. Приостанови запись и повтори копирование.')
    }
  } finally {
    await opened.close()
  }
}

async function copyTree(source, payload) {
  const scanned = await inventory(source)
  const entries = []
  let bytes = 0
  let files = 0
  for (const entry of scanned) {
    const target = join(payload, ...entry.path.split('/'))
    if (entry.kind === 'directory') {
      await mkdir(target, { mode: 0o700 })
      entries.push({ path: entry.path, kind: 'directory' })
    } else {
      await copyStableFile(join(source, ...entry.path.split('/')), target, entry.identity)
      entries.push({ path: entry.path, kind: 'file', size: entry.identity.size, sha256: await sha256(target) })
      bytes += entry.identity.size
      files += 1
    }
  }
  if (!isDeepStrictEqual(await inventory(source), scanned)) {
    throw new Error('Дерево изменилось во время копирования. Приостанови запись и повтори копирование.')
  }
  return { schemaVersion: 1, files, bytes, entries }
}

async function withStaging(source, output, build) {
  const target = await privatePath(output)
  outside(source, target)
  await requireNewPath(target)
  const parent = dirname(target)
  const staging = await realpath(await mkdtemp(join(parent, '.letar-media-')))
  if (dirname(staging) !== parent || !relative(parent, staging).startsWith('.letar-media-')) {
    throw new Error('Рабочий каталог для копирования находится за пределами назначения.')
  }
  let published = false
  try {
    const result = await build(staging)
    await requireNewPath(target)
    await rename(staging, target)
    published = true
    return result
  } finally {
    if (!published) { await rm(staging, { recursive: true, force: true }) }
  }
}

export async function makeMediaBundle({ source, output }) {
  const root = await mediaRoot(source)
  return withStaging(root, output, async (staging) => {
    const payload = join(staging, 'files')
    const manifest = join(staging, 'files.json')
    await mkdir(payload, { mode: 0o700 })
    const report = await copyTree(root, payload)
    await writeFile(manifest, JSON.stringify(report, null, 2) + '\n', { mode: 0o600, flag: 'wx' })
    return {
      status: 'snapshot-ready',
      files: report.files,
      bytes: report.bytes,
      manifestSha256: await sha256(manifest),
    }
  })
}

export async function restoreMedia({ bundle, output, expectedSha256 }) {
  if (!digest.test(expectedSha256 ?? '')) { throw new Error('Укажи доверенный SHA-256 манифеста files.json.') }
  const directory = await mediaRoot(bundle)
  const manifest = join(directory, 'files.json')
  const info = await lstat(manifest)
  if (!info.isFile() || info.size > 64 * 1024 * 1024 || await sha256(manifest) !== expectedSha256) {
    throw new Error('Манифест медиа не соответствует согласованному SHA-256.')
  }
  const expected = JSON.parse(await readFile(manifest, 'utf8'))
  if (expected.schemaVersion !== 1) { throw new Error('Версия манифеста медиа не поддерживается.') }
  const source = await mediaRoot(join(directory, 'files'))
  return withStaging(directory, output, async (staging) => {
    const report = await copyTree(source, staging)
    if (!isDeepStrictEqual(report, expected)) {
      throw new Error('Состав, размер или контрольные суммы файлов отличаются от согласованного манифеста.')
    }
    return { status: 'restored', files: report.files, bytes: report.bytes }
  })
}
