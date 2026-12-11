import type { APIResponse, Page } from '@playwright/test'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { Pool } from 'pg'
import { expect, test } from './fixtures/base-test'

const hub = process.env.BASE_URL || 'http://localhost:3414'
const mailhog = process.env.AUTH_HUB_E2E_MAILHOG_URL || 'http://localhost:19080'
const databaseUrl = process.env.AUTH_HUB_E2E_DATABASE_URL
const archetest = process.env.AUTH_HUB_E2E_ARCHETEST_URL
const archetestClientId = 'ah013-archetest'
const archetestClientSecret = process.env.AUTH_HUB_E2E_ARCHETEST_SECRET

test.use({ trace: 'off', screenshot: 'off', video: 'off', storageState: undefined })

function requireLocal(value: string) {
  if (!['localhost', '127.0.0.1', '[::1]'].includes(new URL(value).hostname)) {
    throw new Error('Контракт почтового входа запускается только в локальном изолированном окружении')
  }
}

async function readLetter(recipient: string) {
  type MimePart = { Body?: string; Headers?: Record<string, string[]> }
  type Message = { MIME?: { Parts?: MimePart[] } }
  let letter = ''
  await expect.poll(async () => {
    const query = new URLSearchParams({ kind: 'to', query: recipient })
    const response = await fetch(`${mailhog}/api/v2/search?${query}`)
    if (response.ok) {
      const { items } = await response.json() as { items?: Message[] }
      const part = items?.[0]?.MIME?.Parts?.[0]
      const body = part?.Body ?? ''
      const encoding = part?.Headers?.['Content-Transfer-Encoding']?.[0]
      if (encoding === 'base64') {
        letter = Buffer.from(body, 'base64').toString('utf8')
      } else if (encoding === 'quoted-printable') {
        // MailHog возвращает MIME-часть без декодирования транспортного формата.
        letter = body.replace(/=\r?\n/g, '')
          .replace(/=([A-Fa-f0-9]{2})/g, (_, hex: string) => String.fromCharCode(Number.parseInt(hex, 16)))
      } else {
        letter = body
      }
    }
    return Boolean(letter)
  }).toBe(true)
  const code = letter.match(/\b\d{6}\b/)?.[0]
  const link = letter.match(/https?:\/\/[^\s]+\/sign-in\/confirm#challengeId=[\w-]+&token=[\w-]+/)?.[0]
  if (!code || !link) {
    throw new Error('В тестовом письме должны быть оба способа входа')
  }
  return { code, link }
}

async function openEmailForm(page: Page) {
  const emailField = page.getByRole('textbox', { name: 'Почта' })
  await expect(async () => {
    if (!await emailField.isVisible()) {
      await page.getByRole('button', { name: 'Продолжить с почтой' }).click()
    }
    await expect(emailField).toBeVisible({ timeout: 1_000 })
  }).toPass({ timeout: 25_000 })
  return emailField
}

async function sendLetter(page: Page, email: string) {
  const emailField = await openEmailForm(page)
  await emailField.fill(email)
  await page.getByRole('button', { name: 'Получить письмо' }).click()
  await expect(page.getByText('Введите код из письма', { exact: true })).toBeVisible()
}

async function oidcDestination(response: APIResponse) {
  const location = response.headers().location ?? (await response.json() as { url: string }).url
  return new URL(location, hub)
}

async function registerClient(pool: Pool, id: string, redirect: string, secret?: string) {
  await pool.query(
    `INSERT INTO "oauthApplication"
    (id, "clientId", "clientSecret", name, "redirectUrls", "redirectUris", "skipConsent", "updatedAt")
    VALUES ($1, $1, $2, $1, $3, ARRAY[$3]::text[], true, now())
    ON CONFLICT ("clientId") DO UPDATE SET "clientSecret" = EXCLUDED."clientSecret",
      "redirectUrls" = EXCLUDED."redirectUrls", "redirectUris" = EXCLUDED."redirectUris"`,
    [
      id,
      secret ? createHash('sha256').update(secret).digest('base64url') : null,
      redirect,
    ],
  )
  if (!secret) {
    await pool.query('UPDATE "oauthApplication" SET "tokenEndpointAuthMethod" = $1 WHERE "clientId" = $2', ['none', id])
  }
}

test.describe('Общий вход по письму в Ключнице', () => {
  test.skip(process.env.AUTH_HUB_EMAIL_SIGN_IN_E2E !== '1', 'Требуются изолированные PostgreSQL и MailHog')
  test.describe.configure({ timeout: 90_000 })
  let pool: Pool

  test.beforeAll(() => {
    if (!databaseUrl) {
      throw new Error('Задайте AUTH_HUB_E2E_DATABASE_URL для изолированной БД')
    }
    for (const origin of [hub, mailhog, databaseUrl, ...(archetest ? [archetest] : [])]) {
      requireLocal(origin)
    }
    pool = new Pool({ connectionString: databaseUrl })
  })

  test.afterAll(async () => {
    await pool?.end()
  })

  async function allowConsent(page: Page, destination: string) {
    await page.waitForURL((url) =>
      (url.origin + url.pathname).startsWith(destination)
      || url.pathname === '/oauth/consent'
    )
    const consent = page.getByRole('button', { name: /^Продолжить как / })
    if (new URL(page.url()).pathname === '/oauth/consent') {
      await consent.click()
    }
  }

  test('код по дополнительному адресу продолжает исходный OIDC state и PKCE', async ({ request }) => {
    const userId = randomUUID()
    const email = `${userId}@example.test`
    const alias = `alias-${email}`
    await pool.query(
      'INSERT INTO "User" (id, email, name, "emailVerified", "updatedAt") VALUES ($1, $2, $1, true, now())',
      [userId, email],
    )
    await pool.query('INSERT INTO "UserEmail" (id, "userId", email, verified) VALUES ($1, $2, $3, true)', [
      randomUUID(),
      userId,
      alias,
    ])

    const client = `ah013-${userId}`
    const redirect = 'http://localhost:3478/callback'
    await registerClient(pool, client, redirect)
    const verifier = randomBytes(40).toString('base64url')
    const state = randomUUID()
    const challenge = createHash('sha256').update(verifier).digest('base64url')
    const params = new URLSearchParams({
      client_id: client,
      redirect_uri: redirect,
      response_type: 'code',
      scope: 'openid email',
      prompt: 'login',
      state,
      code_challenge: challenge,
      code_challenge_method: 'S256',
    })
    const getOptions = { maxRedirects: 0, timeout: 30_000 }
    const postOptions = { ...getOptions, headers: { Origin: hub } }
    const login = await oidcDestination(await request.get(`${hub}/api/auth/oauth2/authorize?${params}`, getOptions))
    expect(login.pathname).toBe('/sign-in')
    const start = await request.post(`${hub}/api/auth/email-sign-in/start`, {
      ...postOptions,
      data: { email: alias, callbackURL: `/auth/email-sign-in/continue${login.search}` },
    })
    expect(start.status()).toBe(200)
    const complete = await request.post(`${hub}/api/auth/email-sign-in/complete`, {
      ...postOptions,
      data: { code: (await readLetter(email)).code },
    })
    expect(complete.status()).toBe(200)
    const { callbackURL } = await complete.json() as { callbackURL: string }
    const continued = await oidcDestination(await request.get(callbackURL, getOptions))
    expect(continued.searchParams.get('state')).toBe(state)
    expect(continued.searchParams.get('code_challenge')).toBe(challenge)
    let callback = await oidcDestination(await request.get(continued.toString(), getOptions))
    if (callback.pathname === '/oauth/consent') {
      callback = await oidcDestination(
        await request.post(`${hub}/api/auth/oauth2/consent`, {
          ...postOptions,
          data: { accept: true, oauth_query: callback.search.slice(1) },
        }),
      )
    }
    expect(callback.origin + callback.pathname).toBe(redirect)
    expect(callback.searchParams.get('state')).toBe(state)
    const token = await fetch(`${hub}/api/auth/oauth2/token`, {
      method: 'POST',
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: client,
        redirect_uri: redirect,
        code: callback.searchParams.get('code') ?? '',
        code_verifier: verifier,
      }),
    })
    expect(token.status).toBe(200)
    const { access_token } = await token.json()
    const userInfo = await fetch(`${hub}/api/auth/oauth2/userinfo`, {
      headers: { Authorization: `Bearer ${access_token}` },
    })
    expect(await userInfo.json()).toMatchObject({ sub: userId, email })
    expect((await pool.query('SELECT id FROM "User" WHERE email = $1', [alias])).rowCount).toBe(0)
  })

  test('ссылка создаёт свою OIDC-сессию в Архетесте и обновляет его соседнюю вкладку', async ({ page, context }) => {
    test.skip(!archetest || !archetestClientSecret, 'Для браузерной проверки запустите локальный Архетест')
    if (!archetest || !archetestClientSecret) { return }
    await registerClient(
      pool,
      archetestClientId,
      `${archetest}/api/auth/callback/letar-auth`,
      archetestClientSecret,
    )
    const email = `archetype-${randomUUID()}@example.test`
    const sibling = await context.newPage()
    const destination = `${archetest}/en/for-professionals`
    await sibling.goto(destination, { waitUntil: 'domcontentloaded' })
    await expect(sibling.getByRole('button', { name: 'Войти', exact: true })).toBeVisible()
    await page.goto(`${archetest}/sign-in?${new URLSearchParams({ callbackURL: '/en/for-professionals' })}`, {
      waitUntil: 'domcontentloaded',
    })
    await expect(page).toHaveURL(new RegExp(`^${hub}/sign-in`), { timeout: 25_000 })
    await sendLetter(page, email)
    const linkTab = await context.newPage()
    await linkTab.goto((await readLetter(email)).link, { waitUntil: 'domcontentloaded' })
    expect(await (await linkTab.request.get(`${hub}/api/auth/get-session`)).json()).toBeNull()
    const browserVerification = context.request.get(`${hub}/api/auth/email-sign-in/verification-stream`, {
      timeout: 45_000,
    })
    await linkTab.getByRole('button', { name: 'Подтвердить вход' }).click()
    await allowConsent(linkTab, destination)
    await expect(linkTab).toHaveURL(destination, { timeout: 25_000 })
    const session = await linkTab.request.get(`${archetest}/api/auth/get-session?disableCookieCache=true`)
    expect(await session.json()).toMatchObject({ user: { email } })
    await expect(sibling.getByRole('button', { name: 'Войти', exact: true })).toHaveCount(0)
    expect(await (await browserVerification).text()).toContain('data: {"verified":true}')
  })

  test('ранее выданная ссылка остаётся действительной, отправка старым методом выключена', async ({ page }) => {
    const email = `legacy-${randomUUID()}@example.test`
    const token = randomBytes(24).toString('base64url')
    const now = new Date()
    await pool.query(
      'INSERT INTO "Verification" (id, identifier, value, "expiresAt", "updatedAt") VALUES ($1,$2,$3,$4,$5)',
      [
        randomUUID(),
        `magic-link:${token}`,
        JSON.stringify({ type: 'magic-link', email }),
        new Date(now.getTime() + 900_000),
        now,
      ],
    )
    const query = new URLSearchParams({ token, callbackURL: `${hub}/profile` })
    await page.goto(`${hub}/api/auth/magic-link/verify?${query}`, { waitUntil: 'domcontentloaded' })
    await expect(page.getByText(email, { exact: true })).toBeVisible()
    const start = await page.request.post(`${hub}/api/auth/sign-in/magic-link`, { data: { email } })
    expect(start.status()).toBe(404)
  })

  test('пароль и ключ доступа создают сессию', async ({ page, context, browserName }) => {
    test.skip(
      browserName !== 'chromium' || process.env.AUTH_HUB_E2E_PASSKEY !== '1',
      'Требуется локальная настройка WebAuthn',
    )
    const email = `credential-${randomUUID()}@example.test`
    const password = randomBytes(24).toString('base64url')
    const options = { headers: { Origin: hub }, timeout: 30_000 }
    const signup = await page.request.post(`${hub}/api/auth/sign-up/email`, {
      ...options,
      data: { name: 'Auth regression', email, password },
    })
    expect(signup.ok()).toBe(true)
    // Проверяем действующий пароль подтверждённого аккаунта и в production-сборке.
    await pool.query('UPDATE "User" SET "emailVerified" = true WHERE email = $1', [email])
    expect((await page.request.post(`${hub}/api/auth/sign-out`, options)).ok()).toBe(true)
    const passwordSession = await page.request.post(`${hub}/api/auth/sign-in/email`, {
      ...options,
      data: { email, password },
    })
    expect(passwordSession.ok()).toBe(true)

    const cdp = await context.newCDPSession(page)
    await cdp.send('WebAuthn.enable')
    await cdp.send('WebAuthn.addVirtualAuthenticator', {
      options: {
        protocol: 'ctap2',
        transport: 'internal',
        hasResidentKey: true,
        hasUserVerification: true,
        isUserVerified: true,
        automaticPresenceSimulation: true,
      },
    })
    await page.goto(`${hub}/api/auth/get-session`, { waitUntil: 'domcontentloaded' })
    const registration = await page.request.post(`${hub}/api/passkey/register-options`, options)
    expect(registration.ok()).toBe(true)
    const attestation = await page.evaluate(async (data: PublicKeyCredentialCreationOptionsJSON) => {
      const publicKey = PublicKeyCredential.parseCreationOptionsFromJSON(data)
      const credential = await navigator.credentials.create({ publicKey })
      return credential instanceof PublicKeyCredential ? credential.toJSON() : null
    }, await registration.json())
    const verify = await page.request.post(`${hub}/api/passkey/register-verify`, {
      ...options,
      data: { response: attestation },
    })
    expect(await verify.json()).toMatchObject({ verified: true })
    expect((await page.request.post(`${hub}/api/auth/sign-out`, options)).ok()).toBe(true)
    const authentication = await page.request.post(`${hub}/api/auth/passkey/authenticate/options`, options)
    expect(authentication.ok()).toBe(true)
    const assertion = await page.evaluate(async (data: PublicKeyCredentialRequestOptionsJSON) => {
      const publicKey = PublicKeyCredential.parseRequestOptionsFromJSON(data)
      const credential = await navigator.credentials.get({ publicKey })
      return credential instanceof PublicKeyCredential ? credential.toJSON() : null
    }, await authentication.json())
    const signedIn = await page.request.post(`${hub}/api/auth/passkey/authenticate/verify`, {
      ...options,
      data: { response: assertion },
    })
    expect(await signedIn.json()).toMatchObject({ verified: true, user: { email } })
    expect(await (await page.request.get(`${hub}/api/auth/get-session`)).json()).toMatchObject({ user: { email } })
  })

  test('провайдер Яндекса продолжает начинать штатный OAuth', async ({ request }) => {
    test.skip(process.env.AUTH_HUB_E2E_SOCIAL !== '1', 'Требуются тестовые AUTH_YANDEX_ID и AUTH_YANDEX_SECRET')
    const response = await request.post(`${hub}/api/auth/sign-in/social`, {
      headers: { Origin: hub },
      data: { provider: 'yandex', callbackURL: '/auth/post-login' },
      maxRedirects: 0,
      timeout: 30_000,
    })
    expect(response.status()).toBe(200)
    const { url, redirect } = await response.json() as { url: string; redirect: boolean }
    const destination = new URL(url)
    expect(redirect).toBe(true)
    expect(destination.origin + destination.pathname).toBe('https://oauth.yandex.ru/authorize')
    expect(destination.searchParams.has('state')).toBe(true)
  })
})
