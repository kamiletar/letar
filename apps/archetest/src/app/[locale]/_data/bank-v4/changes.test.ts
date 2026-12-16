import { describe, expect, it } from 'vitest'
import { type BankChange, type BankQuestion, buildBankUpdates } from './changes'

const options: BankQuestion['options'] = [
  { text: 'Да', textEn: 'Yes', scoring: { BOR: 2 } },
  { text: 'Иногда', textEn: 'Sometimes', scoring: { BOR: 1 } },
  { text: 'Редко', textEn: 'Rarely', scoring: {} },
  { text: 'Нет', textEn: 'No', scoring: {} },
]

const question = { scenario: 'Сценарий', scenarioEn: 'Scenario', options, active: true }
const baseline: BankQuestion[] = [
  { ...question, id: 'first', sortOrder: 0 },
  { ...question, id: 'second', sortOrder: 1, active: false },
  { ...question, id: 'third', sortOrder: 2 },
]
const replacement = {
  kind: 'replacement',
  originalId: 'first',
  originalNumber: 1,
  newId: 'new',
  reason: 'Другой контекст',
  scenario: 'Новый сценарий',
  scenarioEn: 'New scenario',
  options,
} satisfies BankChange

describe('пакет правок банка', () => {
  it('пустой пакет не меняет исходный банк', () => {
    expect(buildBankUpdates(baseline, [])).toEqual([])
  })

  it('занятая позиция и повтор ID отклоняются даже у архивной строки', () => {
    expect(() => buildBankUpdates([...baseline, { ...baseline[0], id: 'duplicate-position' }], [])).toThrow(/номер/)
    expect(() => buildBankUpdates(baseline, [{ ...replacement, newId: 'second' }])).toThrow(/ID/)
    expect(() => buildBankUpdates(baseline, [replacement, { ...replacement, originalId: 'third', originalNumber: 3 }]))
      .toThrow(/ID/)
  })

  it('проверяет ID и исходный номер и разрешает только одну замену оригинала', () => {
    expect(() => buildBankUpdates(baseline, [{ ...replacement, originalNumber: 3 }])).toThrow(/номер/)
    expect(() => buildBankUpdates(baseline, [replacement, { ...replacement, newId: 'other' }])).toThrow(/повтор/)
  })

  it('сохраняет ID и позицию редакторской правки и выделяет новые номера по порядку оригиналов', () => {
    const copyEdit = { ...replacement, kind: 'copy', originalId: 'third', originalNumber: 3 } as const
    const second = { ...replacement, originalId: 'third', originalNumber: 3, newId: 'second-new' }
    const updates = buildBankUpdates(baseline, [copyEdit, replacement])
    expect(updates.map(({ question }) => [question.id, question.sortOrder])).toEqual([['new', 3], ['third', 2]])
    expect(buildBankUpdates(baseline, [second, replacement]).map(({ question }) => [question.id, question.sortOrder]))
      .toEqual([['new', 3], ['second-new', 4]])
  })

  it('отклоняет изменение ключа под видом правки текста и пропуск перевода', () => {
    const copyEdit = { ...replacement, kind: 'copy' } as const
    expect(() =>
      buildBankUpdates(baseline, [{
        ...copyEdit,
        options: [{ ...options[0], scoring: { BOR: 3 } }, ...options.slice(1)],
      }])
    ).toThrow(/ключ/)
    expect(() => buildBankUpdates(baseline, [{ ...replacement, scenarioEn: ' ' }])).toThrow(/локал/)
  })
})
