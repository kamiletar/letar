import { expect, test } from 'bun:test'
import { confirmedExamples } from '../src/lib/confirmed-examples'

test('Доказательством служит существующий пример конкретного адаптера', () => {
  const mdx =
    '<SkinCodeFile vue="libs/forms-vue-shadcn/demo/examples/number-demo.ts" angular="missing" unknown="other" />'
  expect(confirmedExamples(mdx, (path) => path.endsWith('number-demo.ts'))).toEqual(['vue-shadcn'])
  expect(confirmedExamples(mdx, () => false)).toEqual([])
  expect(confirmedExamples('', () => true)).toEqual([])
})
