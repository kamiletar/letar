// @vitest-environment node
import { bankV4Replacements } from '@/app/[locale]/_data/bank-v4/registry'
import { describe, expect, it } from 'vitest'
import { assertSameBankSnapshot, type BankAuditSnapshot, summarizeBankImpact } from '../../scripts/bank-v4-impact'
import { loadBankV3Rows, planBankV4 } from '../../scripts/bank-v4-upgrade'

const baseline = loadBankV3Rows()
const questions = planBankV4(baseline, [], 'upgrade').insert
const replacement = bankV4Replacements.find(({ originalNumber }) => originalNumber === 1497)!

function portion(
  id: string,
  userId: string,
  day: number,
  questionId: string,
  selectedOption: number,
  version = 3,
): BankAuditSnapshot['portions'][number] {
  const date = new Date(Date.UTC(2026, 11, day))
  return {
    id,
    userId,
    questionBankVersion: version,
    completedAt: date,
    createdAt: date,
    isValid: true,
    scores: '{}',
    skippedQuestions: [],
    answers: [{ id: 'answer-' + id, createdAt: date, questionId, selectedOption }],
  }
}

const snapshot: BankAuditSnapshot = {
  userIds: ['empty', 'unchanged', 'diff', 'revisions'],
  questions,
  portions: [
    portion('a', 'unchanged', 1, baseline.find(({ sortOrder }) => sortOrder === 4)!.id, 2),
    portion('b', 'diff', 1, baseline.find(({ sortOrder }) => sortOrder === 1945)!.id, 0),
    portion('c', 'revisions', 2, replacement.originalId, 1),
    portion('d', 'revisions', 3, replacement.newId, 1, 4),
  ],
}

describe('сверка снимка банка 4', () => {
  it('воспроизводимо сравнивает пустой, неизменившийся, изменившийся профиль и две редакции', () => {
    const first = summarizeBankImpact(snapshot)
    expect(first).toMatchObject({
      accounts: 4,
      completedPortions: 4,
      answers: 4,
      affectedLatest: 2,
      affectedHistory: 2,
    })
    expect(summarizeBankImpact(snapshot)).toEqual(first)
    expect(assertSameBankSnapshot(snapshot, structuredClone(snapshot))).toHaveLength(64)
  })

  it('обнаруживает подменённый ключ банка и потерянную дату снимка', () => {
    const wrongKeys = structuredClone(snapshot)
    wrongKeys.questions[0].options = '[]'
    expect(() => summarizeBankImpact(wrongKeys)).toThrow(/расходится/)
    const missingDate = structuredClone(snapshot)
    missingDate.portions[0].completedAt = null
    expect(() => assertSameBankSnapshot(snapshot, missingDate)).toThrow(/даты/)
  })
})
