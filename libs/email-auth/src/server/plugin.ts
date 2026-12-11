import type { betterAuth, BetterAuthPlugin, User } from 'better-auth'
import { APIError, createAuthEndpoint, formCsrfMiddleware } from 'better-auth/api'
import { setSessionCookie } from 'better-auth/cookies'
import { revokeUnprovenAccountAccess } from 'better-auth/db'
import { createHmac, randomBytes, randomInt } from 'node:crypto'
import { z } from 'zod/v4'
import { EMAIL_CODE_DEFAULTS } from './email-code-defaults'
import {
  EMAIL_SIGN_IN_BROWSER_BINDING_TTL_SEC,
  type EmailSignInChallenge,
  type EmailSignInProof,
  type EmailSignInStore,
} from './store'
import { verificationStream } from './verification-stream'

export const EMAIL_SIGN_IN_DEFAULTS = {
  ...EMAIL_CODE_DEFAULTS,
  resendAfterSec: 60,
  browserBindingTtlSec: EMAIL_SIGN_IN_BROWSER_BINDING_TTL_SEC,
} as const

type AuthContext = Awaited<ReturnType<typeof betterAuth>['$context']>

export interface EmailSignInOptions {
  store: EmailSignInStore
  /** Путь страницы с явным подтверждением. Сам GET не потребляет запрос. */
  confirmationPath: string
  /** Может заранее сопоставить альтернативный адрес с основной почтой. */
  resolveRecipient?: (email: string) => Promise<string>
  /** Проверяет продолжение в дополнение к обязательной проверке origin. */
  validateContinuation?: (callbackURL: URL) => Promise<boolean> | boolean
  /** Может привязать проверенное продолжение к только что созданной сессии. */
  resolveContinuation?: (input: { callbackURL: URL; sessionId: string; userId: string }) => Promise<URL> | URL
  /**
   * Политика приложения после доказательства доступа к почте. Может создать или активировать
   * пользователя через штатные хуки. Перед сессией плагин перечитывает пользователя из БД,
   * проверяет подтверждённый адрес и его соответствие получателю.
   */
  resolveUser?: (input: {
    recipient: string
    headers: Headers
    adapter: AuthContext['internalAdapter']
    /** Подтверждает адрес и отзывает доступ, созданный до доказательства владения почтой. */
    revokeUnprovenAccess: (userId: string) => Promise<User | null>
  }) => Promise<Pick<User, 'id'> | null>
  /** Один вызов отправляет оба способа входа. Возвращает итог передачи письма провайдеру. */
  sendEmail: (input: {
    to: string
    code: string
    verificationUrl: string
    expiresInSeconds: number
  }) => Promise<{ success: boolean }>
}

const opaqueId = z.string().regex(/^[A-Za-z0-9_-]{43}$/)
const startBody = z.object({
  email: z.email().max(254),
  callbackURL: z.string().max(4096).optional(),
})
const completeBody = z.union([
  z.strictObject({ code: z.string().regex(/^\d{6}$/) }),
  z.strictObject({ challengeId: opaqueId, token: opaqueId }),
])

function proof(secret: string, ...parts: string[]): string {
  return createHmac('sha256', secret).update(JSON.stringify(['letar-email-sign-in', ...parts])).digest('hex')
}

function browserCookie(context: AuthContext) {
  return context.createAuthCookie('letar_email_sign_in', {
    domain: undefined,
    httpOnly: true,
    path: new URL(context.baseURL).pathname,
    sameSite: 'lax',
    maxAge: EMAIL_SIGN_IN_DEFAULTS.browserBindingTtlSec,
  })
}

function sameOriginURL(raw: string, baseURL: string): URL {
  const base = new URL(baseURL)
  const target = URL.parse(raw, base.origin)
  if (!target || target.origin !== base.origin || target.username || target.password) {
    throw APIError.from('BAD_REQUEST', {
      code: 'EMAIL_SIGN_IN_INVALID',
      message: 'Некорректный адрес продолжения.',
    })
  }
  return target
}

const invalid = {
  code: 'EMAIL_SIGN_IN_INVALID',
  message: 'Ссылка или код недействительны.',
}
const restart = {
  code: 'EMAIL_SIGN_IN_RESTART',
  message: 'Начните вход заново.',
}

