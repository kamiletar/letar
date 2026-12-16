// @vitest-environment node
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { bankV4Replacements } from '../_data/bank-v4/registry'

const owner = vi.hoisted(() => ({ id: '' }))
vi.mock('@/lib/auth', () => ({
  getSession: async () => ({ user: { id: owner.id } }),
  getDbUser: async () => ({ id: owner.id, roles: ['USER'] }),
}))
vi.mock('./achievements.action', () => ({ checkAndAwardAchievements: async () => [] }))
vi.mock('./leaderboard.action', () => ({ recalcLeaderboardEntry: async () => null }))

describe.skipIf(process.env.ARCHETEST_QUIZ_DB_TEST !== '1')('повтор отправки на изолированном банке 4', () => {
  let prisma: typeof import('@/lib/db')['prisma']
  let submit: typeof import('./quiz.action')['submitQuizAction']
  let freshQuestions: typeof import('./quiz.action')['getRandomQuestionsAction']
  const revision = bankV4Replacements.find(({ originalNumber }) => originalNumber === 1497)!

  beforeAll(async () => {
    prisma = (await import('@/lib/db')).prisma
    const actions = await import('./quiz.action')
    submit = actions.submitQuizAction
    freshQuestions = actions.getRandomQuestionsAction
    expect(await prisma.quizQuestion.findUnique({ where: { id: revision.newId } })).toMatchObject({ active: true })
    owner.id = (await prisma.user.create({ data: { email: `bank-submit-${randomUUID()}@example.test` } })).id
  })

  afterAll(async () => {
    if (owner.id) { await prisma.user.delete({ where: { id: owner.id } }) }
  })

  it('пишет одну старую порцию при двух запросах, сохраняет версию и проверяет принадлежность', async () => {
    const answers = [{ questionId: revision.originalId, selectedOption: 1 }]
    const old = { seed: 431, answers, ownerId: owner.id }
    const results = await Promise.all([submit(old), submit(old)])
    expect(results[0].data?.sessionId).toBeTruthy()
    expect(results[1].data?.sessionId).toBe(results[0].data?.sessionId)
    expect(results[0].data?.scores.raw).toMatchObject({ AVD: 2, DEP: 1, BAR: 1, PAG: 2, DPR: 2 })
    expect(await prisma.quizSession.findMany({ where: { userId: owner.id } })).toMatchObject([{
      questionBankVersion: 3,
    }])
    expect(await submit({ ...old, seed: 432, ownerId: 'other' })).toEqual({ error: 'unauthorized' })
    expect(await submit({ ...old, seed: 432, bankVersion: 4 })).toEqual({ error: 'validation_error' })
    expect(await submit({ ...old, seed: 432, skipped: ['unknown-question'] })).toEqual({ error: 'validation_error' })
    expect(await submit({ ...old, answers: [{ ...answers[0], selectedOption: 0 }] }))
      .toEqual({ error: 'validation_error' })
    expect(await prisma.quizSession.count({ where: { userId: owner.id } })).toBe(1)
    const newer = await submit({
      ...old,
      seed: 432,
      bankVersion: 4,
      answers: [{ questionId: revision.newId, selectedOption: 1 }],
    })
    expect(newer.data?.scores.raw).toMatchObject({ AVD: 2, DEP: 0, BAR: 0, PAG: 0, DPR: 0 })
    expect(newer.data?.progress?.totalAnswered).toBe(1)
    expect(newer.data?.reportMethodology).toMatchObject({ bankVersion: 4, scoringVersion: 2 })
    expect(results[0].data?.reportMethodology).toMatchObject({ bankVersion: 3, scoringVersion: 2 })
    const selected = await freshQuestions()
    expect(selected).toHaveLength(50)
    expect(selected.some(({ id }) => id === revision.originalId || id === revision.newId)).toBe(false)
    expect(
      await prisma.quizSession.findMany({
        where: { userId: owner.id },
        select: { questionBankVersion: true },
        orderBy: { questionBankVersion: 'asc' },
      }),
    ).toEqual([{ questionBankVersion: 3 }, { questionBankVersion: 4 }])
  })
})
