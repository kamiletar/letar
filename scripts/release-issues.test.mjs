import { expect, test } from 'bun:test'
import { compareReleaseIssues } from './release-issues.mjs'

function data(beforeIssues = [], afterIssues = []) {
  return {
    before: {
      project: 'demo',
      environment: 'staging',
      release: 'v1',
      complete: true,
      start: '2026-12-01T00:00:00Z',
      end: '2026-12-02T00:00:00Z',
      issues: beforeIssues,
    },
    after: {
      project: 'demo',
      environment: 'staging',
      release: 'v2',
      complete: true,
      start: '2026-12-02T00:00:00Z',
      end: '2026-12-03T00:00:00Z',
      issues: afterIssues,
    },
  }
}

const current = '2026-12-02T12:00:00Z'
const history = '2026-12-01T12:00:00Z'
const issue = (id, firstSeen = current, status = 'unresolved') => ({ id, firstSeen, status })

test('сводит дубли, отдельно выводит повторно открытые и учитывает границы окна', () => {
  const before = [issue('closed', history, 'resolved'), issue('already', history)]
  const after = [
    issue('new', current),
    issue('new', current),
    issue('closed', history),
    issue('already', history),
    issue('old', history),
    issue('boundary', '2026-12-03T00:00:00Z'),
    issue('first', '2026-12-02T00:00:00Z'),
  ]
  const report = compareReleaseIssues(data(before, after))
  expect(report).toEqual({
    status: 'complete',
    reasons: [],
    new: ['first', 'new'],
    returned: ['closed', 'old'],
    counts: { new: 2, returned: 2 },
  })
  expect(JSON.stringify(compareReleaseIssues(data(before, [...after].reverse())))).toBe(JSON.stringify(report))
})

test('снимки разных окружений не считаются регрессией', () => {
  const input = data([], [issue('another-env')])
  input.before.environment = 'production'
  const report = compareReleaseIssues(input)
  expect(report.status).toBe('incomplete')
  expect(report.reasons).toContain('окружения не совпадают')
  expect(report.counts).toEqual({ new: 0, returned: 0 })
})

test('неизвестный релиз и несопоставимые окна явно отмечены', () => {
  const input = data([], [issue('unconfirmed')])
  input.after.release = 'unknown'
  input.after.end = '2026-12-04T00:00:00Z'
  const report = compareReleaseIssues(input)
  expect(report.status).toBe('incomplete')
  expect(report.reasons).toEqual(['версия релиза неизвестна', 'окна наблюдения несопоставимы'])
  expect(report.new).toEqual([])
})

test('пустые полные снимки отличаются от неполного ответа или пропуска времени', () => {
  expect(compareReleaseIssues(data()).status).toBe('complete')
  const input = data([], [issue('missing-time', null), issue('observed')])
  input.after.complete = false
  const report = compareReleaseIssues(input)
  expect(report.status).toBe('incomplete')
  expect(report.reasons).toEqual(['снимок after неполон', 'в снимке after есть неполная группа'])
  expect(report.new).toEqual(['observed'])
  input.before.complete = false
  expect(compareReleaseIssues(input).new).toEqual([])
})
