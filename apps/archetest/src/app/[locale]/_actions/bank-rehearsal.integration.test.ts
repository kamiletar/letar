// @vitest-environment node
import { afterAll, describe, expect, it, vi } from 'vitest'
import { readBankImpact } from '../../../../scripts/bank-v4-impact'
import { applyBankV4 } from '../../../../scripts/bank-v4-upgrade'
import { applyBankV5 } from '../../../../scripts/bank-v5-upgrade'
import { bankV4Replacements } from '../_data/bank-v4/registry'
import { bankV5Additions } from '../_data/bank-v5'
import { buildResultReport } from '../_lib/result-report'
import type { QuizOptionData } from '../_lib/scoring-core'

const actor = vi.hoisted(() => ({ id: '', psychologist: false }))
vi.mock('server-only', () => ({}))
vi.mock('next-intl/server', () => ({ getLocale: async () => 'ru' }))
vi.mock('@/lib/auth', () => ({
  getSession: async () => ({ user: { id: actor.id } }),
  getCurrentUser: async () => ({ id: actor.id }),
  getDbUser: async () => ({ id: actor.id, roles: actor.psychologist ? ['PSYCHOLOGIST'] : ['USER'] }),
}))
vi.mock('@/lib/prisma', async () => {
  const { PrismaClient } = await import('@/generated/prisma/client')
  const { PrismaPg } = await import('@prisma/adapter-pg')
  return { prismaAuth: new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) }) }
})

