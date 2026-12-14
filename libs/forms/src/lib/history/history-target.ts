import type { FormHistoryTarget } from './types'

const forbiddenSegments = new Set(['__proto__', 'constructor', 'prototype'])

function splitFieldPath(path: string): string[] | undefined {
  const segments = path.split('.')
  return segments.every((segment) =>
      segment && segment === segment.trim() && !forbiddenSegments.has(segment) && !segment.includes('[')
      && !segment.includes(']') && !/^\d+$/.test(segment)
    )
    ? segments
    : undefined
}

function readField(values: unknown, segments: readonly string[]): { value: unknown } | undefined {
  let current = values
  for (const segment of segments) {
    if (current === null || typeof current !== 'object' || Array.isArray(current) || !Object.hasOwn(current, segment)) {
      return undefined
    }
    current = (current as Record<string, unknown>)[segment]
  }
  return { value: current }
}

function containsFile(value: unknown, seen = new WeakSet<object>()): boolean {
  if (value === null || typeof value !== 'object' || seen.has(value)) { return false }
  if (typeof Blob !== 'undefined' && value instanceof Blob) { return true }
  seen.add(value)
  if (value instanceof Map) {
    return [...value].some(([key, item]) => containsFile(key, seen) || containsFile(item, seen))
  }
  if (value instanceof Set) { return [...value].some((item) => containsFile(item, seen)) }
  return Object.values(value).some((item) => containsFile(item, seen))
}

export function getFileHistoryRoots(values: unknown): string[] {
  if (values === null || typeof values !== 'object') { return [] }
  return Object.entries(values).filter(([, value]) => containsFile(value)).map(([key]) => key)
}

function findRow(rows: unknown[], keyField: string, key: string | number): number | undefined {
  let found: number | undefined
  for (const [index, row] of rows.entries()) {
    if (readField(row, [keyField])?.value === key) {
      if (found !== undefined) { return undefined }
      found = index
    }
  }
  return found
}

export function resolveHistoryTarget(
  values: unknown,
  target: FormHistoryTarget,
  excluded: ReadonlySet<string>,
): { path: string; value: unknown } | undefined {
  const fieldPath = typeof target === 'string' ? target : target.arrayPath
  const segments = splitFieldPath(fieldPath)
  if (!segments || excluded.has(segments[0]) || containsFile(readField(values, segments.slice(0, 1))?.value)) {
    return undefined
  }
  const field = readField(values, segments)
  if (!field) { return undefined }
  if (typeof target === 'string') { return { path: fieldPath, value: field.value } }

  const keyField = splitFieldPath(target.keyField)
  const validKey = typeof target.key === 'string' ? target.key.trim() !== '' : Number.isFinite(target.key)
  if (!validKey || keyField?.length !== 1 || !Array.isArray(field.value)) { return undefined }
  const rowIndex = findRow(field.value, keyField[0], target.key)
  if (rowIndex === undefined) { return undefined }
  const rowPath = `${fieldPath}[${rowIndex}]`
  if (target.path === undefined) { return { path: rowPath, value: field.value[rowIndex] } }

  const childPath = splitFieldPath(target.path)
  const child = childPath && readField(field.value[rowIndex], childPath)
  return child && { path: `${rowPath}.${target.path}`, value: child.value }
}
