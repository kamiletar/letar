import { Client } from 'pg'

const connectionString = process.env.ARCHETEST_REPORT_DATABASE_URL
if (!connectionString) { throw new Error('Укажите ARCHETEST_REPORT_DATABASE_URL для локальной базы серии') }
const url = new URL(connectionString)
if (
  url.protocol !== 'postgresql:' || !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  || !/^\/archetest_[a-z_]+_check$/.test(url.pathname)
) {
  throw new Error('Фикстура предназначена для отдельной локальной БД archetest_*_check')
}

const db = new Client({ connectionString })
const owner = 'e2e-report-owner'
const used = new Set()
await db.connect()
try {
  await db.query('BEGIN')
  const { rows: questions } = await db.query(
    'SELECT id, options FROM "QuizQuestion" WHERE active ORDER BY "sortOrder", id',
  )
  if (questions.length !== 2209) { throw new Error('Для фикстуры нужен банк 4 с 2209 активными вопросами') }
  const bank = questions.map(({ id, options }) => ({ id, options: JSON.parse(options) }))
  function select(code, count, high) {
    const answers = []
    for (const question of bank) {
      if (used.has(question.id)) { continue }
      const weights = question.options.map(({ scoring }) => scoring[code] ?? 0)
      if (Math.max(...weights) <= Math.min(...weights)) { continue }
      const selected = high ? Math.max(...weights) : Math.min(...weights)
      used.add(question.id)
      answers.push({ questionId: question.id, selectedOption: weights.indexOf(selected) })
      if (answers.length === count) { return answers }
    }
    throw new Error(`В банке мало вопросов для шкалы ${code}`)
  }

  const first = [
    ...select('PAR', 10, false),
    ...['HUM', 'KAN', 'FAI', 'MAC', 'NAR', 'ANT', 'SAD', 'MAS'].flatMap((code) => select(code, 2, true)),
  ]
  const batches = [first, select('PAR', 8, true), select('PAR', 7, true)]
  await db.query(
    `INSERT INTO "User" (id, name, email, "emailVerified", "updatedAt", "disclaimerAccepted", "scoringNoticeVersion")
     VALUES ($1, 'Report Fixture', $2, TRUE, now(), TRUE, 2)
     ON CONFLICT (id) DO NOTHING`,
    [owner, `${owner}@archetest.test`],
  )
  for (const [batchIndex, answers] of batches.entries()) {
    const id = `${owner}-batch-${batchIndex + 1}`
    const date = new Date(Date.UTC(2026, 11, 1 + batchIndex, 12))
    await db.query(
      `INSERT INTO "QuizSession"
       (id, "userId", seed, "answeredCount", "questionBankVersion", locale, "completedAt", "createdAt")
       VALUES ($1, $2, $3, $4, 4, 'ru', $5, $5) ON CONFLICT (id) DO NOTHING`,
      [id, owner, 2026100 + batchIndex, answers.length, date],
    )
    for (const [index, { questionId, selectedOption }] of answers.entries()) {
      await db.query(
        `INSERT INTO "QuizAnswer" (id, "sessionId", "questionIndex", "questionId", "selectedOption", "createdAt")
         VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (id) DO NOTHING`,
        [`${id}-${index}`, id, index, questionId, selectedOption, date],
      )
    }
  }
  await db.query('COMMIT')
  console.log(`Локальная фикстура отчёта: ${batches.length} порции, ${used.size} ответов.`)
} catch (error) {
  await db.query('ROLLBACK')
  throw error
} finally {
  await db.end()
}
