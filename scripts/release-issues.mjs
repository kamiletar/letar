#!/usr/bin/env bun
// Сравнение локальных снимков GlitchTip с независимыми окнами наблюдения.

import { readFileSync } from 'node:fs'

function utcTime(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(value)) { return NaN }
  return Date.parse(value)
}

function known(value) {
  return typeof value === 'string' && !/^(?:unknown|undefined|null)?$/i.test(value.trim())
}

function readIssues(snapshot, name, reasons) {
  const issues = new Map()
  const ambiguous = new Set()
  if (snapshot.complete !== true || !Array.isArray(snapshot.issues)) { reasons.push('снимок ' + name + ' неполон') }
  for (const entry of Array.isArray(snapshot.issues) ? snapshot.issues : []) {
    const id = entry?.id
    const validId = known(id) || (Number.isSafeInteger(id) && id > 0)
    const firstSeen = utcTime(entry?.firstSeen)
    const status = entry?.status
    if (!validId || !Number.isFinite(firstSeen) || !['unresolved', 'resolved', 'ignored'].includes(status)) {
      reasons.push('в снимке ' + name + ' есть неполная группа')
      if (validId) { ambiguous.add(String(id)) }
      continue
    }

    const key = String(id)
    const previous = issues.get(key)
    if (previous && (previous.firstSeen !== firstSeen || previous.status !== status)) {
      reasons.push('в снимке ' + name + ' есть противоречивые дубли')
      ambiguous.add(key)
    } else {
      issues.set(key, { firstSeen, status })
    }
  }

  for (const id of ambiguous) { issues.delete(id) }
  return issues
}

export function compareReleaseIssues(input) {
  const before = input?.before ?? {}
  const after = input?.after ?? {}
  const reasons = []
  const created = []
  const returned = []
  if (!known(before.project) || before.project !== after.project) {
    reasons.push(
      'проекты не совпадают или неизвестны',
    )
  }
  if (!known(before.environment) || before.environment !== after.environment) { reasons.push('окружения не совпадают') }
  if (!known(before.release) || !known(after.release)) { reasons.push('версия релиза неизвестна') }
  else if (before.release === after.release) { reasons.push('для сравнения нужны разные релизы') }

  const startBefore = utcTime(before.start)
  const endBefore = utcTime(before.end)
  const startAfter = utcTime(after.start)
  const endAfter = utcTime(after.end)
  const duration = endBefore - startBefore
  if (!(duration > 0 && endAfter - startAfter === duration && endBefore <= startAfter)) {
    reasons.push('окна наблюдения несопоставимы')
  }

  if (!reasons.length) {
    const previous = readIssues(before, 'before', reasons)
    const hasBaseline = reasons.length === 0
    const current = readIssues(after, 'after', reasons)
    if (hasBaseline) {
      for (const id of [...current.keys()].sort()) {
        const item = current.get(id)
        const historical = previous.get(id)
        if (item.firstSeen >= endAfter) { continue }
        if (!historical && item.firstSeen >= startAfter) {
          created.push(id)
        } else if (
          item.firstSeen < startAfter && item.status === 'unresolved'
          && (!historical || historical.status === 'resolved')
        ) {
          returned.push(id)
        }
      }
    }
  }

  return {
    status: reasons.length ? 'incomplete' : 'complete',
    reasons: [...new Set(reasons)],
    new: created,
    returned,
    counts: { new: created.length, returned: returned.length },
  }
}

if (import.meta.main) {
  const [path] = process.argv.slice(2)
  try {
    if (!path || process.argv.length !== 3) { throw Error('Укажи один JSON-файл') }
    const report = compareReleaseIssues(JSON.parse(readFileSync(path, 'utf8')))
    console.log(JSON.stringify(report, null, 2))
    if (report.status === 'incomplete') { process.exitCode = 2 }
  } catch {
    console.error('Не удалось прочитать локальный JSON. Использование: bun scripts/release-issues.mjs <файл.json>')
    process.exitCode = 1
  }
}
