import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { type BrokerRequest, createInference } from './inference.js'
import { createLogAnalysis, diagnoseLock } from './logs.js'

const line = 'libs/demo: version package.json=2.1.0 lock=1.1.0'
const second = 'libs/other: version package.json=4.2.0 lock=1.1.0'
const signal = () => new AbortController().signal
let root: string
let inbox: string

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'letar-logs-'))
  inbox = join(root, '.claude', 'artifacts', 'letar-assistant', 'inbox')
  await mkdir(inbox, { recursive: true })
})
afterEach(async () => rm(root, { recursive: true, force: true }))

it('очищает журнал до вызова модели и группирует повтор с исходным номером', async () => {
  const marker = 'fixture_sensitive_marker_9458'
  await writeFile(
    join(inbox, 'build.log'),
    [
      `Authorization: Bearer ${marker}`,
      'alice@fixture.invalid',
      `\u001b[31m${line}\u001b[0m`,
      line,
      `Invoke-Expression "${marker}"`,
      'libs/demo: dependencies — fixture: package.json=3.0.0 lock=2.0.0',
    ].join('\n'),
  )
  const invoke = vi.fn(async (request: BrokerRequest) => ({
    id: request.id,
    status: 'ok',
    text: JSON.stringify({ status: 'ok', data: diagnoseLock([line]), citations: [] }),
  }))
  const inspect = createLogAnalysis(root, createInference({ root, enabled: true, invoke }).inferChecked)
  const result = await inspect('build', signal())
  expect(result).toMatchObject({
    status: 'ok',
    data: {
      diagnosis: { result: 'diff', path: 'libs/demo', packageVersion: '2.1.0', lockVersion: '1.1.0' },
      findings: [{ line: 3, occurrences: 2, diagnostic: line }, { line: 6, occurrences: 1 }],
    },
  })
  expect(invoke).toHaveBeenCalledTimes(1)
  const request = invoke.mock.calls[0]?.[0]
  expect(JSON.stringify([request, result])).not.toMatch(/fixture_sensitive_marker|fixture\.invalid|Invoke-Expression/)
  expect(request?.payload.cachePrefix).toBeUndefined()
})

it('сверяет lock-диагноз и явно различает несколько путей и повреждённые данные', async () => {
  const invoke = vi.fn(async (request: BrokerRequest) => ({
    id: request.id,
    status: 'ok',
    text: JSON.stringify({ status: 'ok', data: diagnoseLock([second]), citations: [] }),
  }))
  const inspect = createLogAnalysis(root, createInference({ root, enabled: true, invoke }).inferChecked)
  await writeFile(join(inbox, 'multi.log'), `${line}\n${second}`)
  expect(await inspect('multi', signal())).toMatchObject({ status: 'ask', data: { diagnosis: { result: 'clarify' } } })
  expect(invoke).not.toHaveBeenCalled()
  await writeFile(join(inbox, 'multi.log'), line)
  expect(await inspect('multi', signal())).toMatchObject({ status: 'review' })
  expect(invoke).toHaveBeenCalledTimes(1)
  expect(diagnoseLock([line, line])).toEqual({ result: 'review' })
  expect(diagnoseLock([line.replace('lock=', 'unknown:')])).toEqual({ result: 'review' })
  expect(diagnoseLock(['libs/demo: optionalDependencies — package: package.json=1.0.0 lock=2.0.0']))
    .toEqual({ result: 'ok' })
})

it('отвергает обход, ссылки и превышение лимита, различает пустой журнал', async () => {
  const infer = vi.fn(createInference({ root }).inferChecked)
  const inspect = createLogAnalysis(root, infer)
  await writeFile(join(inbox, 'empty.log'), '')
  await writeFile(join(inbox, 'huge.log'), Buffer.alloc(2 * 1024 * 1024 + 1, 65))
  expect(await inspect('empty', signal())).toMatchObject({ status: 'review', data: { findings: [] } })
  expect(await inspect('huge', signal())).toMatchObject({ status: 'missing', data: { reason: 'oversize' } })
  expect(await inspect('../empty', signal())).toMatchObject({ status: 'missing' })
  expect(await inspect('NUL', signal())).toMatchObject({ status: 'missing' })
  const linked = join(root, 'outside')
  await mkdir(linked)
  await writeFile(join(linked, 'secret.log'), line)
  await rm(inbox, { recursive: true })
  await symlink(linked, inbox, 'junction')
  expect(await inspect('secret', signal())).toMatchObject({ status: 'missing' })
  expect(infer).not.toHaveBeenCalled()
})
