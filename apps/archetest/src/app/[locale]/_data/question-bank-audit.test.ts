/**
 * Тесты чистых функций машинного аудита банка (этап 5.10, часть A).
 * Сам скрипт (scripts/audit-question-bank.ts) исполняется на верхнем уровне,
 * поэтому тестируется его библиотека scripts/audit-lib.ts.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import questionsDump from '../../../../prisma/questions-dump.json'
import {
  collapseRanges,
  contentStems,
  isQuestionTranslated,
  isUntranslated,
  jaccard,
  normalizeText,
  trigrams,
} from '../../../../scripts/audit-lib'
import type { QuizOptionData } from '../_lib/scoring-core'
import { buildBankUpdates, getOptionMaxima } from './bank-v4/changes'
import { item1497 } from './bank-v4/item-1497'
import { auditPairsFirst, firstPairDecisions } from './bank-v4/pairs-first'
import { auditPairsSecond, secondPairDecisions } from './bank-v4/pairs-second'
import { auditReplacements } from './bank-v4/replacements'

describe('normalizeText', () => {
  it('приводит регистр, ё и пунктуацию к канону', () => {
    expect(normalizeText('Вы нашли КОШЕЛЁК — с деньгами!')).toBe('вы нашли кошелек с деньгами')
  })

  it('схлопывает повторные пробелы и обрезает края', () => {
    expect(normalizeText('  два   слова  ')).toBe('два слова')
  })

  it('различие только в пунктуации/регистре даёт одинаковый канон', () => {
    expect(normalizeText('Ваше любимое время суток:')).toBe(normalizeText('ваше любимое время суток?'))
  })
})

describe('trigrams', () => {
  it('строит символьные триграммы с перекрытием', () => {
    expect([...trigrams('абвгд')]).toEqual(['абв', 'бвг', 'вгд'])
  })

  it('строка короче трёх символов даёт пустое множество', () => {
    expect(trigrams('аб').size).toBe(0)
  })
})

describe('jaccard', () => {
  it('идентичные множества → 1, непересекающиеся → 0', () => {
    const a = new Set(['abc', 'bcd'])
    expect(jaccard(a, new Set(a))).toBe(1)
    expect(jaccard(a, new Set(['xyz']))).toBe(0)
  })

  it('частичное пересечение считается как |∩|/|∪|', () => {
    // ∩ = {b}, ∪ = {a, b, c} → 1/3
    expect(jaccard(new Set(['a', 'b']), new Set(['b', 'c']))).toBeCloseTo(1 / 3)
  })

  it('пустое множество не даёт деления на ноль', () => {
    expect(jaccard(new Set(), new Set(['abc']))).toBe(0)
  })
})

describe('collapseRanges', () => {
  it('сворачивает последовательные номера в диапазоны', () => {
    expect(collapseRanges([1, 2, 3, 7, 9, 10])).toBe('№1–3, №7, №9–10')
  })

  it('одиночный номер и пустой список', () => {
    expect(collapseRanges([42])).toBe('№42')
    expect(collapseRanges([])).toBe('')
  })

  it('сортирует вход перед свёрткой', () => {
    expect(collapseRanges([3, 1, 2])).toBe('№1–3')
  })
})

describe('contentStems', () => {
  it('усечение до 4 символов сглаживает морфологию', () => {
    expect(contentStems(normalizeText('кошелёк кошельке сдачи сдачу'))).toEqual(new Set(['коше', 'сдач']))
  })

  it('стоп-слова и короткие слова отбрасываются', () => {
    // «вы», «не» — стоп/короткие; «нашли», «кошелек» — содержательные
    expect(contentStems('вы не нашли кошелек')).toEqual(new Set(['нашл', 'коше']))
  })
})

describe('isUntranslated / isQuestionTranslated', () => {
  it('кириллица в EN — не переведено', () => {
    expect(isUntranslated('Your partner says «Нам нужно поговорить»', 'Партнёр говорит')).toBe(true)
  })

  it('пустой EN — не переведено', () => {
    expect(isUntranslated('  ', 'Текст')).toBe(true)
  })

  it('настоящий перевод — переведено', () => {
    expect(isUntranslated('We need to talk', 'Нам нужно поговорить')).toBe(false)
  })

  it('вопрос переведён, только если переведены сценарий и все варианты', () => {
    const base = {
      scenario: 'Сценарий',
      scenarioEn: 'Scenario',
      options: [{ text: 'Да', textEn: 'Yes' }, { text: 'Нет', textEn: 'No' }],
    }
    expect(isQuestionTranslated(base)).toBe(true)
    expect(isQuestionTranslated({ ...base, options: [...base.options.slice(0, 1), { text: 'Нет', textEn: 'Нет' }] }))
      .toBe(false)
    expect(isQuestionTranslated({ ...base, scenarioEn: 'Сценарий' })).toBe(false)
  })
})
const baseline = questionsDump.map((row) => ({ ...row, options: JSON.parse(row.options) as QuizOptionData[] }))

describe('полный пакет редакций аудита B', () => {
  const changes = [item1497, ...auditReplacements, ...auditPairsFirst, ...auditPairsSecond]

  it('покрывает 20 решений развести и четыре замены, оставляет 36 пар без отдельной правки', () => {
    const audit = readFileSync(
      resolve(import.meta.dirname, '../../../../docs/question-review/audit-b-2026-12-16.md'),
      'utf8',
    )
    const rows = [...audit.matchAll(/^\|\s*(\d+) \/ (\d+)\s*\|\s*(Оставить|Развести|Заменить)(?: (\d+))?\s*\|/gm)]
    const separate = rows.filter(([, , , decision]) => decision === 'Развести').map((
      [, a, b],
    ) => [Number(a), Number(b)])
    const replace = rows.filter(([, , , decision]) => decision === 'Заменить').map((row) => Number(row[4]))
    expect(rows.filter(([, , , decision]) => decision === 'Оставить')).toHaveLength(36)
    expect(separate).toHaveLength(20)
    expect(replace).toHaveLength(4)
    expect(separate).toEqual([...firstPairDecisions, ...secondPairDecisions])
    expect(replace.sort((a, b) => a - b)).toEqual(auditReplacements.map(({ originalNumber }) => originalNumber))

    const updates = buildBankUpdates(baseline, changes)
    expect(updates).toHaveLength(27)
    expect(auditPairsSecond.map(({ originalNumber }) => originalNumber).sort((a, b) => a - b))
      .toEqual([221, 469, 734, 870, 1397, 1485, 1792, 1811, 1829, 1935, 1971])
    expect(updates.every(({ original, question }) => original.id !== question.id && isQuestionTranslated(question)))
      .toBe(true)
  })

  it.each([1261, 1792])('отклоняет вторую новую редакцию №%i', (number) => {
    const change = changes.find(({ originalNumber }) => originalNumber === number)!
    expect(() => buildBankUpdates(baseline, [...changes, { ...change }])).toThrow(/повтор/)
  })
})

describe('первые десять пар аудита B', () => {
  it('фиксирует десять решений и новые редакции только для затронутых оригиналов', () => {
    const snapshot = structuredClone(baseline)
    const updates = buildBankUpdates(baseline, auditPairsFirst)
    expect(firstPairDecisions).toEqual([
      [792, 1087],
      [268, 645],
      [217, 1060],
      [67, 298],
      [237, 640],
      [456, 1268],
      [586, 1124],
      [129, 710],
      [1592, 1924],
      [127, 1631],
    ])
    expect(updates.map(({ original }) => original.sortOrder + 1))
      .toEqual([129, 298, 640, 645, 710, 1060, 1087, 1124, 1268, 1631, 1924])
    expect(updates.map(({ original }) => original.id).sort()).toEqual(
      auditPairsFirst.map(({ originalId }) => originalId).sort(),
    )
    expect(
      updates.every(({ question, original }) =>
        original.id !== question.id && isQuestionTranslated(question) && question.options.length === 4
      ),
    ).toBe(true)
    expect(baseline).toEqual(snapshot)
  })

  it('отклоняет новую редакцию с новым ключом под ID оригинала', () => {
    expect(() => buildBankUpdates(baseline, [{ ...auditPairsFirst[0], kind: 'copy' }])).toThrow(/ключ/)
  })
})

describe('четыре замены по аудиту B', () => {
  it('архивирует каждый из четырёх оригиналов один раз и сохраняет их ключи', () => {
    const updates = buildBankUpdates(baseline, auditReplacements)
    expect(updates.map(({ original }) => original.sortOrder + 1)).toEqual([1261, 1765, 1861, 1943])
    expect(updates.every(({ kind }) => kind === 'replacement')).toBe(true)
    for (const { original, question } of updates) {
      const stored = questionsDump.find(({ id }) => id === original.id)!
      expect(original.options).toEqual(JSON.parse(stored.options))
      expect(isQuestionTranslated(question)).toBe(true)
      expect(question.options).toHaveLength(4)
      expect(getOptionMaxima(question.options)).toEqual(getOptionMaxima(original.options))
    }
  })

  it('отклоняет вторую замену №1261', () => {
    expect(() => buildBankUpdates(baseline, [...auditReplacements, auditReplacements[0]])).toThrow(/повтор/)
  })
})
