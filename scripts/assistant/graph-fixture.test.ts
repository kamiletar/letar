import { describe, expect, it } from 'bun:test'
import committedFixture from '../../libs/assistant-mcp/src/graph/fixture.test-data.json'
import { checkGraphFixture, graphFixture } from './graph-fixture'

describe('эталон связей графа', () => {
  it('совпадает с автономными тестовыми данными пакета MCP', () => {
    expect(committedFixture).toEqual(graphFixture())
  })
  it('отклоняет ложный вызов одноимённой функции', () => {
    const { required, forbidden } = graphFixture()
    expect(checkGraphFixture([...required, forbidden[0]!])).toContain('forbidden')
  })

  it('выявляет отсутствие связи и неверную строку', () => {
    const { required } = graphFixture()
    expect(checkGraphFixture(required)).toEqual([])
    expect(checkGraphFixture(required.slice(1))).toContain('missing')
    const [first, ...rest] = required
    expect(checkGraphFixture([{ ...first!, from: { ...first!.from, line: first!.from.line + 1 } }, ...rest])).toContain(
      'missing',
    )
  })

  it('сравнивает те же связи с разделителями Windows и после перестановки', () => {
    const { required } = graphFixture()
    const windows = required.toReversed().map(({ from, to, kind }) => ({
      from: { ...from, path: from.path.replaceAll('/', '\\') },
      to: { ...to, path: to.path.replaceAll('/', '\\') },
      kind,
    }))
    expect(checkGraphFixture(windows)).toEqual([])
    expect(JSON.stringify(graphFixture())).toEqual(JSON.stringify(graphFixture()))
  })
})
