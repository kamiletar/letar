import { sendGenericEmail } from '@letar/email'
import { createPostgresEmailSignInStore, type EmailSignInOptions } from '@letar/email-auth/server'
import { rawOrm } from './db'
import { bindEmailSignInContinuation, readEmailSignInOidcQuery } from './email-sign-in-continuation'
import { EMAIL_SIGN_IN_OIDC_PATH, isLocalEmailSignInPage } from './email-sign-in-paths'
import { resolveLoginEmail } from './resolve-login-email'

const store = createPostgresEmailSignInStore(rawOrm)
const PRUNE_INTERVAL_MS = 30 * 60 * 1000
let nextPruneAt = 0

async function pruneEmailSignInStore() {
  const now = Date.now()
  if (now < nextPruneAt) {
    return
  }
  nextPruneAt = now + PRUNE_INTERVAL_MS
  await store.pruneExpired(now)
}

export const hubEmailSignInOptions: EmailSignInOptions = {
  store,
  confirmationPath: '/sign-in/confirm',
  resolveRecipient: async (input) => (await resolveLoginEmail(input)).email,
  validateContinuation: async (target) => {
    if (isLocalEmailSignInPage(target)) {
      return true
    }
    const { auth } = await import('./auth')
    return Boolean(await readEmailSignInOidcQuery(target, (await auth.$context).secret))
  },
  resolveContinuation: async ({ callbackURL, sessionId }) => {
    if (callbackURL.pathname !== EMAIL_SIGN_IN_OIDC_PATH) {
      return callbackURL
    }
    const { auth } = await import('./auth')
    return bindEmailSignInContinuation(callbackURL, sessionId, (await auth.$context).secret)
  },
  async resolveUser({ recipient, adapter, revokeUnprovenAccess }) {
    // Дополнительный адрес мог стать подтверждённым уже после отправки письма.
    // В этот момент не создаём второй основной аккаунт.
    if ((await resolveLoginEmail(recipient)).resolved) {
      return null
    }
    let user = (await adapter.findUserByEmail(recipient))?.user
    if (!user) {
      try {
        user = await adapter.createUser({ email: recipient, name: '', emailVerified: true }, { method: 'magic-link' })
      } catch (error) {
        // Если параллельный вход уже создал запись, используем единственного пользователя.
        user = (await adapter.findUserByEmail(recipient))?.user
        if (!user) {
          throw error
        }
      }
    }
    return user.emailVerified ? user : revokeUnprovenAccess(user.id)
  },
  async sendEmail({ to, code, verificationUrl, expiresInSeconds }) {
    // Уборка ограничена по частоте, включая несколько параллельных запросов.
    // Сбой уборки не отменяет доставку письма.
    void pruneEmailSignInStore().catch(() => {
      nextPruneAt = Date.now() + 60_000
    })
    return sendGenericEmail({
      to,
      subject: 'Вход в Letar',
      heading: 'Вход в Letar',
      body: `Код входа: ${code}. Введите его в открытой форме или подтвердите вход по ссылке. `
        + `Ссылка и код действуют ${Math.floor(expiresInSeconds / 60)} минут.`,
      buttonText: 'Открыть страницу подтверждения',
      buttonUrl: verificationUrl,
      footer: 'Если вы не запрашивали вход, просто проигнорируйте это письмо.',
    })
  },
}
