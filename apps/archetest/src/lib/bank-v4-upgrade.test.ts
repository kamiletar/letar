// @vitest-environment node
import { bankV4Replacements, matchesActiveBankV4 } from '@/app/[locale]/_data/bank-v4/registry'
import { schema } from '@/generated/schema'
import { parsePostgresUrl } from '@letar/pg-url'
import { ZenStackClient } from '@zenstackhq/orm'
import { PostgresDialect } from 'kysely'
import { Pool } from 'pg'
import { afterAll, describe, expect, it } from 'vitest'
import { applyBankV4, loadBankV3Rows, planBankV4 } from '../../scripts/bank-v4-upgrade'

describe('план перехода банка', () => {
  const original = loadBankV3Rows()

  it('даёт одинаковую активную выборку для пустой и заполненной базы', () => {
    const clean = planBankV4(original, [], 'upgrade')
    const fromV3 = planBankV4(original, original, 'upgrade')
    expect(clean.activeCount).toBe(original.length)
    expect(matchesActiveBankV4(clean.insert.filter(({ active }) => active))).toBe(true)
    expect(matchesActiveBankV4(original)).toBe(false)
    expect(fromV3.activeCount).toBe(clean.activeCount)
    const upgraded = new Map(original.map((row) => [row.id, row]))
    for (const row of [...fromV3.insert, ...fromV3.update]) { upgraded.set(row.id, row) }
    expect(upgraded).toEqual(new Map(clean.insert.map((row) => [row.id, row])))
    expect(planBankV4(original, [...upgraded.values()], 'upgrade')).toEqual({
      insert: [],
      update: [],
      activeCount: original.length,
    })
  })

  it('останавливается до записи при изменённой позиции или ключе', () => {
    expect(() => planBankV4(original, [{ ...original[0], sortOrder: 1 }, ...original.slice(1)], 'upgrade'))
      .toThrow(/расходится/)
    expect(() => planBankV4(original, [{ ...original[0], options: '[]' }, ...original.slice(1)], 'upgrade'))
      .toThrow(/расходится/)
  })
})

const databaseUrl = process.env.ARCHETEST_BANK_DATABASE_URL

describe.skipIf(!databaseUrl)('переход банка на одноразовом PostgreSQL', () => {
  let pool: Pool | undefined
  afterAll(() => pool?.end())

  it('применяется один раз, откатывается целиком при сбое и сохраняет ссылки при возврате', async () => {
    pool = new Pool(parsePostgresUrl(databaseUrl!))
    const db = new ZenStackClient(schema, { dialect: new PostgresDialect({ pool }) as never })
    expect(await db.quizQuestion.count()).toBe(0)
    const original = loadBankV3Rows()
    expect(await applyBankV4(db, 'upgrade', true)).toMatchObject({ insert: original.length + 27, update: 0 })
    expect(await db.quizQuestion.count()).toBe(0)
    for (let start = 0; start < original.length; start += 100) {
      await db.quizQuestion.createMany({ data: original.slice(start, start + 100) })
    }

    const pair = bankV4Replacements[0]
    const user = await db.user.create({ data: { email: 'bank-rehearsal@example.test' } })
    const session = await db.quizSession.create({
      data: {
        userId: user.id,
        seed: 17,
        questionBankVersion: 3,
        completedAt: new Date(),
        scores: '{}',
        answers: { create: [{ questionIndex: 0, selectedOption: 0, questionId: pair.originalId }] },
        skippedQuestions: { create: [{ questionId: bankV4Replacements[1].originalId }] },
      },
    })
    const expected = await applyBankV4(db, 'upgrade', true)
    await expect(applyBankV4(db, 'upgrade', false, true)).rejects.toThrow(/явным режимом/)
    expect(expected).toMatchObject({ insert: 27, update: 27, activeCount: original.length })
    await db
      .$executeRaw`ALTER TABLE "QuizQuestion" ADD CONSTRAINT bank_upgrade_test_failure CHECK ("active" OR "sortOrder" <> 128)`
    await expect(applyBankV4(db, 'upgrade')).rejects.toThrow()
    expect(await db.quizQuestion.count()).toBe(original.length)
    expect(await db.quizQuestion.count({ where: { active: true } })).toBe(original.length)
    await db.$executeRaw`ALTER TABLE "QuizQuestion" DROP CONSTRAINT bank_upgrade_test_failure`

    const results = await Promise.all([applyBankV4(db, 'upgrade'), applyBankV4(db, 'upgrade')])
    expect(results.map(({ insert }) => insert).sort((a, b) => a - b)).toEqual([0, expected.insert])
    expect(await applyBankV4(db, 'upgrade')).toMatchObject({ insert: 0, update: 0 })
    expect(await db.quizQuestion.count({ where: { active: true } })).toBe(original.length)
    const newer = await db.quizSession.create({
      data: {
        userId: user.id,
        seed: 18,
        completedAt: new Date(),
        questionBankVersion: 4,
        answers: { create: [{ questionIndex: 0, selectedOption: 0, questionId: pair.newId }] },
      },
    })

    expect(await applyBankV4(db, 'rollback')).toMatchObject({ insert: 0, update: 54 })
    expect(await db.quizQuestion.findUnique({ where: { id: pair.newId } })).toMatchObject({ active: false })
    expect(await db.quizQuestion.findUnique({ where: { id: pair.originalId } })).toMatchObject({ active: true })
    expect(await db.quizAnswer.findFirst({ where: { sessionId: newer.id } })).toMatchObject({ questionId: pair.newId })
    expect(await db.quizAnswer.findFirst({ where: { sessionId: session.id } })).toMatchObject({
      questionId: pair.originalId,
    })
    expect(await db.quizSkippedQuestion.findFirst({ where: { sessionId: session.id } }))
      .toMatchObject({ questionId: bankV4Replacements[1].originalId })
    expect(await db.quizSession.findUnique({ where: { id: session.id } })).toMatchObject({ scores: '{}' })
    expect(await applyBankV4(db, 'upgrade')).toMatchObject({ insert: 0, update: 54 })
  })
})
