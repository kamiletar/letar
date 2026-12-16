// @vitest-environment node
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

const actor = vi.hoisted(() => ({ userId: '' }))
vi.mock('@/lib/auth', () => ({
  getSession: async () => actor.userId ? { user: { id: actor.userId } } : null,
  getDbUser: async () => ({ id: actor.userId, roles: ['USER'] }),
}))
vi.mock('../_lib/scoring-core', async (load) => ({
  ...await load<typeof import('../_lib/scoring-core')>(),
  SCORING_VERSION: 2,
}))

describe.skipIf(process.env.ARCHETEST_QUIZ_DB_TEST !== '1')('подтверждение уведомления на PostgreSQL', () => {
  let clients: typeof import('@/lib/db')
  let notice: typeof import('../_lib/scoring-notice')['getScoringNotice']
  let acknowledge: typeof import('./quiz.action')['acknowledgeScoringNoticeAction']
  const ids: string[] = []

  beforeAll(async () => {
    clients = await import('@/lib/db')
    notice = (await import('../_lib/scoring-notice')).getScoringNotice
    acknowledge = (await import('./quiz.action')).acknowledgeScoringNoticeAction
    const question = await clients.prisma.quizQuestion.findFirst({ where: { sortOrder: 1945 } })
    if (!question) { throw new Error('Нужен тестовый банк с исходными вопросами') }
    for (let n = 0; n < 2; n++) {
      const user = await clients.prisma.user.create({ data: { email: `notice-${randomUUID()}@example.test` } })
      ids.push(user.id)
    }
    await clients.prisma.quizSession.create({
      data: {
        userId: ids[0],
        seed: 66,
        questionBankVersion: 3,
        completedAt: new Date(),
        answers: { create: [{ questionIndex: 0, selectedOption: 0, questionId: question.id }] },
      },
    })
  })

  afterAll(async () => {
    if (ids.length) { await clients.prisma.user.deleteMany({ where: { id: { in: ids } } }) }
  })

  it('показывает изменение только владельцу и сохраняет решение для следующего входа', async () => {
    const visible = (userId: string) => notice(clients.getEnhancedPrisma({ id: userId, roles: ['USER'] }), userId)
    await expect(visible(ids[0])).resolves.toEqual(['BOR'])
    await expect(visible(ids[1])).resolves.toEqual([])
    await expect(acknowledge()).resolves.toBe(false)
    actor.userId = ids[1]
    await expect(acknowledge()).resolves.toBe(true)
    await expect(visible(ids[0])).resolves.toEqual(['BOR'])
    actor.userId = ids[0]
    await expect(acknowledge()).resolves.toBe(true)
    await expect(acknowledge()).resolves.toBe(true)
    await expect(visible(ids[0])).resolves.toEqual([])
  })
})
