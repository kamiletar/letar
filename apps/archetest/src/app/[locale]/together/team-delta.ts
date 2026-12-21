import { contrast } from './interactions'
import type { Point } from './model'
import { axes } from './overlay'
import type { TeamMember } from './team-analysis'
import { type TeamPattern, teamPatterns } from './team-patterns'
import { maxContacts, minContacts } from './team-size'

type Evidence =
  & { measured: number; total: number; pattern?: TeamPattern }
  & (
    | { min: number; max: number }
    | { min: null; max: null }
  )

export type TeamDelta = {
  code: Point['code']
  before: Evidence
  after: Evidence
  kind: 'pattern' | 'range' | 'coverage' | 'same'
  explanation: string
}

const codes = [...new Set([...axes('all'), ...axes('both')])]
const priority = { pattern: 0, range: 1, coverage: 2, same: 3 } satisfies Record<TeamDelta['kind'], number>
// Учитываем погрешность вычитания дробных баллов на границе порога.
const noticeable = contrast - 1e-9
const patternChange = {
  shared: [
    'В новом составе по баллам видна общая опора. Она может помочь договориться о подходе к совместной задаче.',
    'The proposed lineup shows a common strength that could help the team agree on an approach to a shared task.',
  ],
  varied: [
    'В новом составе эта черта выражена у всех в разной степени. На общей задаче у коллег могут различаться ожидания.',
    'The trait is visible across the proposed lineup, with wide variation. Colleagues may bring different expectations to a shared task.',
  ],
  split: [
    'В новом составе баллы образуют две группы. В одной рабочей ситуации участники могут предпочесть разные подходы.',
    'Scores in the proposed lineup form two distinct groups. Colleagues may prefer different approaches to the same task.',
  ],
  none: [
    'Прежнее наблюдение о совместной работе опиралось на баллы исходного состава. Для нового состава оснований для этого вывода меньше.',
    'The original lineup’s scores supported the earlier observation about working together. The proposed lineup gives less evidence for it.',
  ],
} satisfies Record<TeamPattern['kind'] | 'none', [string, string]>

function summarize(members: TeamMember[], lang: string) {
  const total = members.length
  const profiles = members.map(({ scores }) =>
    new Map(
      scores
        .filter(({ score }) => Number.isFinite(score) && score >= 0 && score <= 100)
        .map(({ code, score }) => [code, score]),
    )
  )
  const patterns = new Map(teamPatterns(members, lang).map((pattern) => [pattern.code, pattern]))

  return (code: Point['code']): Evidence => {
    const values = profiles.flatMap((profile) => {
      const score = profile.get(code)
      return score === undefined ? [] : [score]
    })
    const measured = values.length
    if (measured === 0) { return { min: null, max: null, measured, total } }

    const pattern = measured === total ? patterns.get(code) : undefined
    return { min: Math.min(...values), max: Math.max(...values), measured, total, ...(pattern && { pattern }) }
  }
}

function compare(before: Evidence, after: Evidence, ru: boolean): Pick<TeamDelta, 'kind' | 'explanation'> {
  if (before.min === null || after.min === null || before.measured < before.total || after.measured < after.total) {
    return {
      kind: 'coverage',
      explanation: ru
        ? 'По этой шкале есть пропуски. Видны только известные баллы. Пока рано судить, что изменится для всей команды.'
        : 'Some scores are missing. The ranges show only the scores we have. It’s too early to draw conclusions about the whole team.',
    }
  }

  if (before.pattern?.kind !== after.pattern?.kind) {
    return { kind: 'pattern', explanation: patternChange[after.pattern?.kind ?? 'none'][ru ? 0 : 1] }
  }

  const minChange = after.min - before.min
  const maxChange = after.max - before.max
  const spreadChange = maxChange - minChange
  if (Math.max(Math.abs(minChange), Math.abs(maxChange), Math.abs(spreadChange)) >= noticeable) {
    const change = Math.abs(spreadChange) >= noticeable
      ? spreadChange > 0
        ? ['Диапазон баллов стал шире.', 'The score range widened.']
        : ['Диапазон баллов стал уже.', 'The score range narrowed.']
      : minChange + maxChange > 0
      ? ['Диапазон сместился к более высоким баллам.', 'The range shifted toward higher scores.']
      : ['Диапазон сместился к более низким баллам.', 'The range shifted toward lower scores.']
    const limit = ru
      ? 'Он отражает крайние баллы. Как коллеги подходят к работе, лучше сверить на конкретной задаче.'
      : 'It reflects the lowest and highest scores. A specific work task gives colleagues a way to check how their approaches compare.'
    return {
      kind: 'range',
      explanation: `${change[ru ? 0 : 1]} ${limit}`,
    }
  }

  return {
    kind: 'same',
    explanation: ru
      ? 'По этой шкале существенной разницы между составами не видно.'
      : 'The two teams show little difference on this scale.',
  }
}

export function teamDelta(before: TeamMember[], after: TeamMember[], lang: string): TeamDelta[] {
  if ([before, after].some(({ length }) => length < minContacts + 1 || length > maxContacts + 1)) { return [] }

  const previous = summarize(before, lang)
  const proposed = summarize(after, lang)
  const rows: TeamDelta[] = []
  for (const code of codes) {
    const left = previous(code)
    const right = proposed(code)
    if (left.measured === 0 && right.measured === 0) { continue }
    rows.push({ code, before: left, after: right, ...compare(left, right, lang === 'ru') })
  }
  return rows.sort((a, b) => priority[a.kind] - priority[b.kind])
}
