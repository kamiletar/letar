// @vitest-environment node
import maxScores from '@/app/[locale]/_data/max-scores-per-question.json'
import { ALL_SCALE_CODES } from '@/app/[locale]/_data/personality-types'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

const session = vi.hoisted(() => ({ user: null as { id: string } | null }))
vi.mock('@/lib/auth', () => ({ getCurrentUser: async () => session.user }))
vi.mock('server-only', () => ({}))
vi.mock('@/lib/prisma', async () => {
  const { PrismaClient } = await import('@/generated/prisma/client')
  const { PrismaPg } = await import('@prisma/adapter-pg')
  return { prismaAuth: new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) }) }
})

describe.skipIf(process.env.ARCHETEST_RESULTS_DB_TEST !== '1')('API результатов с PostgreSQL', () => {
  let actions: typeof import('@/app/[locale]/_actions/results-tokens.action')
  let clients: typeof import('@/lib/db')
  let prismaAuth: typeof import('@/lib/prisma')['prismaAuth']
  let tokenService: typeof import('@/lib/results-tokens')
  let route: typeof import('./route')
  const fixture = randomUUID()
  let first: string
  let second: string
  let question: string
  const bank = Object.entries(maxScores.per_question_max as Record<string, Record<string, number>>)
  const [number, possible] = bank.find(([, values]) =>
    Object.keys(values).some((code) => ALL_SCALE_CODES.some((core) => core === code) && values[code] > 0)
  )!
  const [code, max] = Object.entries(possible).find(([key, value]) =>
    ALL_SCALE_CODES.some((core) => core === key) && value > 0
  )!

  function read(secret?: string) {
    return route.GET(
      new Request(`http://localhost/api/v1/results?userId=${second}`, {
        headers: secret ? { Authorization: `Bearer ${secret}` } : {},
      }),
    )
  }

  beforeAll(async () => {
    actions = await import('@/app/[locale]/_actions/results-tokens.action')
    clients = await import('@/lib/db')
    prismaAuth = (await import('@/lib/prisma')).prismaAuth
    tokenService = await import('@/lib/results-tokens')
    route = await import('./route')
    first = (await prismaAuth.user.create({ data: { email: `${fixture}-a@example.test` } })).id
    second = (await prismaAuth.user.create({ data: { email: `${fixture}-b@example.test` } })).id
    question = (await prismaAuth.quizQuestion.create({
      data: {
        // Фикстура истории не должна менять активный банк во время параллельной выдачи квиза.
        active: false,
        scenario: 'Тестовый вопрос',
        scenarioEn: 'Fixture question',
        sortOrder: Number(number) - 1,
        options: JSON.stringify([{ scoring: {} }, { scoring: { [code]: max } }]),
      },
    })).id
  })

  afterAll(async () => {
    await prismaAuth?.user.deleteMany({ where: { id: { in: [first, second].filter(Boolean) } } })
    if (question) { await prismaAuth.quizQuestion.delete({ where: { id: question } }) }
    await prismaAuth?.$disconnect()
  })

  it('ограничивает владельца, сохраняет ноль, отзывает и заменяет ключ', async () => {
    expect((await read()).status).toBe(401)
    session.user = { id: first }
    const issued = await actions.createResultsTokenAction({ name: 'Интеграция', days: '30' })
    if (!issued.ok) { throw new Error('Токен не создан') }

    const empty = await (await read(issued.secret)).json()
    expect(empty.scales.map((scale: { code: string }) => scale.code)).toEqual(ALL_SCALE_CODES)
    expect(empty.scales.every((scale: { percent: number | null }) => scale.percent === null)).toBe(true)
    for (const [userId, selectedOption] of [[first, 0], [second, 1]] as const) {
      await prismaAuth.quizSession.create({
        data: { userId, seed: 1, answers: { create: { questionId: question, questionIndex: 0, selectedOption } } },
      })
    }
    const response = await read(issued.secret)
    expect(response.headers.get('Cache-Control')).toBe('private, no-store')
    expect(await response.json()).toMatchObject({
      schemaVersion: 1,
      bankVersion: 4,
      scoringVersion: 2,
      scales: expect.arrayContaining([expect.objectContaining({ code, percent: 0, relevantAnswers: 1 })]),
    })
    const { readCumulativeProfile } = await import('@/app/[locale]/_lib/server-scoring')
    const { buildResultReport } = await import('@/app/[locale]/_lib/result-report')
    const screen = await readCumulativeProfile(clients.getEnhancedPrisma({ id: first, roles: ['USER'] }), first)
    const pdf = buildResultReport({
      locale: 'ru',
      scores: screen.scores!.normalized,
      relevantCounts: screen.scores!.relevantCounts,
      confidence: screen.scores!.confidence,
    })
    expect(pdf.find((row) => row.code === code)).toMatchObject({ score: 0, answered: 1 })
    expect(await clients.getEnhancedPrisma({ id: first, roles: ['ADMIN'] }).resultsToken.findMany()).toEqual([])
    session.user = { id: second }
    expect(await actions.revokeResultsTokenAction(issued.token.id)).toEqual({ ok: false })
    expect(await actions.rotateResultsTokenAction(issued.token.id)).toEqual({ ok: false })
    session.user = { id: first }
    const rotated = await actions.rotateResultsTokenAction(issued.token.id)
    if (!rotated.ok) { throw new Error('Токен не заменён') }
    expect((await read(issued.secret)).status).toBe(401)
    expect((await read(rotated.secret)).status).toBe(200)
    expect(await actions.revokeResultsTokenAction(issued.token.id)).toEqual({ ok: true })
    expect((await read(rotated.secret)).status).toBe(401)
  })

  it('возвращает 403 для другого права и 429 при параллельном исчерпании лимита', async () => {
    const { secret, secretHash } = tokenService.issueResultsSecret()
    const stored = await prismaAuth.resultsToken.create({
      data: {
        name: 'Ограниченный',
        userId: first,
        scope: 'other',
        secretHash,
        expiresAt: new Date(Date.now() + 60_000),
      },
    })
    expect((await read(secret)).status).toBe(403)
    await prismaAuth.resultsToken.update({
      where: { id: stored.id },
      data: { scope: 'results:read', rateWindow: new Date(Math.floor(Date.now() / 60_000) * 60_000), rateCount: 59 },
    })
    const responses = await Promise.all([read(secret), read(secret), read(secret)])
    expect(responses.map(({ status }) => status).sort()).toEqual([200, 429, 429])
    expect(Number(responses.find(({ status }) => status === 429)?.headers.get('Retry-After'))).toBeGreaterThan(0)
    await prismaAuth.resultsToken.update({ where: { id: stored.id }, data: { expiresAt: new Date(0) } })
    expect((await read(secret)).status).toBe(401)
  })
})
