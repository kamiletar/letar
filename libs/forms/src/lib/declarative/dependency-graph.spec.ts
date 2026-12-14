import { describe, expect, it, vi } from 'vitest'
import { analyzeDependencyGraph, type DependencyFieldDescription } from './dependency-graph'

describe('analyzeDependencyGraph', () => {
  it('возвращает два направления цикла и замыкает самоссылку', () => {
    const result = analyzeDependencyGraph([
      { path: 'B', dependencies: [{ kind: 'calculated', path: 'A' }] },
      { path: 'C', dependencies: [{ kind: 'when', path: 'C' }] },
      { path: 'A', dependencies: [{ kind: 'dependsOn', path: 'B' }] },
    ])

    expect(result).toEqual({
      fields: ['A', 'B', 'C'],
      edges: [
        { source: 'A', target: 'B', kind: 'calculated' },
        { source: 'B', target: 'A', kind: 'dependsOn' },
        { source: 'C', target: 'C', kind: 'when' },
      ],
      cycles: [['A', 'B', 'A'], ['C', 'C']],
      unknownDependencies: [],
    })
  })

  it('отличает разветвление с общим получателем от цикла', () => {
    const result = analyzeDependencyGraph([
      { path: 'source' },
      { path: 'B', dependencies: [{ kind: 'when', path: 'source' }] },
      { path: 'C', dependencies: [{ kind: 'dependsOn', path: 'source' }] },
      { path: 'end', dependencies: [{ kind: 'calculated', path: 'B' }, { kind: 'calculated', path: 'C' }] },
    ])

    expect(result.edges).toHaveLength(4)
    expect(result.cycles).toEqual([])
    expect(result.unknownDependencies).toEqual([])
  })

  it('нормализует индексы и разрешает относительные пути в объявленной группе', () => {
    const result = analyzeDependencyGraph([
      {
        path: 'order.lines[0].price',
        dependencies: [{ kind: 'when', path: 'totals.value', relativeTo: 'order.lines[0]' }],
      },
      { path: 'order.lines.0.totals.value', dependencies: [{ kind: 'calculated', path: 'order.lines[0].price' }] },
      { path: 'order.lines[1].price' },
      {
        path: 'order.lines[1].totals.value',
        dependencies: [{ kind: 'when', path: 'price', relativeTo: 'order.lines.1' }],
      },
      { path: 'order.discount' },
      {
        path: 'order.lines[0][2].discount',
        dependencies: [{ kind: 'calculated', path: 'order.discount' }],
      },
    ])

    expect(result.edges).toEqual([
      { source: 'order.discount', target: 'order.lines.0.2.discount', kind: 'calculated' },
      { source: 'order.lines.0.price', target: 'order.lines.0.totals.value', kind: 'calculated' },
      { source: 'order.lines.0.totals.value', target: 'order.lines.0.price', kind: 'when' },
      { source: 'order.lines.1.price', target: 'order.lines.1.totals.value', kind: 'when' },
    ])
    expect(result.cycles).toEqual([['order.lines.0.price', 'order.lines.0.totals.value', 'order.lines.0.price']])
    expect(result.unknownDependencies).toEqual([])
  })

  it('различает динамику, отсутствующее поле и неверный путь без чтения данных формы', () => {
    const evaluate = vi.fn(() => {
      throw new Error('Не выполнять функцию формы')
    })
    const dynamicDescription = { kind: 'calculated', evaluate } as const
    const describeField = {
      path: 'group.result',
      initialValue: 'синтетический маркер',
      dependencies: [
        dynamicDescription,
        { kind: 'dependsOn', path: 'rows[12].missing', relativeTo: 'group' },
        { kind: 'when', path: 'field', relativeTo: 'group..broken' },
        { kind: 'when', path: 'rows[?]' },
      ],
    } as const satisfies DependencyFieldDescription & { initialValue: string }
    const result = analyzeDependencyGraph([describeField, { path: 'group.rows[?]' }])

    expect(result).toEqual({
      fields: ['group.result'],
      edges: [],
      cycles: [],
      unknownDependencies: [
        { target: 'group.result', kind: 'calculated', reason: 'dynamic' },
        { source: 'group.rows.12.missing', target: 'group.result', kind: 'dependsOn', reason: 'missing-field' },
        { target: 'group.result', kind: 'when', reason: 'invalid-path' },
      ],
    })
    expect(evaluate).not.toHaveBeenCalled()
    expect(JSON.stringify(result)).not.toContain('синтетический маркер')
  })

  it('объединяет одинаковые рёбра и сохраняет типы связей независимо от порядка входа', () => {
    const fields: readonly DependencyFieldDescription[] = [
      { path: 'rows[0].name' },
      {
        path: 'out',
        dependencies: [
          { kind: 'when', path: 'rows.0.name' },
          { kind: 'calculated', path: 'rows[0].name' },
          { kind: 'when', path: 'name', relativeTo: 'rows[0]' },
        ],
      },
      { path: 'rows.0.name', dependencies: [{ kind: 'calculated', path: 'out' }] },
    ]

    const result = analyzeDependencyGraph(fields)
    const reordered = fields.toReversed().map((field) => ({ ...field, dependencies: field.dependencies?.toReversed() }))
    expect(analyzeDependencyGraph(reordered)).toEqual(result)
    expect(result.edges).toEqual([
      { source: 'out', target: 'rows.0.name', kind: 'calculated' },
      { source: 'rows.0.name', target: 'out', kind: 'calculated' },
      { source: 'rows.0.name', target: 'out', kind: 'when' },
    ])
    expect(result.cycles).toEqual([['out', 'rows.0.name', 'out']])
  })

  it('отклоняет пути с завершающим переносом строки', () => {
    const result = analyzeDependencyGraph([
      { path: 'ignored\n' },
      { path: 'target', dependencies: [{ kind: 'when', path: 'missing\n' }] },
    ])

    expect(result.fields).toEqual(['target'])
    expect(result.unknownDependencies).toEqual([{ target: 'target', kind: 'when', reason: 'invalid-path' }])
  })

  it('возвращает пустой отчёт для формы без описаний', () => {
    expect(analyzeDependencyGraph([])).toEqual({ fields: [], edges: [], cycles: [], unknownDependencies: [] })
  })

  it.each([100, 12_000])('обходит цепочку из %i полей без рекурсии', (size) => {
    const paths = Array.from({ length: size }, (_, index) => 'field' + String(index).padStart(5, '0'))
    const fields: DependencyFieldDescription[] = paths.map((path, index) => ({
      path,
      dependencies: [{ kind: 'calculated', path: paths[(index + size - 1) % size] }],
    }))

    const result = analyzeDependencyGraph(fields)

    expect(result.fields).toEqual(paths)
    expect(result.edges).toHaveLength(size)
    expect(result.cycles).toEqual([[...paths, paths[0]]])
    expect(result.unknownDependencies).toEqual([])
  })
})
