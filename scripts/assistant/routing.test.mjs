import { expect, test } from 'bun:test'
import { readFile } from 'node:fs/promises'
import { assistantRoute, resolveAssistantRouting } from '../../libs/assistant-mcp/src/routing.ts'
import { createPilotSuite } from './pilot-cases.mjs'

const root = new URL('../../', import.meta.url)
const read = (path) => readFile(new URL(path, root), 'utf8')

test('Codex и Claude Code получают одинаковую инструкцию и таблицу восьми классов', async () => {
  const [codex, claude, guide] = await Promise.all([
    read('AGENTS.md'),
    read('CLAUDE.md'),
    read('.claude/docs/letar-assistant.md'),
  ])
  expect(claude.split(/\r?\n/)[0]).toBe('@AGENTS.md')
  expect(codex).toContain('[Маршрут локального помощника](/.claude/docs/letar-assistant.md)')
  for (const category of new Set(createPilotSuite().input.cases.map(({ group }) => group))) {
    expect(guide).toContain(`| \`${category}\` `)
  }
})

test('подходящий длинный лог, короткая работа, явный навык, повтор и недоступный граф', () => {
  const c = resolveAssistantRouting({ mode: 'pilot', client: 'codex', variant: 'C' })
  const b = resolveAssistantRouting({ mode: 'pilot', client: 'claude', variant: 'B' })
  const input = { substantial: true, publicSources: true, query: 'Разбери локальный лог сборки', category: 'diagnosis' }
  expect(assistantRoute(c, input)).toBe('analyze_logs')
  expect(assistantRoute(c, { ...input, substantial: false })).toBeNull()
  expect(assistantRoute(c, { ...input, explicitSkill: true })).toBeNull()
  expect(assistantRoute(c, { ...input, publicSources: false })).toBeNull()
  expect(assistantRoute(c, { ...input, attempted: true })).toBeNull()
  expect(assistantRoute(b, { ...input, category: 'code' })).toBe('find_context')
  expect(assistantRoute(b, { ...input, category: 'code', graphAvailable: false })).toBeNull()
  expect(assistantRoute(resolveAssistantRouting({}), input)).toBeNull()
})
