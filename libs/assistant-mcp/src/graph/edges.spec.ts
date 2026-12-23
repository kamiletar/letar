import { describe, expect, it } from 'vitest'
import { linkGraph } from './edges.js'
import fixture from './fixture.test-data.json'
import { extractFacts } from './symbols.js'

const facts = Object.entries(fixture.files).filter(([path]) => !path.endsWith('.json')).map(([path, body]) =>
  extractFacts({ path, body })
)
const manifest = {
  files: facts.map(({ path }) => ({ path, sha256: 'fixture' })),
  packages: [
    { name: '@letar/demo', root: 'libs/demo', entries: { '.': 'libs/demo/src/index.ts' } },
    { name: '@letar/other', root: 'libs/other', entries: { '.': 'libs/other/src/widget.ts' } },
  ],
}

describe('связи графа', () => {
  it('разрешает все эталонные связи и отделяет одноимённые символы', () => {
    const graph = linkGraph(manifest, facts)
    const rows = graph.edges.map(({ kind, from, to }) => ({
      kind,
      from: { path: from.path, name: from.name, line: from.line },
      to: { path: to.path, name: to.name, line: to.line },
    }))
    for (const edge of fixture.required) { expect(rows).toContainEqual(edge) }
    for (const edge of fixture.forbidden) { expect(rows).not.toContainEqual(edge) }
    expect(linkGraph(manifest, facts.toReversed())).toEqual(graph)
    const jsx = graph.edges.find(({ kind }) => kind === 'jsx')!
    expect(jsx.via).toContainEqual(expect.objectContaining({ path: 'libs/demo/src/index.ts', name: 'DemoWidget' }))
    expect(graph.incoming[jsx.toId]).toContain(graph.edges.indexOf(jsx))
    expect(graph.outgoing[jsx.fromId]).toContain(graph.edges.indexOf(jsx))
    expect(graph.vertices.filter(({ test }) => test)).toHaveLength(4)
    expect(graph.unknown).toEqual(expect.arrayContaining([
      expect.objectContaining({ reason: 'dynamic', line: 11 }),
      expect.objectContaining({ reason: 'outside-manifest', line: 1 }),
    ]))
  })

  it('обходит цикл звёздочных реэкспортов и отказывает при неоднозначном экспорте', () => {
    const localFiles = {
      'libs/a.ts': "export * from './b'; export * from './c'",
      'libs/b.ts': "export * from './a'; export function run() {}; export function unique() {}",
      'libs/c.ts': 'export function run() {}',
      'apps/ui/a.ts':
        "import { run, unique } from '../../libs/a'; export const view = () => { run(); unique(); instance.render() }",
    }
    const localFacts = Object.entries(localFiles).map(([path, body]) => extractFacts({ path, body }))
    const graph = linkGraph(
      { files: localFacts.map(({ path }) => ({ path, sha256: 'fixture' })), packages: [] },
      localFacts,
    )
    expect(graph.edges.filter(({ kind }) => kind === 'call').map(({ to }) => to.name)).toEqual(['unique'])
    expect(graph.unknown).toEqual(expect.arrayContaining([
      expect.objectContaining({ reason: 'ambiguous' }),
      expect.objectContaining({ reason: 'member' }),
    ]))
  })
})
