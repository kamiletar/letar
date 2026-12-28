/** AT-271. Только локальная примерка на снимке, без соединения с БД или записи в реестр. */
import { type BankQuestion, getOptionMaxima } from '../src/app/[locale]/_data/bank-v4/changes'
import { type ScaleCode, SCORED_SCALE_CODES } from '../src/app/[locale]/_data/personality-types'
import {
  BANK_V4_SCORING_DATA_V2,
  buildTotalRelevantByScale,
  type QuizOptionData,
} from '../src/app/[locale]/_lib/scoring-core'
import { createSelectionIndex } from '../src/app/[locale]/_lib/stratified-shuffle'
import { loadBankV3Rows, planBankV4 } from './bank-v4-upgrade'
import { bankV5Cards } from './bank-v5-cards'

export { depthCodes } from './bank-depth-items'

export function buildDepthPilot(edition: 'bank4' | 'D1' | 'D1+P1' | 'D1+P1+R1') {
  const rows = planBankV4(loadBankV3Rows(), [], 'upgrade').insert
  const questions: BankQuestion[] = rows.filter((q) => q.active).map((
    { id, sortOrder, scenario, scenarioEn, options },
  ) => ({
    id,
    sortOrder,
    scenario,
    scenarioEn,
    options: JSON.parse(options) as QuizOptionData[],
    active: true,
  }))
  const additions = bankV5Cards().filter(({ id }) =>
    edition !== 'bank4' && edition.split('+').includes(id.split('-')[0])
  )
  // В сравнении неполных редакций порядок совпадает с исходной репетицией.
  let sortOrder = Math.max(...rows.map((q) => q.sortOrder)) + 1
  const perQuestionMax = { ...BANK_V4_SCORING_DATA_V2.perQuestionMax }
  for (const { id, scenario, scenarioEn, options } of additions) {
    perQuestionMax[sortOrder + 1] = getOptionMaxima(options)
    questions.push({ id, scenario, scenarioEn, sortOrder, options, active: false })
    sortOrder++
  }
  const current = Object.fromEntries(questions.map((q) => [q.sortOrder + 1, perQuestionMax[q.sortOrder + 1] ?? {}]))
  const scoring = { perQuestionMax, totalRelevantByScale: buildTotalRelevantByScale(current) }
  return { questions, scoring, index: createSelectionIndex(scoring) }
}

/** Пересечения ключа в одном варианте и разные шкалы в одной ситуации считаем отдельно. */
export function keyOverlap(questions: BankQuestion[]) {
  const result = {} as Record<ScaleCode, { positive: number; shared: number; commonQuestions: number }>
  for (const code of SCORED_SCALE_CODES) {
    result[code] = { positive: 0, shared: 0, commonQuestions: 0 }
  }
  for (const question of questions) {
    const touched = new Set<ScaleCode>()
    for (const option of question.options) {
      const codes = SCORED_SCALE_CODES.filter((code) => option.scoring[code] > 0)
      for (const code of codes) {
        result[code].positive++
        if (codes.length > 1) { result[code].shared++ }
        touched.add(code)
      }
    }
    if (touched.size > 1) {
      for (const code of touched) { result[code].commonQuestions++ }
    }
  }
  return result
}
