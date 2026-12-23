import { describe, expect, it } from 'vitest'
import { linkGraph } from './edges.js'
import fixture from './fixture.test-data.json'
import { impact } from './impact.js'
import { extractFacts } from './symbols.js'

const facts = Object.entries(fixture.files).filter(([path]) => !path.endsWith('.json')).map(([path, body]) =>
  extractFacts({ path, body })
)
const manifest = {
  files: facts.map(({ path }) => ({ path, sha256: 'fixture' })),
  packages: [{ name: '@letar/demo', root: 'libs/demo', entries: { '.': 'libs/demo/src/index.ts' } }],
}

describe('анализ связей по символу', () => {
  it('показывает цепочку косвенного теста и координаты реэкспорта', () => {
    const graph = linkGraph(manifest, facts)
    const answer = impact(graph, { symbol: 'Widget', path: 'libs\\demo\\src\\widget.ts', line: 2 })
    expect(answer.status).toBe('ok')
    if (answer.status !== 'ok') { throw new Error('Не найдено определение.') }
    expect(answer.tests.map(({ vertex, steps }) => [vertex.name, steps.map(({ kind }) => kind)])).toContainEqual([
      'checkPanel',
      ['call', 'jsx'],
    ])
    expect(answer.consumers.map(({ vertex }) => vertex.name)).toContain('Panel')
    expect(answer.projects).toContain('apps/panel')
    expect(answer.tests.flatMap(({ steps }) => steps.flatMap(({ via }) => via))).toContainEqual(
      expect.objectContaining({ name: 'DemoWidget', line: 1 }),
    )
    const caller = impact(graph, { symbol: 'Panel' })
    expect(caller).toMatchObject({ status: 'ok', directCalls: [{ to: { name: 'Widget' } }] })
    expect(impact(graph, { symbol: 'DemoWidget' })).toMatchObject({ status: 'ok', definition: { name: 'Widget' } })
    expect(
      impact(linkGraph(manifest, facts.toReversed()), { symbol: 'Widget', path: 'libs/demo/src/widget.ts', line: 2 }),
    ).toEqual(answer)
  })

  it('различает одинаковые имена, отсутствующую цель и типовые связи', () => {
    const graph = linkGraph(manifest, facts)
    expect(impact(graph, { symbol: 'Widget' })).toMatchObject({
      status: 'ask',
      candidates: [{ path: 'libs/demo/src/widget.ts' }, { path: 'libs/other/src/widget.ts' }],
    })
    expect(impact(graph, { symbol: 'missing' })).toMatchObject({ status: 'missing', incomplete: true })
    const type = impact(graph, { symbol: 'WidgetProps' })
    expect(type).toMatchObject({
      status: 'ok',
      directCalls: [],
      consumers: [],
      tests: [],
      references: expect.arrayContaining([expect.objectContaining({ kind: 'type' })]),
      incomplete: true,
    })
  })

  it('обходит цикл и обрезает глубину и длинный список потребителей', () => {
    const path = 'libs/demo/src/example.ts'
    const body = [
      'function target() { return loop() }',
      'function loop() { return target() }',
      'function one() { target() }',
      'function two() { one() }',
      'function three() { two() }',
      'function four() { three() }',
      ...Array.from({ length: 205 }, (_, i) => `function call${i}() { target() }`),
      'unknown()',
    ].join('\n')
    const graph = linkGraph({ files: [{ path, sha256: 'example' }], packages: [] }, [extractFacts({ path, body })])
    const answer = impact(graph, { symbol: 'target' })
    expect(answer).toMatchObject({ status: 'ok', truncated: true, incomplete: true, unknown: expect.any(Number) })
    if (answer.status !== 'ok') { throw new Error('Нет результата.') }
    expect(answer.consumers.length).toBeLessThanOrEqual(8)
    expect(answer.visited).toBeLessThanOrEqual(200)
    expect(answer.consumers.some(({ vertex }) => vertex.name === 'target' || vertex.name === 'four')).toBe(false)
  })
})