/** Серверный слой единого входа по письму. Интерфейс подтверждения подключает приложение. */
export function emailSignIn(options: EmailSignInOptions) {
  const { store, sendEmail } = options
  const { allowedAttempts, expiresInSec, otpLength, resendAfterSec } = EMAIL_SIGN_IN_DEFAULTS

  async function issue(
    context: AuthContext,
    browserKey: string,
    target: Pick<EmailSignInChallenge, 'recipient' | 'callbackURL' | 'rateKey'>,
    previous?: EmailSignInChallenge,
  ) {
    const url = sameOriginURL(options.confirmationPath, context.baseURL)
    const now = Date.now()
    const reserved = await store.claimDelivery(target.rateKey, now, now + resendAfterSec * 1000)
    if (!reserved) {
      throw new APIError('TOO_MANY_REQUESTS', {
        code: 'EMAIL_SIGN_IN_RATE_LIMITED',
        message: 'Подождите перед повторной отправкой.',
      }, { 'Retry-After': String(resendAfterSec) })
    }

    const id = randomBytes(32).toString('base64url')
    const token = randomBytes(32).toString('base64url')
    let code: string
    let codeProof: string
    do {
      code = randomInt(10 ** otpLength).toString().padStart(otpLength, '0')
      codeProof = proof(context.secret, 'code', browserKey, code)
    } while (previous?.codeProof === codeProof)

    const pending = {
      recipient: target.recipient,
      callbackURL: target.callbackURL,
      rateKey: target.rateKey,
      id,
      codeProof,
      linkProof: proof(context.secret, 'link', id, token),
      expiresAt: now + expiresInSec * 1000,
    }
    if (!await store.reserve(browserKey, pending, now, previous?.id)) {
      throw APIError.from('BAD_REQUEST', restart)
    }

    // Фрагмент видит страница подтверждения. Секрет не нужен в URL HTTP-запроса.
    url.hash = new URLSearchParams({ challengeId: id, token }).toString()
    let delivered = false
    try {
      const result = await sendEmail({
        to: target.recipient,
        code,
        verificationUrl: url.toString(),
        expiresInSeconds: expiresInSec,
      })
      delivered = result.success
    } catch {
      // Старый запрос остаётся действительным при сбое отправки нового письма.
    }
    const settled = await store.settle(browserKey, id, delivered, Date.now())
    if (!delivered) {
      throw APIError.from('SERVICE_UNAVAILABLE', {
        code: 'EMAIL_SIGN_IN_DELIVERY_FAILED',
        message: 'Не удалось отправить письмо. Попробуйте позже.',
      })
    }
    if (!settled) {
      throw APIError.from('BAD_REQUEST', restart)
    }
  }

  return {
    id: 'letar-email-sign-in',
    endpoints: {
      startEmailSignIn: createAuthEndpoint('/email-sign-in/start', {
        method: 'POST',
        requireHeaders: true,
        use: [formCsrfMiddleware],
        body: startBody,
      }, async (ctx) => {
        const { context } = ctx
        const callback = sameOriginURL(ctx.body.callbackURL ?? '/', context.baseURL)
        if (options.validateContinuation && !await options.validateContinuation(callback)) {
          throw APIError.from('BAD_REQUEST', invalid)
        }
        const email = ctx.body.email.toLowerCase()
        const recipient = z.email().max(254).parse(await options.resolveRecipient?.(email) ?? email).toLowerCase()
        const browser = randomBytes(32).toString('base64url')
        await issue(context, proof(context.secret, 'browser', browser), {
          recipient,
          callbackURL: callback.toString(),
          rateKey: proof(context.secret, 'recipient', callback.origin, recipient),
        })
        const cookie = browserCookie(context)
        await ctx.setSignedCookie(cookie.name, browser, context.secret, cookie.attributes)
        return ctx.json({ ok: true } as const)
      }),

      resendEmailSignIn: createAuthEndpoint('/email-sign-in/resend', {
        method: 'POST',
        requireHeaders: true,
        use: [formCsrfMiddleware],
        body: z.strictObject({}),
      }, async (ctx) => {
        const { context } = ctx
        const cookie = browserCookie(context)
        const browser = await ctx.getSignedCookie(cookie.name, context.secret)
        if (!browser) {
          throw APIError.from('BAD_REQUEST', restart)
        }
        const browserKey = proof(context.secret, 'browser', browser)
        const current = await store.getCurrent(browserKey)
        if (!current) {
          throw APIError.from('BAD_REQUEST', restart)
        }
        await issue(context, browserKey, current, current)
        await ctx.setSignedCookie(cookie.name, browser, context.secret, cookie.attributes)
        return ctx.json({ ok: true } as const)
      }),

      emailSignInVerificationStream: createAuthEndpoint('/email-sign-in/verification-stream', {
        method: 'GET',
        requireHeaders: true,
      }, async (ctx) => {
        const { context } = ctx
        const browser = await ctx.getSignedCookie(browserCookie(context).name, context.secret)
        if (!browser) {
          return new Response(null, { status: 401 })
        }
        const browserKey = proof(context.secret, 'browser', browser)
        return verificationStream(() => store.getVerificationStatus(browserKey, Date.now()), ctx.request?.signal)
      }),

      completeEmailSignIn: createAuthEndpoint('/email-sign-in/complete', {
        method: 'POST',
        requireHeaders: true,
        use: [formCsrfMiddleware],
        body: completeBody,
      }, async (ctx) => {
        const { context } = ctx
        const cookie = browserCookie(context)
        let submitted: EmailSignInProof
        if ('code' in ctx.body) {
          const browser = await ctx.getSignedCookie(cookie.name, context.secret)
          if (!browser) {
            throw APIError.from('BAD_REQUEST', restart)
          }
          const browserKey = proof(context.secret, 'browser', browser)
          submitted = {
            kind: 'code',
            browserKey,
            proof: proof(context.secret, 'code', browserKey, ctx.body.code),
            maxAttempts: allowedAttempts,
          }
        } else {
          const { challengeId, token } = ctx.body
          submitted = {
            kind: 'link',
            challengeId,
            proof: proof(context.secret, 'link', challengeId, token),
          }
        }
        const result = await store.redeem(submitted, Date.now())

        if (result.status === 'expired') {
          throw APIError.from('BAD_REQUEST', { code: 'EMAIL_SIGN_IN_EXPIRED', message: 'Срок действия письма истёк.' })
        }
        if (result.status === 'attempts') {
          throw APIError.from('TOO_MANY_REQUESTS', {
            code: 'EMAIL_SIGN_IN_ATTEMPTS',
            message: 'Слишком много попыток. Запросите новое письмо.',
          })
        }
        if (result.status !== 'accepted') {
          throw APIError.from('BAD_REQUEST', invalid)
        }

        const callback = sameOriginURL(result.callbackURL, context.baseURL)
        if (options.validateContinuation && !await options.validateContinuation(callback)) {
          throw APIError.from('BAD_REQUEST', invalid)
        }
        const adapter = context.internalAdapter
        const candidate = options.resolveUser
          ? await options.resolveUser({
            recipient: result.recipient,
            headers: ctx.headers ?? new Headers(),
            adapter,
            revokeUnprovenAccess: (userId) => revokeUnprovenAccountAccess(ctx, userId),
          })
          : (await adapter.findUserByEmail(result.recipient))?.user
        const user = candidate && await adapter.findUserById(candidate.id)
        if (!user?.emailVerified || user.email.toLowerCase() !== result.recipient) {
          throw APIError.from('BAD_REQUEST', invalid)
        }
        const session = await adapter.createSession(user.id)
        if (!session) {
          throw APIError.from('INTERNAL_SERVER_ERROR', restart)
        }
        let destination = callback
        if (options.resolveContinuation) {
          try {
            const resolved = await options.resolveContinuation({
              callbackURL: callback,
              sessionId: session.id,
              userId: user.id,
            })
            destination = sameOriginURL(resolved.toString(), context.baseURL)
          } catch (error) {
            await adapter.deleteSession(session.token)
            throw error
          }
        }
        await store.markVerified(result.browserKey, result.challengeId, Date.now())
        await setSessionCookie(ctx, { session, user })
        // Вкладка, открывшая другую ссылку, может ожидать собственный запрос кода.
        if ('code' in ctx.body) {
          ctx.setCookie(cookie.name, '', { ...cookie.attributes, maxAge: 0 })
        }
        ctx.setHeader('Cache-Control', 'no-store')
        return ctx.json({ callbackURL: destination.toString() })
      }),
    },
    rateLimit: [{
      pathMatcher: (path) => path.startsWith('/email-sign-in/'),
      window: 60,
      max: 30,
    }],
  } satisfies BetterAuthPlugin
}
