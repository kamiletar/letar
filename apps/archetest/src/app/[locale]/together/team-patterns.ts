import { ALL_SCALE_CODES } from '../_data/personality-types'
import { contrast } from './interactions'
import type { Point } from './model'
import type { TeamMember } from './team-analysis'
import { patternStories } from './team-pattern-stories'
import { maxContacts, minContacts } from './team-size'
import { teamStories } from './team-stories'

interface Pattern {
  code: Point['code']
  points: Point[]
  scores: (number | null)[]
  coverage: { measured: number; total: number }
  min: number
  max: number
  spread: number
  title: string
  basis: string
  alternative: string
  plus: string
  risk: string
  step: string
}

export type TeamPattern =
  & Pattern
  & (
    | { kind: 'shared' | 'varied'; lowerCount?: never; upperCount?: never }
    | { kind: 'split'; lowerCount: number; upperCount: number }
  )

// Пороги редакционные. Покрытие измерения каждой шкалы проверено в snapshot.
const salient = 40
const maxSharedSpread = 2 * contrast
const minimumSplitCoverage = 0.75
const minimumPoleSize = 2

function poles(sorted: number[]) {
  const min = sorted[0]
  const max = sorted[sorted.length - 1]
  for (let i = minimumPoleSize; i <= sorted.length - minimumPoleSize; i += 1) {
    const lowerMax = sorted[i - 1]
    const upperMin = sorted[i]
    const gap = upperMin - lowerMax
    // Разрыв между полюсами должен быть убедительнее разброса внутри каждого из них.
    if (upperMin >= salient && gap >= contrast && lowerMax - min < gap && max - upperMin < gap) {
      return { lowerCount: i, upperCount: sorted.length - i, gap }
    }
  }
  return null
}

type Ranked = { pattern: TeamPattern; strength: number }

export function teamPatterns(members: TeamMember[], lang: string): TeamPattern[] {
  const total = members.length
  if (total < minContacts + 1 || total > maxContacts + 1) { return [] }

  const profiles = members.map(({ scores }) =>
    new Map(
      scores
        .filter(({ score }) => Number.isFinite(score) && score >= 0 && score <= 100)
        .map(({ code, score }) => [code, score]),
    )
  )
  const ru = lang === 'ru'
  const language = ru ? 0 : 1
  const number = new Intl.NumberFormat(ru ? 'ru' : 'en', { maximumFractionDigits: 1 })
  const shared: Ranked[] = []
  const varied: TeamPattern[] = []
  const splits: Ranked[] = []

  for (const story of teamStories) {
    const { code } = story
    const reading = patternStories[code]
    if (!reading || !ALL_SCALE_CODES.includes(code)) { continue }

    const scores = profiles.map((profile) => profile.get(code) ?? null)
    const points = scores.flatMap((score) => score === null ? [] : [{ code, score }])
    const measured = points.length
    if (measured / total < minimumSplitCoverage) { continue }

    const sorted = points.map(({ score }) => score).sort((a, b) => a - b)
    const min = sorted[0]
    const max = sorted[measured - 1]
    const spread = max - min
    const evidence = { code, points, scores, min, max, spread, coverage: { measured, total } }
    const alternative = reading.alternative[language]
    const split = poles(sorted)
    if (split) {
      const { lowerCount, upperCount, gap } = split
      const separation = number.format(gap)
      splits.push({
        strength: gap,
        pattern: {
          ...evidence,
          kind: 'split',
          lowerCount,
          upperCount,
          title: reading.split.title[language],
          basis: ru
            ? `Баллы образуют две группы по ${lowerCount} и ${upperCount}. Между ближайшими баллами этих групп ${separation} п.п.`
            : `Scores form two groups of ${lowerCount} and ${upperCount}, with ${separation} percentage points between their nearest scores.`,
          alternative,
          plus: reading.split.plus[language],
          risk: reading.split.risk[language],
          step: reading.split.step[language],
        },
      })
    } else if (story.shared && measured === total && min >= salient) {
      const wide = spread >= maxSharedSpread
      const pattern: TeamPattern = {
        ...evidence,
        kind: wide ? 'varied' : 'shared',
        title: story.shared.title[language],
        basis: wide
          ? (ru
            ? 'У всех есть балл от 40%, но разброс большой. Выделить две отдельные группы по этим данным нельзя.'
            : 'Everyone scores at least 40%, but scores vary widely. They do not form two distinct groups.')
          : ru
          ? `У всех балл от ${salient}%. Разница между самым высоким и самым низким баллами меньше ${maxSharedSpread} п.п.`
          : `Everyone scores at least ${salient}%. The highest and lowest scores are less than ${maxSharedSpread} percentage points apart.`,
        alternative,
        plus: story.shared.plus[language],
        risk: story.shared.risk[language],
        step: story.shared.step[language],
      }
      if (wide) { varied.push(pattern) }
      else { shared.push({ strength: min, pattern }) }
    }
  }

  shared.sort((a, b) => b.strength - a.strength || a.pattern.spread - b.pattern.spread)
  splits.sort((a, b) => b.strength - a.strength || b.pattern.coverage.measured - a.pattern.coverage.measured)
  // Чередуем, чтобы один тип наблюдений не вытеснял другой при сокращённом показе.
  const result: TeamPattern[] = []
  for (let i = 0; i < Math.max(shared.length, splits.length); i += 1) {
    if (shared[i]) { result.push(shared[i].pattern) }
    if (splits[i]) { result.push(splits[i].pattern) }
  }
  return [...result, ...varied]
}
