import { betterAuth } from 'better-auth'
import { memoryAdapter, type MemoryDB } from 'better-auth/adapters/memory'
import { execFile } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { promisify } from 'node:util'
import { Pool } from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { emailSignIn, type EmailSignInOptions } from './plugin'
import { createPostgresEmailSignInStore, EMAIL_SIGN_IN_POSTGRES_DDL } from './postgres'
import type { EmailSignInChallenge, EmailSignInProof } from './store'

const databaseURL = process.env.LETAR_EMAIL_AUTH_TEST_DATABASE_URL
const ORIGIN = 'https://auth.example.test'
const API_URL = `${ORIGIN}/api/auth`
const now = 1_000_000

function parameterize(template: TemplateStringsArray): string {
  return template.reduce((query, part, index) => index ? `${query}$${index}${part}` : part, '')
}

function postgresClient(pool: Pool) {
  return {
    async $queryRaw<T>(template: TemplateStringsArray, ...values: unknown[]): Promise<T> {
      const { rows } = await pool.query(parameterize(template), values)
      return rows as T
    },
    async $executeRaw(template: TemplateStringsArray, ...values: unknown[]): Promise<number> {
      const { rowCount } = await pool.query(parameterize(template), values)
      return rowCount ?? 0
    },
  }
}

function challenge(id: string): EmailSignInChallenge {
  return {
    id,
    recipient: 'account@example.test',
    callbackURL: `${ORIGIN}/account`,
    rateKey: 'fixture-rate',
    codeProof: `code-${id}`,
    linkProof: `link-${id}`,
    expiresAt: now + 600_000,
  }
}

function acceptCode(browserKey: string, record: EmailSignInChallenge): EmailSignInProof {
  return { kind: 'code', browserKey, proof: record.codeProof, maxAttempts: 5 }
}

function acceptLink(record: EmailSignInChallenge): EmailSignInProof {
  return { kind: 'link', challengeId: record.id, proof: record.linkProof }
}

