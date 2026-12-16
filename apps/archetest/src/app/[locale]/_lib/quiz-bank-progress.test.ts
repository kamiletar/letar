import { describe, expect, it } from 'vitest'
import { bankV4Replacements } from '../_data/bank-v4/registry'
import { buildQuizBankProgress, groupQuizCandidates } from './quiz-bank-progress'

const revision = bankV4Replacements[0]
const other = { id: 'other-question', sortOrder: 8 }
const active = [{ id: revision.newId, sortOrder: revision.sortOrder }, other]

describe('прогресс по месту вопроса', () => {
  it('сохраняет 50% после ответа на замену и достигает 100% за второе место', () => {
    const answered = new Set([revision.originalId])
    const skipped = new Set<string>()
    expect(buildQuizBankProgress(active, { answered, skipped })).toMatchObject({
      totalAnswered: 1,
      totalQuestions: 2,
      coveragePercent: 50,
      availableCount: 2,
    })
    expect(groupQuizCandidates(active, { answered, skipped }).fresh).toEqual([other])
    answered.add(revision.newId)
    expect(buildQuizBankProgress(active, { answered, skipped })).toMatchObject({
      totalAnswered: 1,
      coveragePercent: 50,
      availableCount: 1,
    })
    answered.add(other.id)
    expect(buildQuizBankProgress(active, { answered, skipped })).toMatchObject({
      totalAnswered: 2,
      coveragePercent: 100,
      availableCount: 0,
    })
  })

  it('предлагает новую редакцию при 100%, пропуски относятся к показанному ID', () => {
    const answered = new Set([revision.originalId, other.id, 'unknown'])
    const skipped = new Set([revision.originalId])
    expect(buildQuizBankProgress(active, { answered, skipped })).toMatchObject({
      coveragePercent: 100,
      availableCount: 1,
      hasOnlyUpdatedQuestions: true,
      totalSkipped: 0,
    })
    skipped.add(revision.newId)
    expect(buildQuizBankProgress(active, { answered, skipped })).toMatchObject({
      coveragePercent: 100,
      availableCount: 0,
      hasOnlyUpdatedQuestions: false,
    })
    expect(buildQuizBankProgress(active, { answered: new Set(), skipped }).totalSkipped).toBe(1)
  })
})
