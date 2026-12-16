/**
 * Тест целостности банка вопросов: prisma/questions-dump.json ↔ max-scores-per-question.json.
 * Ловит порчу дампа (прецедент: смешанное экранирование, fix 2026-07-04) и НОВЫЕ
 * расхождения со справочником max-баллов.
 */
import { describe, expect, it } from 'vitest'
import questionsRaw from '../../../../prisma/questions-dump.json'
import { isQuestionTranslated } from '../../../../scripts/audit-lib'
import { BANK_V3_SCORING_DATA_V2 } from '../_lib/scoring-core'
import { buildBankUpdates, getOptionMaxima } from './bank-v4/changes'
import { item1497 } from './bank-v4/item-1497'
import maxScoresData from './max-scores-per-question.json'
import { ALL_SCALE_CODES, EXPERIMENTAL_SCALE_CODES, SCORED_SCALE_CODES } from './personality-types'
import { VALIDITY_CHECKS } from './validity-checks'

interface QuestionDump {
  id: string
  scenario: string
  scenarioEn: string
  options: string
  active: boolean
  sortOrder: number
  createdAt: string
}

interface OptionData {
  text: string
  textEn: string
  scoring: Record<string, number>
}

const questions = questionsRaw as QuestionDump[]

/**
 * Храповик EN-локализации (пул 2026-09-24, волна 3): потолок числа вопросов, у которых
 * сценарий или хоть один вариант не переведён. Снижается с каждой партией авторского EN;
 * рост — регрессия (например, merge батча без EN). Цель — 0.
 */
const EN_UNTRANSLATED_MAX = 0
const perQuestionMax = (maxScoresData as { per_question_max: Record<string, Record<string, number>> }).per_question_max

/**
 * Известные расхождения дамп ↔ справочник (docs/question-bank-discrepancies.md).
 * В AT-006 оставлены до версионированной правки ключей. Фиксируем величину и шкалу
 * каждого расхождения, чтобы исключение не пропускало другие изменения вопроса.
 */
const KNOWN_DISCREPANCIES = {
  691: { NAR: 1, PAR: 2 },
  1946: { BOR: 3 },
  1947: { BOR: 3 },
  1948: { BOR: 3 },
  1949: { BOR: 3 },
  1950: { BOR: 2 },
  1951: { BOR: 3 },
  1952: { BOR: 3 },
  1953: { BOR: 3 },
  1954: { BOR: 3 },
  1955: { BOR: 3 },
}

