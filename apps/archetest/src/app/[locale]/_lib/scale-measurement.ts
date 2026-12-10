import type { Locale } from '@/i18n/routing'
import { createHash } from 'node:crypto'
import type { PersonalityTypeCode } from '../_data/personality-types'
import { isValidityQuestion } from '../_data/validity-checks'
import { BANK_SCORING_DATA, computeScoresCore, type QuizOptionData } from './scoring-core'

interface BankQuestion {
  id: string
  sortOrder: number
  scenario: string
  scenarioEn: string
  options: string
}

const REQUIRED_QUESTIONS = 5
const MAX_QUESTIONS = 15
// Увеличивать при изменении правил нормализации.
const SCORING_VERSION = 1

export function buildMeasurementForm(rows: BankQuestion[], scale: PersonalityTypeCode, locale: Locale) {
  const questions = rows.flatMap((row) => {
    const max = BANK_SCORING_DATA.perQuestionMax[String(row.sortOrder + 1)]?.[scale] ?? 0
    if (max <= 0 || isValidityQuestion(row.sortOrder)) {
      return []
    }
    const options = JSON.parse(row.options) as QuizOptionData[]
    const weights = options.map((option) => option.scoring[scale] ?? 0)
    const scenario = locale === 'ru' ? row.scenario : row.scenarioEn
    const texts = options.map((option) => locale === 'ru' ? option.text : option.textEn)
    if (
      options.length !== 4 || Math.max(...weights) !== max || Math.min(...weights) < 0
      || Math.min(...weights) === max || !scenario.trim() || texts.some((text) => !text?.trim())
    ) {
      return []
    }
    return [{ id: row.id, sortOrder: row.sortOrder, scenario, texts, options, weights, max }]
  }).sort((a, b) => b.max - a.max || a.sortOrder - b.sortOrder || a.id.localeCompare(b.id))
    .slice(0, MAX_QUESTIONS)

  if (questions.length < REQUIRED_QUESTIONS) {
    return null
  }

  const series = createHash('sha256').update(JSON.stringify([
    SCORING_VERSION,
    scale,
    locale,
    questions.map(({ id, scenario, texts, weights }) => [id, scenario, texts, weights]),
  ])).digest('hex')
  return { series, questions }
}

export function scoreMeasurement(
  form: NonNullable<ReturnType<typeof buildMeasurementForm>>,
  scale: PersonalityTypeCode,
  answers: Record<string, number>,
) {
  if (
    Object.keys(answers).length !== form.questions.length
    || form.questions.some(({ id, options }) => !Object.hasOwn(answers, id) || !options[answers[id]!])
  ) {
    return null
  }
  return computeScoresCore(form.questions.map(({ id, sortOrder, options }) => ({
    sortOrder,
    options,
    selectedOption: answers[id]!,
  }))).normalized[scale]
}
