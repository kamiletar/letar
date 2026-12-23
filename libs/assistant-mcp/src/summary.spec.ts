import { connectedClient, textOf } from '@letar/mcp-test-kit'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { type BrokerRequest, createInference } from './inference.js'
import { createAssistantMcpServer } from './server.js'
import { createDocumentSummary } from './summary.js'

const path = '.claude/docs/retention.md'
const note = '# Правила\n\n## Хранение\nХранение длится семь дней.\n\n## Прежнее хранение\nХранение длится три дня.\n'
const current = { sourceId: 'S1', from: 4, to: 4, quote: 'Хранение длится семь дней.' }
const previous = { sourceId: 'S2', from: 7, to: 7, quote: 'Хранение длится три дня.' }
let root: string

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'letar-summary-'))
  execFileSync('git', ['init', '-q', '--template='], { cwd: root })
  await mkdir(join(root, '.claude/docs'), { recursive: true })
  await writeFile(join(root, path), note)
  execFileSync('git', ['add', '--', path], { cwd: root })
})
afterEach(async () => rm(root, { recursive: true, force: true }))

function model(request: BrokerRequest, citations = [current], conflict = false, quote = current.quote) {
  return {
    id: request.id,
    status: 'ok',
    text: JSON.stringify({
      status: 'ok',
      citations,
      data: {
        conflict,
        claims: citations.map((citation) => ({
          kind: 'fact',
          quote: citations.length === 1 ? quote : citation.quote,
        })),
      },
    }),
  }
}

async function summarize(invoke?: (request: BrokerRequest) => Promise<unknown>, question = 'Хранение') {
  const { client, server } = await connectedClient(() =>
    createAssistantMcpServer({
      summarizeDoc: createDocumentSummary(root, createInference({ root, enabled: !!invoke, invoke }).inferChecked),
    })
  )
  try {
    return JSON.parse(textOf(await client.callTool({ name: 'summarize_doc', arguments: { path, question } })))
  } finally {
    await client.close()
    await server.close()
  }
}

it('отдаёт выдержку и проверяемую ссылку на раздел либо строки для самостоятельной сверки', async () => {
  const invoke = vi.fn(async (request: BrokerRequest) => model(request))
  expect(await summarize(invoke)).toMatchObject({
    status: 'ok',
    data: { claims: [{ text: current.quote, kind: 'fact' }] },
    sources: [{ path, from: 4, to: 4 }],
  })
  expect(invoke.mock.calls[0]?.[0].payload.cachePrefix).toMatch(/^[a-f0-9]{64}$/)
  expect(await summarize()).toMatchObject({ status: 'unavailable', sources: [{ path, from: 3 }, { path, from: 6 }] })
  expect(await summarize(invoke, 'фотосинтез')).toMatchObject({ status: 'ask', sources: [] })
}, 15_000)

it('отклоняет чужую строку и факт без дословного основания', async () => {
  expect(await summarize(async (request) => model(request, [{ ...current, from: 5, to: 5 }])))
    .toMatchObject({ status: 'review', sources: [] })
  expect(await summarize(async (request) => model(request, [current], false, 'Хранение длится год.')))
    .toMatchObject({ status: 'review', sources: [] })
}, 15_000)

it('показывает конфликт со ссылками и отбрасывает изменённый документ', async () => {
  expect(await summarize(async (request) => model(request, [current, previous], true))).toMatchObject({
    status: 'review',
    data: { conflict: true },
    sources: [{ path, from: 4 }, { path, from: 7 }],
  })
  expect(
    await summarize(async (request) => {
      await writeFile(join(root, path), note.replace('семь', 'пять'))
      return model(request)
    }),
  ).toMatchObject({ status: 'review', sources: [] })
}, 15_000)