describe('банк вопросов', () => {
  it('пустой пакет правок сохраняет исходные позиции, ключи и расчёт', () => {
    const bank = questions.map((question) => ({
      ...question,
      options: JSON.parse(question.options) as OptionData[],
    }))
    const snapshot = JSON.stringify(bank)
    expect(buildBankUpdates(bank, [])).toEqual([])
    expect(JSON.stringify(bank)).toBe(snapshot)
  })

  it('содержит не меньше 1955 вопросов со сплошными sortOrder', () => {
    expect(questions.length).toBeGreaterThanOrEqual(1955)
    const sortOrders = new Set(questions.map((q) => q.sortOrder))
    expect(sortOrders.size).toBe(questions.length)
    for (let i = 0; i < questions.length; i++) {
      expect(sortOrders.has(i), `дыра в sortOrder: ${i}`).toBe(true)
    }
  })

  it('id уникальны, тексты сценариев непусты', () => {
    expect(new Set(questions.map((q) => q.id)).size).toBe(questions.length)
    for (const q of questions) {
      expect(q.scenario, `пустой scenario у ${q.id}`).toBeTruthy()
      expect(q.scenarioEn, `пустой scenarioEn у ${q.id}`).toBeTruthy()
    }
  })

  it('options каждого вопроса — валидный JSON с 2-6 опциями и корректным scoring', () => {
    for (const q of questions) {
      const opts = JSON.parse(q.options) as OptionData[]
      expect(opts.length, `опций у ${q.id}`).toBeGreaterThanOrEqual(2)
      expect(opts.length, `опций у ${q.id}`).toBeLessThanOrEqual(6)
      for (const o of opts) {
        expect(o.text, `пустой text у ${q.id}`).toBeTruthy()
        expect(o.textEn, `пустой textEn у ${q.id}`).toBeTruthy()
        for (const [scale, score] of Object.entries(o.scoring)) {
          expect(SCORED_SCALE_CODES, `неизвестная шкала ${scale} у ${q.id}`).toContain(scale)
          expect(Number.isInteger(score), `нецелый балл у ${q.id}`).toBe(true)
        }
      }
    }
  })

  it('вычисленные max-баллы совпадают со справочником (кроме известных расхождений)', () => {
    const differences: Record<string, Record<string, number>> = {}
    for (const q of questions) {
      const qnum = String(q.sortOrder + 1)
      const computed: Record<string, number> = {}
      for (const o of JSON.parse(q.options) as OptionData[]) {
        for (const [scale, score] of Object.entries(o.scoring)) {
          computed[scale] = Math.max(computed[scale] ?? 0, score)
        }
      }
      const ref: Record<string, number> = {}
      for (const [scale, score] of Object.entries(perQuestionMax[qnum] ?? {})) {
        if (score > 0) {
          ref[scale] = score
        }
      }
      const delta: Record<string, number> = {}
      for (const code of new Set([...Object.keys(computed), ...Object.keys(ref)])) {
        const difference = (ref[code] ?? 0) - (computed[code] ?? 0)
        if (difference !== 0) {
          delta[code] = difference
        }
      }
      if (Object.keys(delta).length) {
        differences[qnum] = delta
      }
    }
    expect(differences).toEqual(KNOWN_DISCREPANCIES)
  })

  it('единственный вариант с пятью активными шкалами соответствует записи аудита B', () => {
    const broadOptions = questions.flatMap((question) =>
      (JSON.parse(question.options) as OptionData[])
        .flatMap((option, index) =>
          Object.values(option.scoring).filter((value) => value > 0).length >= 5
            ? [{ number: question.sortOrder + 1, option: index + 1, scoring: option.scoring }]
            : []
        )
    )
    expect(broadOptions).toEqual([
      { number: 1497, option: 2, scoring: { AVD: 2, DEP: 1, BAR: 1, PAG: 2, DPR: 2 } },
    ])
  })

  it('справочник расчёта 2 совпадает с максимумом вариантов каждого вопроса исходного банка', () => {
    for (const question of questions) {
      const number = question.sortOrder + 1
      const positive = Object.fromEntries(
        Object.entries(BANK_V3_SCORING_DATA_V2.perQuestionMax[number] ?? {}).filter(([, weight]) => weight > 0),
      )
      expect(positive, `№${number}`).toEqual(getOptionMaxima(JSON.parse(question.options) as OptionData[]))
    }
  })

  it('№1497 сохраняет архивные ключи и меняет только смысл и ключ варианта Б в новой редакции', () => {
    const row = questions.find(({ id }) => id === item1497.originalId)!
    const original = { ...row, options: JSON.parse(row.options) as OptionData[] }
    const [{ question }] = buildBankUpdates([original], [item1497])
    expect(question.id).not.toBe(original.id)
    expect([question.scenario, question.scenarioEn]).toEqual([original.scenario, original.scenarioEn])
    for (const index of [0, 2, 3]) {
      expect(question.options[index]).toEqual(original.options[index])
    }
    expect(original.options[1].scoring).toEqual({ AVD: 2, DEP: 1, BAR: 1, PAG: 2, DPR: 2 })
    expect(question.options[1].scoring).toEqual({ AVD: 2 })
    expect(getOptionMaxima(question.options)).toEqual({ ANT: 1, NAR: 2, AVD: 2, SZD: 3, OBC: 3 })
    expect(getOptionMaxima(original.options)).toEqual(
      Object.fromEntries(Object.entries(perQuestionMax[1497]).filter(([, weight]) => weight > 0)),
    )
  })

  it('изоляция ядра (5.5): ни один вариант не смешивает коды ядра и экспериментальные', () => {
    // Инвариант, гарантирующий, что экспериментальные вопросы не меняют actual_max ядра
    // (и наоборот) → нормализация ядра сопоставима, версия банка не бампится.
    const coreSet = new Set<string>(ALL_SCALE_CODES)
    const expSet = new Set<string>(EXPERIMENTAL_SCALE_CODES)
    for (const q of questions) {
      for (const o of JSON.parse(q.options) as OptionData[]) {
        const codes = Object.keys(o.scoring)
        const hasCore = codes.some((c) => coreSet.has(c))
        const hasExp = codes.some((c) => expSet.has(c))
        expect(hasCore && hasExp, `вариант у ${q.id} смешивает ядро и экспериментальные шкалы`).toBe(false)
      }
    }
  })

  it(`EN-локализация не откатывается: непереведённых вопросов ≤ ${EN_UNTRANSLATED_MAX}`, () => {
    const untranslated = questions.filter(
      (q) => !isQuestionTranslated({ ...q, options: JSON.parse(q.options) as OptionData[] }),
    )
    expect(untranslated.length).toBeLessThanOrEqual(EN_UNTRANSLATED_MAX)
  })

  it('attention-check вопросы существуют, без скоринга, correctOptionIndex в диапазоне', () => {
    const bySortOrder = new Map(questions.map((q) => [q.sortOrder, q]))
    for (const check of VALIDITY_CHECKS) {
      const q = bySortOrder.get(check.sortOrder)
      expect(q, `нет вопроса с sortOrder ${check.sortOrder}`).toBeDefined()
      const opts = JSON.parse(q!.options) as OptionData[]
      expect(check.correctOptionIndex).toBeLessThan(opts.length)
      for (const o of opts) {
        expect(Object.keys(o.scoring), `чек-вопрос ${check.sortOrder} не должен давать баллы`).toEqual([])
      }
    }
  })
})
