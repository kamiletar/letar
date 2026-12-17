import { z } from 'zod/v4'
import type { PersonalityTypeCode } from '../_data/personality-types'
import { ALL_SCALE_CODES } from '../_data/personality-types'
import type { QuizOptionData } from './scoring-core'

export const evidenceSchema = z.array(z.object({
  code: z.enum(ALL_SCALE_CODES),
  scenario: z.string().max(4000),
  scenarioEn: z.string().max(4000),
  answer: z.string().max(2000),
  answerEn: z.string().max(2000),
  kind: z.enum(['direct', 'shared', 'contrast']),
})).max(9)
export type Evidence = z.infer<typeof evidenceSchema>
type Item = { id: string; options: QuizOptionData[] }
export function selectEvidence<T extends Item>(
  questions: readonly T[],
  answers: ReadonlyMap<string, number>,
  codes: readonly PersonalityTypeCode[],
) {
  return codes.slice(0, 3).flatMap((code) => {
    const candidates = questions.flatMap((question) => {
      const index = answers.get(question.id)
      const option = index === undefined ? undefined : question.options[index]
      if (!option) { return [] }
      const weight = option.scoring[code] ?? 0
      const max = Math.max(...question.options.map((item) => item.scoring[code] ?? 0))
      if (max <= 0) { return [] }
      const dominant = weight === max
        && Object.entries(option.scoring).every(([key, value]) => key === code || value < weight)
      const kind: Evidence[number]['kind'] = weight <= 0 ? 'contrast' : dominant ? 'direct' : 'shared'
      return [{ code, kind, question, answer: option.text, answerEn: option.textEn, weight }]
    })
    // Выбираем примеры разного знака. Нулевой ответ входит в знаменатель шкалы.
    const positive = candidates.filter((row) => row.weight > 0).sort((a, b) =>
      Number(b.kind === 'direct') - Number(a.kind === 'direct') || b.weight - a.weight
    )
    const contrast = candidates.find((row) => row.kind === 'contrast')
    return contrast ? [...positive.slice(0, 2), contrast] : positive.slice(0, 3)
  })
}
export function collectEvidence(
  questions: readonly (Item & { scenario: string; scenarioEn: string })[],
  answers: ReadonlyMap<string, number>,
  codes: readonly PersonalityTypeCode[],
): Evidence {
  return selectEvidence(questions, answers, codes).map(({ code, kind, question, answer, answerEn }) => ({
    code,
    kind,
    scenario: question.scenario,
    scenarioEn: question.scenarioEn,
    answer,
    answerEn,
  }))
}