describe.skipIf(!databaseURL)('вход по письму на PostgreSQL', () => {
  const schema = `lt165_${randomBytes(12).toString('hex')}`
  const admin = new Pool({ connectionString: databaseURL })
  const first = new Pool({ connectionString: databaseURL, options: `-c search_path=${schema}` })
  const second = new Pool({ connectionString: databaseURL, options: `-c search_path=${schema}` })
  const store = createPostgresEmailSignInStore(postgresClient(first))
  const parallel = createPostgresEmailSignInStore(postgresClient(second))

  beforeAll(async () => {
    // Имя схемы генерируется локально и состоит только из букв, цифр и подчёркивания.
    await admin.query(`CREATE SCHEMA ${schema}`)
    for (const statement of EMAIL_SIGN_IN_POSTGRES_DDL) {
      await first.query(statement)
    }
  })

  afterAll(async () => {
    await Promise.all([first.end(), second.end()])
    try {
      await admin.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`)
    } finally {
      await admin.end()
    }
  })

  it('выдаёт одно разрешение на повторную отправку между двумя соединениями', async () => {
    const firstWindow = await Promise.all([
      store.claimDelivery('recipient-rate', now, now + 60_000),
      parallel.claimDelivery('recipient-rate', now, now + 60_000),
    ])
    expect(firstWindow.filter(Boolean)).toHaveLength(1)
    expect(await parallel.claimDelivery('recipient-rate', now + 30_000, now + 90_000)).toBe(false)
    expect(await parallel.claimDelivery('recipient-rate', now + 60_000, now + 120_000)).toBe(true)
  })

  it('потребляет запрос только одним способом при конкурентных ссылке и коде', async () => {
    const current = challenge('one-winner')
    await store.reserve('race-browser', current, now)
    await store.settle('race-browser', current.id, true, now)
    // Два дочерних процесса получают независимые PostgreSQL-соединения. SQL продолжает
    // строить штатный адаптер, в процесс передаются только строка и параметры запроса.
    const run = promisify(execFile)
    const pids = new Set<number>()
    const worker = createPostgresEmailSignInStore({
      ...postgresClient(first),
      async $queryRaw<T>(template: TemplateStringsArray, ...values: unknown[]): Promise<T> {
        const { stdout } = await run(process.execPath, [
          '-e',
          `
            const { Client } = require('pg')
            const client = new Client({
              connectionString: process.env.LETAR_EMAIL_AUTH_TEST_DATABASE_URL,
              options: process.env.PGOPTIONS,
            })
            ;(async () => {
              await client.connect()
              try {
                const { rows } = await client.query(process.argv[1], JSON.parse(process.argv[2]))
                process.stdout.write(JSON.stringify({ rows, pid: process.pid }))
              } finally {
                await client.end()
              }
            })().catch((error) => { console.error(error); process.exitCode = 1 })
          `,
          parameterize(template),
          JSON.stringify(values),
        ], { env: { ...process.env, PGOPTIONS: `-c search_path=${schema}` } })
        const result = JSON.parse(stdout) as { rows: T; pid: number }
        pids.add(result.pid)
        return result.rows
      },
    })
    const outcomes = await Promise.all([
      worker.redeem(acceptCode('race-browser', current), now),
      worker.redeem(acceptLink(current), now),
    ])
    expect(pids.size).toBe(2)
    expect(outcomes.map((outcome) => outcome.status).sort()).toEqual(['accepted', 'invalid'])
  })

  it('сохраняет старое письмо при неудачной доставке и заменяет после успешной', async () => {
    const old = challenge('superseded')
    const failed = challenge('failed-delivery')
    const next = challenge('successful-delivery')
    await store.reserve('replace-browser', old, now)
    await store.settle('replace-browser', old.id, true, now)
    await parallel.reserve('replace-browser', failed, now, old.id)
    await parallel.settle('replace-browser', failed.id, false, now)
    expect(await store.getCurrent('replace-browser')).toEqual(old)
    expect(await store.redeem(acceptLink(failed), now)).toEqual({ status: 'invalid' })
    await parallel.reserve('replace-browser', next, now, old.id)
    await parallel.settle('replace-browser', next.id, true, now)
    expect(await store.redeem(acceptLink(old), now)).toEqual({ status: 'invalid' })
    expect(await store.redeem(acceptCode('replace-browser', old), now)).toEqual({ status: 'invalid' })
    expect((await store.redeem(acceptCode('replace-browser', next), now)).status).toBe('accepted')
  })

  it('отбрасывает отложенное подтверждение доставки после использования текущего письма', async () => {
    const old = challenge('used-before-delivery')
    const next = challenge('late-delivery')
    await store.reserve('late-browser', old, now)
    await store.settle('late-browser', old.id, true, now)
    await parallel.reserve('late-browser', next, now, old.id)
    expect((await store.redeem(acceptLink(old), now)).status).toBe('accepted')
    expect(await parallel.settle('late-browser', next.id, true, now)).toBe(false)
    expect(await store.redeem(acceptLink(next), now)).toEqual({ status: 'invalid' })
  })

  it('считает ошибки кода между соединениями, блокирует шестую попытку и проверяет срок ссылки', async () => {
    const record = challenge('attempts')
    await store.reserve('attempts-browser', record, now)
    await store.settle('attempts-browser', record.id, true, now)
    const wrong: EmailSignInProof = { kind: 'code', browserKey: 'attempts-browser', proof: 'wrong', maxAttempts: 5 }
    const outcomes = await Promise.all(
      Array.from({ length: 5 }, (_, index) => (index % 2 ? store : parallel).redeem(wrong, now)),
    )
    expect(outcomes.map((outcome) => outcome.status)).toEqual(Array(5).fill('invalid'))
    expect(await store.redeem(acceptCode('attempts-browser', record), now)).toEqual({ status: 'attempts' })
    expect(await store.redeem(acceptLink(record), record.expiresAt)).toEqual({ status: 'expired' })
  })

  const recipient = 'verified@example.test'
  interface DeliveredMail {
    to: string
    code: string
    verificationUrl: string
  }

  function authFixture(
    sendEmail: (mail: DeliveredMail) => Promise<{ success: boolean }>,
    userEmail = recipient,
    resolveContinuation?: EmailSignInOptions['resolveContinuation'],
  ) {
    const timestamp = new Date()
    const db: MemoryDB = {
      user: [{
        id: 'verified-user',
        name: 'Fixture',
        email: userEmail,
        emailVerified: true,
        createdAt: timestamp,
        updatedAt: timestamp,
      }],
      account: [],
      session: [],
      verification: [],
    }
    const auth = betterAuth({
      baseURL: ORIGIN,
      secret: 'test-fixture-secret-8a28b72b-18bb-4dcc-ba68-1a48e84f3039',
      database: memoryAdapter(db),
      rateLimit: { enabled: false },
      plugins: [emailSignIn({
        store,
        confirmationPath: '/sign-in/confirm',
        resolveRecipient: async (email) => email === 'alias@example.test' ? recipient : email,
        resolveContinuation,
        sendEmail,
      })],
    })
    return { auth, db }
  }

  function post(endpoint: string, body: unknown, cookie?: string) {
    return new Request(`${API_URL}/email-sign-in/${endpoint}`, {
      method: 'POST',
      headers: {
        origin: ORIGIN,
        'Content-Type': 'application/json',
        ...(cookie ? { cookie } : {}),
      },
      body: JSON.stringify(body),
    })
  }

  function getCookie(response: Response, name: string): string | undefined {
    return response.headers.getSetCookie().find((cookie) => cookie.includes(name))?.split(';', 1)[0]
  }

  it('проходит через реальные endpoint, отправляет одно письмо и создаёт сессию Better Auth в браузере', async () => {
    const { auth, db } = authFixture(async (mail) => {
      sent.push(mail)
      return { success: true }
    })
    const sent: DeliveredMail[] = []
    const start = await auth.handler(post('start', { email: 'alias@example.test', callbackURL: '/account?tab=lots' }))
    expect(start.status).toBe(200)
    const browser = getCookie(start, 'letar_email_sign_in')
    expect(browser).toBeTruthy()
    expect(sent).toHaveLength(1)
    expect(sent[0].to).toBe(recipient)
    expect(sent[0].code).toMatch(/^\d{6}$/)
    const link = new URL(sent[0].verificationUrl)
    expect(link.pathname).toBe('/sign-in/confirm')
    expect(link.search).toBe('')
    const token = Object.fromEntries(new URLSearchParams(link.hash.slice(1)))

    const aliasCooldown = await auth.handler(post('start', { email: recipient }))
    expect(aliasCooldown.status).toBe(429)
    expect(aliasCooldown.headers.get('retry-after')).toBe('60')
    const codeElsewhere = await auth.handler(post('complete', { code: sent[0].code }))
    expect(codeElsewhere.status).toBe(400)
    // GET не создаёт сессию даже при прямом вызове серверного маршрута.
    const unexpectedGet = await auth.handler(new Request(`${API_URL}/email-sign-in/complete`))
    expect(unexpectedGet.status).toBe(404)
    expect(db.session).toHaveLength(0)
    const complete = await auth.handler(post('complete', { code: sent[0].code }, browser))
    expect(complete.status).toBe(200)
    expect(await complete.json()).toEqual({ callbackURL: `${ORIGIN}/account?tab=lots` })
    const cookie = getCookie(complete, 'session_token')
    expect(cookie).toBeTruthy()
    const session = await auth.api.getSession({ headers: new Headers({ cookie: cookie ?? '' }) })
    expect(session?.user.id).toBe('verified-user')
    const linkReplay = await auth.handler(post('complete', token))
    expect(linkReplay.status).toBe(400)
    expect(db.session).toHaveLength(1)
  })

  it('оставляет предыдущий код после сбоя повторной доставки и допускает повтор после потери ответа', async () => {
    const sent: DeliveredMail[] = []
    const email = 'retry@example.test'
    const { auth } = authFixture(async (mail) => {
      sent.push(mail)
      return { success: sent.length !== 2 }
    }, email)
    const start = await auth.handler(post('start', { email }))
    const cookie = getCookie(start, 'letar_email_sign_in')
    expect(cookie).toBeTruthy()
    await first.query('UPDATE letar_email_sign_in_rate SET retry_at = 0')
    const failed = await auth.handler(post('resend', {}, cookie))
    expect(failed.status).toBe(503)
    expect(await failed.json()).toMatchObject({ code: 'EMAIL_SIGN_IN_DELIVERY_FAILED' })
    await first.query('UPDATE letar_email_sign_in_rate SET retry_at = 0')
    const results = await Promise.all([
      auth.handler(post('resend', {}, cookie)),
      auth.handler(post('resend', {}, cookie)),
    ])
    expect(results.map(({ status }) => status).sort()).toEqual([200, 429])
    expect(sent).toHaveLength(3)
    expect(sent[0].code).not.toBe(sent[2].code)
    // Браузер продолжает использовать исходную cookie, даже если не получил новый ответ.
    const outcome = await auth.handler(post('complete', { code: sent[2].code }, cookie))
    expect(outcome.status).toBe(200)
    expect(getCookie(outcome, 'session_token')).toBeTruthy()
  })

  it.each([true, false])('разрешает только локальное продолжение, привязанное к сессии (%s)', async (local) => {
    const email = `continue-${local}@example.test`
    const sent: DeliveredMail[] = []
    const { auth, db } = authFixture(
      async (mail) => {
        sent.push(mail)
        return { success: true }
      },
      email,
      ({ callbackURL, sessionId, userId }) => {
        const destination = local ? new URL(callbackURL) : new URL('https://other.example.test')
        destination.searchParams.set('user', userId)
        destination.searchParams.set('session', sessionId)
        return destination
      },
    )
    const start = await auth.handler(post('start', { email, callbackURL: '/account' }))
    const browser = getCookie(start, 'letar_email_sign_in')
    const complete = await auth.handler(post('complete', { code: sent[0].code }, browser))
    if (local) {
      expect(complete.status).toBe(200)
      const url = new URL((await complete.json()).callbackURL)
      expect(url.pathname).toBe('/account')
      expect(url.searchParams.get('user')).toBe('verified-user')
      expect(url.searchParams.get('session')).toBe(db.session?.[0]?.id)
      expect(getCookie(complete, 'session_token')).toBeTruthy()
    } else {
      expect(complete.status).toBe(400)
      expect(getCookie(complete, 'session_token')).toBeUndefined()
      expect(db.session).toHaveLength(0)
    }
  })

  it('принимает ссылку в независимом браузере и оставляет исходный браузер без сессии', async () => {
    const sent: DeliveredMail[] = []
    const email = 'phone@example.test'
    const { auth, db } = authFixture(async (mail) => {
      sent.push(mail)
      return { success: true }
    }, email)
    const start = await auth.handler(post('start', { email }))
    const originalCookie = getCookie(start, 'letar_email_sign_in')
    const streamURL = `${API_URL}/email-sign-in/verification-stream`
    const anonymousStream = await auth.handler(new Request(streamURL))
    expect(anonymousStream.status).toBe(401)
    const stream = await auth.handler(new Request(streamURL, { headers: { cookie: originalCookie ?? '' } }))
    expect(stream.status).toBe(200)
    expect(stream.headers.get('content-type')).toContain('text/event-stream')
    const token = Object.fromEntries(new URLSearchParams(new URL(sent[0].verificationUrl).hash.slice(1)))
    const onPhone = await auth.handler(post('complete', token))
    expect(onPhone.status).toBe(200)
    expect(getCookie(onPhone, 'session_token')).toBeTruthy()
    const originalSession = await auth.api.getSession({
      headers: new Headers({ cookie: originalCookie ?? '' }),
    })
    expect(originalSession).toBeNull()
    expect(await stream.text()).toContain('data: {"verified":true}')
    const codeReplay = await auth.handler(post('complete', { code: sent[0].code }, originalCookie))
    expect(codeReplay.status).toBe(400)
    expect(db.session).toHaveLength(1)
  })

  it('даёт одинаковый ответ начала для неизвестного и известного адреса, проверяет политику при завершении', async () => {
    const sent: DeliveredMail[] = []
    const { auth, db } = authFixture(async (mail) => {
      sent.push(mail)
      return { success: true }
    }, 'known@example.test')
    const known = await auth.handler(post('start', { email: 'known@example.test' }))
    const unknown = await auth.handler(post('start', { email: 'unknown@example.test' }))
    expect(known.status).toBe(unknown.status)
    expect(await known.json()).toEqual(await unknown.json())
    const complete = await auth.handler(
      post('complete', { code: sent[1].code }, getCookie(unknown, 'letar_email_sign_in')),
    )
    expect(complete.status).toBe(400)
    expect(await complete.json()).toMatchObject({ code: 'EMAIL_SIGN_IN_INVALID' })
    expect(db.session).toHaveLength(0)
  })
})
