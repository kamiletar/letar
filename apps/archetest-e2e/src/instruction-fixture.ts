import { expect, type Page, test as base } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { signInReportFixture } from './report-fixture'

const demo = process.env['ARCHETEST_DEMO_CAPTURE'] === '1'
export const ILIA = demo ? 'Илья' : 'Илья Александрович Светлов-Тихомиров у северного маяка'
export const MIRA = demo ? 'Мира' : 'Mira Alexandra Northumberland of the Northern Lighthouse'

// AT-181, docs/silence-examples.md. Номера начинаются с 1, варианты с 0.
const sortOrders = [
  ...Array.from({ length: 32 }, (_, i) => i + 1),
  1956,
  1962,
  1964,
  1965,
  1966,
  1967,
  2204,
  2205,
  2206,
  2207,
  2208,
].map((number) => number - 1)
const iliaOptions = '31211312133112212333132123122313' + '333031' + '11111'
const miraOptions = '13211312111110232133312123122133' + '333121' + '11111'

export const test = base.extend<{ pair: { ilia: Page; mira: Page } }>({
  pair: async ({ browser, page, baseURL }, runTest, testInfo) => {
    const connectionString = process.env['DATABASE_URL']
    const dbUrl = connectionString ? URL.parse(connectionString) : null
    if (
      process.env['ARCHETEST_CONTACTS_DB_TEST'] !== '1' || baseURL !== 'http://localhost:3012'
      || !process.env['DEV_SESSION_TOKEN'] || !dbUrl || !['postgres:', 'postgresql:'].includes(dbUrl.protocol)
      || !['localhost', '127.0.0.1'].includes(dbUrl.hostname)
      || !/^\/[\w-]*test[\w-]*$/i.test(dbUrl.pathname) || dbUrl.search || dbUrl.hash
    ) {
      testInfo.skip(true, 'Нужен Archetest на localhost:3012 и выделенная локальная тестовая БД')
      return
    }
    const { Client } = await import('pg')
    const db = new Client({ connectionString, connectionTimeoutMillis: 5000 })
    const id = randomUUID()
    const emails = ['ilia', 'mira'].map((name) => 'at187-' + id + '-' + name + '@archetest.test')
    const guest = await browser.newContext({ baseURL, locale: 'en-US' })
    try {
      await db.connect().catch(() => {
        throw new Error('Не удалось подключиться к тестовой БД Archetest')
      })
      try {
        const mira = await guest.newPage()
        for (
          const [i, person] of [
            { page, name: ILIA, locale: 'ru', options: iliaOptions },
            { page: mira, name: MIRA, locale: 'en', options: miraOptions },
          ].entries()
        ) {
          expect(person.options).toHaveLength(sortOrders.length)
          const email = emails[i]
          await signInReportFixture(person.page, baseURL, email)
          const [user, session] = await Promise.all([
            db.query('UPDATE "User" SET name=$1 WHERE email=$2', [person.name, email]),
            db.query(
              `INSERT INTO "QuizSession" (id, "userId", seed, "answeredCount", "questionBankVersion", locale, "completedAt")
                 SELECT $1, id, 187, $2, 4, $3, now() FROM "User" WHERE email=$4`,
              [id + '-' + person.locale, sortOrders.length, person.locale, email],
            ),
          ])
          expect(user.rowCount).toBe(1)
          expect(session.rowCount).toBe(1)
          const answers = await db.query(
            `INSERT INTO "QuizAnswer" (id, "sessionId", "questionIndex", "questionId", "selectedOption")
               SELECT $1 || '-' || given.idx, $1, given.idx - 1, question.id, given.option
               FROM unnest($2::int[], $3::int[]) WITH ORDINALITY AS given(sort, option, idx)
               JOIN "QuizQuestion" question ON question."sortOrder" = given.sort AND question.active`,
            [id + '-' + person.locale, sortOrders, [...person.options].map(Number)],
          )
          expect(answers.rowCount, 'Активные вопросы банка 4 из AT-181').toBe(sortOrders.length)
        }
        // Та же пустая анкета, которую создаёт принятие обмена профилями.
        const sheet = { traits: [], answers: Array<null>(11).fill(null), guesses: null }
        const person = { sheet, ready: true, agreed: false, review: null }
        const state = JSON.stringify({
          kind: 'friends',
          code: '187001',
          a: person,
          b: person,
          plan: null,
          friend: 'live',
        })
        const contact = await db.query(
          `INSERT INTO "TogetherRoom" (id, "hostId", "guestId", state, "expiresAt")
             SELECT $1, a.id, b.id, $2, now() + interval '1 day'
             FROM "User" a, "User" b WHERE a.email=$3 AND b.email=$4`,
          [id, state, ...emails],
        )
        expect(contact.rowCount).toBe(1)
        await runTest({ ilia: page, mira })
      } finally {
        // Удаление двух собственных учёток каскадно очищает ответы, сессии и связь.
        await db.query('DELETE FROM "User" WHERE email = ANY($1::text[])', [emails])
          .catch(() => {
            throw new Error('Не удалось удалить синтетическую пару AT-187')
          })
      }
    } finally {
      await Promise.all([db.end(), guest.close()])
    }
  },
})
