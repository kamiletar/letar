import { posix } from 'node:path'
import { type GraphSourceRejection, type GraphSourceText, readGraphSources } from '../sources.js'

export const GRAPH_POLICY_VERSION = 1

export interface GraphPackage {
  name: string
  root: string
  entries: Record<string, string>
}

export interface GraphManifest {
  policyVersion: number
  files: Array<{ path: string; sha256: string }>
  packages: GraphPackage[]
  skipped: Record<GraphSourceRejection, number>
  incomplete: boolean
}

const packageName = /^(?:@[a-z0-9_.-]+\/)?[a-z0-9_.-]+$/
const extensions = ['.ts', '.tsx', '.js', '.jsx', '.mts', '.cts', '.mjs', '.cjs']

export function graphModulePath(path: string, files: ReadonlySet<string>) {
  if (files.has(path)) { return path }
  const stem = path.replace(/\.[cm]?jsx?$/, '')
  for (const extension of extensions) {
    if (files.has(stem + extension)) { return stem + extension }
    if (files.has(`${path}/index${extension}`)) { return `${path}/index${extension}` }
  }
  return undefined
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function packageEntry(directory: string, target: unknown, files: ReadonlySet<string>, exportsOnly: boolean) {
  if (
    typeof target !== 'string' || !target || target.startsWith('/') || /[:\\*]/.test(target)
    || exportsOnly && !target.startsWith('./') || target.split('/').includes('..')
  ) { return undefined }
  return graphModulePath(posix.join(directory, target), files)
}

function selectEntry(directory: string, value: unknown, files: ReadonlySet<string>): string | undefined {
  if (!object(value)) { return packageEntry(directory, value, files, true) }
  for (const condition of ['@letar/source', 'types', 'import', 'default']) {
    if (Object.hasOwn(value, condition)) {
      const match = selectEntry(directory, value[condition], files)
      if (match) { return match }
    }
  }
  return undefined
}

function readPackage(source: GraphSourceText, files: ReadonlySet<string>): GraphPackage | undefined {
  const config: unknown = JSON.parse(source.body)
  if (!object(config) || typeof config.name !== 'string' || !packageName.test(config.name)) { return undefined }
  const root = posix.dirname(source.path)
  const entries: Record<string, string> = {}
  if (config.exports !== undefined) {
    const exports = object(config.exports) && Object.keys(config.exports).some((key) => key.startsWith('.'))
      ? config.exports
      : { '.': config.exports }
    for (const [key, value] of Object.entries(exports)) {
      if (key !== '.' && (!/^\.\/[a-z0-9_./-]+$/i.test(key) || key.split('/').includes('..'))) { continue }
      const target = selectEntry(root, value, files)
      if (target) { entries[key] = target }
    }
  } else {
    for (const value of [config.types, config.module, config.main, './index']) {
      const target = packageEntry(root, value, files, false)
      if (target) {
        entries['.'] = target
        break
      }
    }
  }
  return { name: config.name, root, entries }
}

export async function graphManifest(root: string) {
  const { sources: read, skipped } = await readGraphSources(root)
  const ordered = read.sort((a, b) => a.path < b.path ? -1 : Number(a.path > b.path))
  const sources = new Map<string, string>()
  const files: GraphManifest['files'] = []
  const packages: GraphPackage[] = []
  for (const { path, sha256, body } of ordered) {
    if (path.endsWith('/package.json')) { continue }
    sources.set(path, body)
    files.push({ path, sha256 })
  }
  const allowed = new Set(sources.keys())
  for (const source of ordered) {
    if (!source.path.endsWith('/package.json')) { continue }
    try {
      const binding = readPackage(source, allowed)
      if (binding) { packages.push(binding) }
    } catch {
      skipped.unreadable++
    }
  }
  const manifest: GraphManifest = {
    policyVersion: GRAPH_POLICY_VERSION,
    files,
    packages,
    skipped,
    incomplete: skipped.index > 0 || skipped.unsafe > 0 || skipped.oversize > 0 || skipped.unreadable > 0
      || skipped.changed > 0,
  }
  return { manifest, sources }
}
