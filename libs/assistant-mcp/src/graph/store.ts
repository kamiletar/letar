import { createHash, randomUUID } from 'node:crypto'
import { constants } from 'node:fs'
import { lstat, mkdir, open, realpath, rename, unlink } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'
import type { LinkedGraph } from './edges.js'
import type { GraphManifest } from './manifest.js'
import type { GraphFacts } from './symbols.js'

export const GRAPH_SNAPSHOT_VERSION = 1
const MAX_SNAPSHOT_BYTES = 192 * 1024 * 1024
const digest = /^[0-9a-f]{64}$/
const tokenPattern = /^[0-9a-f-]{36}$/

export interface SnapshotFact {
  path: string
  sha256: string
  facts: GraphFacts
}

export interface GraphSnapshot {
  version: number
  policyVersion: number
  analyzerVersion: number
  manifestHash: string
  facts: SnapshotFact[]
  graph: LinkedGraph
  coverage?: Pick<GraphManifest, 'skipped'> & { allowed: number; packages: number }
}

export interface GraphLease {
  token: string
  pid: number
}

export type GraphNamespace = 'worktree' | 'fixture'
export type GraphLeaseResult = { status: 'owned'; owner: GraphLease } | { status: 'busy' | 'unavailable' }
export type GraphReadResult =
  | { status: 'ready'; snapshot: GraphSnapshot }
  | { status: 'unavailable'; reason: 'missing' | 'corrupt' | 'version' | 'filesystem' }

function hash(text: string) {
  return createHash('sha256').update(text).digest('hex')
}

export function graphManifestHash(manifest: GraphManifest) {
  return hash(JSON.stringify(manifest))
}

function errorCode(error: unknown) {
  return typeof error === 'object' && error !== null && 'code' in error ? error.code : undefined
}

async function directoryAt(path: string, create: boolean) {
  if (create) {
    await mkdir(path, { mode: 0o700 }).catch((error) => {
      if (errorCode(error) !== 'EEXIST') { throw error }
    })
  }
  const info = await lstat(path)
  if (!info.isDirectory() || relative(path, await realpath(path)) !== '') {
    throw new Error('Перенаправленный каталог графа.')
  }
}

async function readOrdinary(path: string, limit: number) {
  const before = await lstat(path, { bigint: true })
  if (!before.isFile() || before.nlink !== 1n || before.size > limit || relative(path, await realpath(path)) !== '') {
    throw new Error('Недоступный файл графа.')
  }
  await using file = await open(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0))
  const opened = await file.stat({ bigint: true })
  if (
    !opened.isFile() || opened.nlink !== 1n || opened.size !== before.size || opened.ino !== before.ino
    || opened.dev !== before.dev
  ) {
    throw new Error('Подмена файла графа.')
  }
  const bytes = Buffer.alloc(Number(opened.size) + 1)
  let offset = 0
  while (offset < bytes.length) {
    const { bytesRead } = await file.read(bytes, offset, bytes.length - offset, offset)
    if (!bytesRead) { break }
    offset += bytesRead
  }
  const after = await file.stat({ bigint: true })
  if (offset !== Number(opened.size) || after.mtimeNs !== opened.mtimeNs || after.ctimeNs !== opened.ctimeNs) {
    throw new Error('Версия файла графа изменилась во время чтения.')
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, offset))
}

function ownsLock(lock: string, owner: GraphLease) {
  return readOrdinary(lock, 512).then((text) => text === JSON.stringify(owner), () => false)
}

export class GraphStore {
  private readonly root: string

  constructor(root: string, private readonly namespace: GraphNamespace = 'worktree') {
    this.root = resolve(root)
  }

  async paths(create = false) {
    if (!(await lstat(this.root)).isDirectory()) { throw new Error('Недоступная рабочая копия.') }
    let directory = await realpath(this.root)
    const key = hash(process.platform === 'win32' ? directory.toLowerCase() : directory)
    for (const segment of ['.claude', 'artifacts', 'letar-assistant', 'graph', this.namespace, key]) {
      directory = join(directory, segment)
      await directoryAt(directory, create)
    }
    return { lock: join(directory, 'writer.lock'), snapshotPath: join(directory, 'snapshot.json') }
  }

  async acquire(): Promise<GraphLeaseResult> {
    try {
      const { lock } = await this.paths(true)
      const owner = { token: randomUUID(), pid: process.pid }
      await using file = await open(lock, 'wx', 0o600)
      try {
        await file.writeFile(JSON.stringify(owner))
      } catch (error) {
        await file.close()
        await unlink(lock).catch(() => undefined)
        throw error
      }
      return { status: 'owned', owner }
    } catch (error) {
      return { status: errorCode(error) === 'EEXIST' ? 'busy' : 'unavailable' }
    }
  }

  async release(owner: GraphLease) {
    if (!tokenPattern.test(owner.token)) { return }
    const { lock, snapshotPath } = await this.paths()
    if (!await ownsLock(lock, owner)) { return }
    try {
      await unlink(`${snapshotPath}.${owner.token}.tmp`).catch((error) => {
        if (errorCode(error) !== 'ENOENT') { throw error }
      })
    } finally {
      await unlink(lock)
    }
  }

  async publish(owner: GraphLease, snapshot: GraphSnapshot, current: () => Promise<boolean>) {
    if (!tokenPattern.test(owner.token)) { return false }
    const { lock, snapshotPath } = await this.paths()
    if (!await ownsLock(lock, owner)) { return false }
    const payload = JSON.stringify(snapshot)
    const text = hash(payload) + '\n' + payload
    if (Buffer.byteLength(text) > MAX_SNAPSHOT_BYTES) { return false }
    const temporary = `${snapshotPath}.${owner.token}.tmp`
    {
      await using file = await open(temporary, 'wx', 0o600)
      await file.writeFile(text, 'utf8')
      await file.sync()
    }
    if (!await current() || !await ownsLock((await this.paths()).lock, owner)) { return false }
    await rename(temporary, snapshotPath)
    return true
  }

  async read(): Promise<GraphReadResult> {
    let text: string
    try {
      const { snapshotPath } = await this.paths()
      text = await readOrdinary(snapshotPath, MAX_SNAPSHOT_BYTES)
    } catch (error) {
      return { status: 'unavailable', reason: errorCode(error) === 'ENOENT' ? 'missing' : 'filesystem' }
    }
    try {
      const { checksum, payload } = text[64] === '\n'
        ? { checksum: text.slice(0, 64), payload: text.slice(65) }
        : JSON.parse(text) as { checksum?: string; payload?: string }
      if (
        typeof checksum !== 'string' || typeof payload !== 'string' || !digest.test(checksum)
        || hash(payload) !== checksum
      ) {
        return { status: 'unavailable', reason: 'corrupt' }
      }
      const snapshot = JSON.parse(payload) as GraphSnapshot
      if (snapshot.version !== GRAPH_SNAPSHOT_VERSION) { return { status: 'unavailable', reason: 'version' } }
      if (
        !digest.test(snapshot.manifestHash) || !Array.isArray(snapshot.facts)
        || !Array.isArray(snapshot.graph?.vertices)
        || !Array.isArray(snapshot.graph?.edges) || !Array.isArray(snapshot.graph?.unknown)
      ) {
        return { status: 'unavailable', reason: 'corrupt' }
      }
      return { status: 'ready', snapshot }
    } catch {
      return { status: 'unavailable', reason: 'corrupt' }
    }
  }
}
