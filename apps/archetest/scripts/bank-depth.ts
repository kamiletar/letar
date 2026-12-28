/** AT-271. Только локальная примерка на снимке, без соединения с БД или записи в реестр. */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { type BankQuestion, getOptionMaxima } from '../src/app/[locale]/_data/bank-v4/changes'
import { type ScaleCode, SCORED_SCALE_CODES } from '../src/app/[locale]/_data/personality-types'
import {
  BANK_SCORING_DATA,
  buildTotalRelevantByScale,
  type QuizOptionData,
} from '../src/app/[locale]/_lib/scoring-core'
import { createSelectionIndex } from '../src/app/[locale]/_lib/stratified-shuffle'
import { type DepthCode, depthItems, type PilotItem } from './bank-depth-items'
import { reserveItems } from './bank-reserve-items'
import { loadBankV3Rows, planBankV4 } from './bank-v4-upgrade'

export { depthCodes } from './bank-depth-items'

const frequencies = [
  ['Никогда или почти никогда', 'Never or almost never'],
  ['Редко', 'Rarely'],
  ['Часто', 'Often'],
  ['Почти каждый раз', 'Almost every time'],
]

const common = [
  'Вспомните такие случаи за последние шесть месяцев. Если их не было или трудно ответить, пропустите вопрос.',
  'Think of times like this over the past six months. If there were none or you cannot answer, skip this question.',
]
type PilotCode = DepthCode | 'RES_AFF' | 'HON'
const support = ['Учитывайте привычную помощь и напоминания.', 'Include your usual support and reminders.']
const relationship = [
  'Отвечайте об одних и тех же безопасных близких отношениях, которые хотите сохранить.',
  'Think of the same safe, close relationship you want to maintain.',
]
const context: Partial<Record<PilotCode, string[]>> = {
  INA: support,
  HYI: support,
  AAX: relationship,
  AAV: relationship,
  SPEC_INT: [
    'Выберите одно любимое занятие или тему для всей серии.',
    'Choose one favourite activity or topic for this set of questions.',
  ],
}

function newCards(series: 'D1' | 'R1', items: readonly PilotItem<PilotCode>[]) {
  return items.map(({ id, ru, en }) => {
    const code = id.split('-')[0] as PilotCode
    const note = (locale: 0 | 1) => [context[code]?.[locale], common[locale]].filter(Boolean).join(' ')
    return { id: series + '-' + id, code, scenario: ru + '\n\n' + note(0), scenarioEn: en + '\n\n' + note(1) }
  })
}

/** AT-121 остаётся отдельным пакетом. Читаем текст вместе с инструкциями. */
function priorCards() {
  const source = readFileSync(new URL('../docs/question-review/ina-hyi-pilot.md', import.meta.url), 'utf8').replaceAll(
    '\r\n',
    '\n',
  )
  if (
    createHash('sha256').update(source).digest('hex')
      !== 'fb3bcd5e62e88ef0ebe28c26be748c31cba6babc75b9a67d5879a1b8f873e904'
  ) {
    throw new Error('Редакция P1 изменилась. Сверьте текст, четыре варианта и ключ с AT-121')
  }
  const cards = [
    ...source.matchAll(/^## ((INA|HYI)-\d+)\n\n\*\*RU\*\*\n\n([^\n]+\n\n[^\n]+)\n\n\*\*EN\*\*\n\n([^\n]+\n\n[^\n]+)/gm),
  ]
  if (cards.length !== 6) { throw new Error('Не разобраны шесть карточек P1') }
  return cards.map(([, id, code, scenario, scenarioEn]) => ({ id: 'P1-' + id, code, scenario, scenarioEn }))
}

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
  const additions = [
    ...(edition !== 'bank4' ? newCards('D1', depthItems) : []),
    ...(edition === 'D1+P1' || edition === 'D1+P1+R1' ? priorCards() : []),
    ...(edition === 'D1+P1+R1' ? newCards('R1', reserveItems) : []),
  ]
  // Номер нужен только для модели подбора. Архивные места тоже заняты.
  let sortOrder = Math.max(...rows.map((q) => q.sortOrder)) + 1
  const perQuestionMax = { ...BANK_SCORING_DATA.perQuestionMax }
  for (const { code, ...card } of additions) {
    const options = frequencies.map(([text, textEn], position): QuizOptionData => {
      const weight = code === 'HON' ? 3 - position : position
      return { text, textEn, scoring: weight ? { [code]: weight } : {} }
    })
    perQuestionMax[sortOrder + 1] = getOptionMaxima(options)
    questions.push({ ...card, sortOrder, options, active: false })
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