describe.skipIf(process.env.ARCHETEST_REHEARSAL_TEST !== '1')('локальная репетиция банков 3, 4 и 5', () => {
  afterAll(async () => {
    const { prismaAuth } = await import('@/lib/prisma')
    await prismaAuth.$disconnect()
  })

  it('сверяет интерфейсы, API, профиль после новой редакции и возврат базы к банкам 3 и 4', async () => {
    const { prisma } = await import('@/lib/db')
    const actions = await import('./quiz.action')
    const { getResultHistoryAction } = await import('./result-history.action')
    const { getClientDetailAction } = await import('./cabinet.action')
    const { createResultsTokenAction } = await import('./results-tokens.action')
    const { GET } = await import('@/app/api/v1/results/route')
    expect(await prisma.quizQuestion.count()).toBe(0)
    expect(await prisma.user.count()).toBe(0)
    await applyBankV4(prisma, 'rollback')

    const create = (name: string, role: 'USER' | 'PSYCHOLOGIST' = 'USER') =>
      prisma.user.create({
        data: { email: `bank-${name}@example.test`, disclaimerAccepted: true, roles: [role] },
      })
    const [owner, stable, empty, specialist] = await Promise.all([
      create('owner'),
      create('stable'),
      create('empty'),
      create('specialist', 'PSYCHOLOGIST'),
    ])
    await prisma.clientPsychologistLink.create({ data: { clientId: owner.id, psychologistId: specialist.id } })
    const addV3 = async (userId: string, number: number, selectedOption: number, day: number) => {
      const question = await prisma.quizQuestion.findFirst({ where: { sortOrder: number - 1 } })
      if (!question) { throw new Error('Нет исходного вопроса') }
      const date = new Date(Date.UTC(2026, 11, day))
      const option = (JSON.parse(question.options) as QuizOptionData[])[selectedOption]
      return prisma.quizSession.create({
        data: {
          userId,
          seed: 500 + day,
          questionBankVersion: 3,
          createdAt: date,
          completedAt: date,
          scores: JSON.stringify(option.scoring),
          answers: { create: [{ questionId: question.id, selectedOption, questionIndex: 0, createdAt: date }] },
        },
      })
    }
    await addV3(stable.id, 5, 0, 11)
    await addV3(owner.id, 1946, 0, 11)
    await addV3(owner.id, 1497, 1, 12)
    actor.id = owner.id
    await expect(actions.getRandomQuestionsAction()).rejects.toThrow('question_bank_unavailable')
    const before = await readBankImpact(prisma)
    expect(before).toMatchObject({ accounts: 4, completedPortions: 3, affectedLatest: 1, affectedHistory: 1 })
    expect(await applyBankV4(prisma, 'upgrade', true)).toMatchObject({ insert: 27, update: 27, activeCount: 2209 })
    expect(await readBankImpact(prisma)).toEqual(before)
    await applyBankV4(prisma, 'upgrade')
    await expect(actions.getRandomQuestionsAction()).rejects.toThrow('question_bank_unavailable')
    const oldScores = (await actions.getQuizProgressAction())?.cumulativeScores
    const plan = { insert: 71, update: 0, activeCount: 2280 }
    expect(await applyBankV5(prisma, 'upgrade', true)).toMatchObject(plan)
    await expect(applyBankV5(prisma, 'upgrade', false, true)).rejects.toThrow(/явным режимом/)
    expect(await prisma.quizQuestion.count({ where: { active: true } })).toBe(2209)
    // Прежнюю цепочку отката проверяем до появления зависимых строк банка 5.
    await applyBankV4(prisma, 'rollback')
    await expect(actions.getRandomQuestionsAction()).rejects.toThrow('question_bank_unavailable')
    await applyBankV4(prisma, 'upgrade')
    const upgrades = await Promise.all([applyBankV5(prisma, 'upgrade'), applyBankV5(prisma, 'upgrade')])
    expect(upgrades.map((q) => q.insert).sort((a, b) => a - b)).toEqual([0, 71])
    expect((await actions.getQuizProgressAction())?.cumulativeScores).toEqual(oldScores)
    expect(await actions.getRandomQuestionsAction()).toHaveLength(50)

    const progress = await actions.getQuizProgressAction()
    expect(progress).toMatchObject({
      totalAnswered: 2,
      scoringNotice: ['BOR'],
      reportMethodology: { bankVersion: 5, scoringVersion: 2 },
      cumulativeScores: { levels: { BOR: 'insufficient_data' } },
    })
    expect(progress?.averagedScores).not.toBeNull()
    expect(await actions.acknowledgeScoringNoticeAction()).toBe(true)
    expect((await actions.getQuizProgressAction())?.scoringNotice).toEqual([])
    actor.id = stable.id
    expect(await actions.getQuizProgressAction()).toMatchObject({
      scoringNotice: [],
      cumulativeScores: { normalized: { BOR: 0 }, relevantCounts: { BOR: 1 } },
    })
    actor.id = empty.id
    expect(await actions.getQuizProgressAction()).toMatchObject({ scoringNotice: [], cumulativeScores: null })

    actor.id = owner.id
    const revision = bankV4Replacements.find(({ originalNumber }) => originalNumber === 1497)!
    const submit = { seed: 620, bankVersion: 4 as const, answers: [{ questionId: revision.newId, selectedOption: 1 }] }
    const saved = await actions.submitQuizAction(submit)
    expect(saved.data?.reportMethodology).toMatchObject({ bankVersion: 4, scoringVersion: 2 })
    expect((await actions.submitQuizAction(submit)).data?.sessionId).toBe(saved.data?.sessionId)
    const latest = await actions.getQuizProgressAction()
    const history = await getResultHistoryAction()
    expect(history?.snapshots).toHaveLength(3)
    expect(history?.snapshots[2].profile?.normalized).toEqual(latest?.cumulativeScores?.normalized)
    expect(latest?.totalAnswered).toBe(2)

    actor.id = specialist.id
    actor.psychologist = true
    await expect(getClientDetailAction(owner.id)).resolves.toMatchObject({
      data: { cumulativeScores: latest?.cumulativeScores?.normalized, totalAnswered: 2 },
    })
    actor.id = owner.id
    actor.psychologist = false
    const token = await createResultsTokenAction({ name: 'Репетиция', days: '30' })
    if (!token.ok) { throw new Error('Не создан тестовый токен') }
    const response = await GET(
      new Request('http://localhost/api/v1/results', {
        headers: { Authorization: `Bearer ${token.secret}` },
      }),
    )
    expect(response.status).toBe(200)
    const scores = latest!.cumulativeScores!
    const pdf = buildResultReport({ locale: 'ru', scores: scores.normalized, relevantCounts: scores.relevantCounts })
    expect(await response.json()).toMatchObject({
      schemaVersion: 1,
      bankVersion: 5,
      scoringVersion: 2,
      scales: expect.arrayContaining([
        { code: 'BOR', percent: null, relevantAnswers: 0, coverage: 0, confidence: null },
      ]),
    })
    expect(pdf.find(({ code }) => code === 'BOR')?.score).toBeNull()

    const receipts = () =>
      prisma.quizSession.findMany({
        orderBy: { id: 'asc' },
        include: { answers: { orderBy: { id: 'asc' } }, skippedQuestions: { orderBy: { id: 'asc' } } },
      })
    const [first, second] = bankV5Additions
    const next = {
      seed: 621,
      bankVersion: 5 as const,
      answers: [{ questionId: first.id, selectedOption: 3 }],
      skipped: [second.id],
    }
    for (const bankVersion of [3, 4] as const) {
      expect(await actions.submitQuizAction({ ...next, bankVersion })).toEqual({ error: 'validation_error' })
      const original = bankVersion === 3 ? revision.originalId : revision.newId
      expect(
        await actions.submitQuizAction({
          ...next,
          bankVersion,
          answers: [{ questionId: original, selectedOption: 1 }],
        }),
      ).toEqual({ error: 'validation_error' })
    }
    const result = await actions.submitQuizAction(next)
    expect(result.data).toMatchObject({
      reportMethodology: { bankVersion: 5, scoringVersion: 2 },
      scores: { normalized: { INA: 100 }, relevantCounts: { INA: 1 } },
      progress: { totalSkipped: 1, totalQuestions: 2280 },
    })
    expect((await actions.submitQuizAction(next)).data?.sessionId).toBe(result.data?.sessionId)
    const current = (await actions.getQuizProgressAction())?.cumulativeScores
    expect((await getResultHistoryAction())?.snapshots.at(-1)?.profile?.normalized).toEqual(current?.normalized)
    const savedRows = await receipts()
    expect(await applyBankV5(prisma, 'upgrade')).toMatchObject({ insert: 0, update: 0 })
    expect(await applyBankV5(prisma, 'rollback')).toMatchObject({ insert: 0, update: 71, activeCount: 2209 })
    await expect(actions.getRandomQuestionsAction()).rejects.toThrow('question_bank_unavailable')
    expect(await receipts()).toEqual(savedRows)
    expect(await prisma.quizQuestion.findUnique({ where: { id: first.id } })).toMatchObject({ active: false })
    expect((await actions.getQuizProgressAction())?.cumulativeScores).toEqual(current)
    expect(await applyBankV5(prisma, 'upgrade')).toMatchObject({ insert: 0, update: 71, activeCount: 2280 })
    expect(await receipts()).toEqual(savedRows)
    expect((await actions.getQuizProgressAction())?.cumulativeScores).toEqual(current)
  })
})
