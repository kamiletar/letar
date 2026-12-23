import { expect, test } from 'bun:test'
import { checkGraphConnections, type VerifiedGraphAnswer } from './graph-verify.ts'

const expected = [{
  kind: 'call',
  from: ['libs/scout/src/lib/scout.spec.ts', 134],
  to: ['libs/scout/src/lib/search.ts', 134],
}] as const
const data: VerifiedGraphAnswer = {
  snapshot: 'shared',
  links: [{ kind: 'call', from: 'left', to: 'right' }],
  sources: [{ id: 'left', path: expected[0].from[0], from: 134 }, { id: 'right', path: expected[0].to[0], from: 134 }],
}

test('разрыв обязательного вызова и несовпадение снимков обнаруживаются', () => {
  expect(checkGraphConnections([[data], [data]], expected)).toMatchObject({ matches: [1, 1], sameSnapshot: true })
  expect(checkGraphConnections([[{ ...data, links: [] }], [data]], expected)).toMatchObject({ matches: [0, 1] })
  expect(checkGraphConnections([[data], [{ ...data, snapshot: 'different' }]], expected)).toMatchObject({
    sameSnapshot: false,
  })
})
