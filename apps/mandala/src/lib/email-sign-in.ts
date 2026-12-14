import { sendGenericEmail } from '@letar/email'
import { createPostgresEmailSignInStore, emailSignIn } from '@letar/email-auth/server'
import { prismaAuth } from './prisma'

const store = createPostgresEmailSignInStore(prismaAuth)
let nextPruneAt = 0

export const mandalaEmailSignIn = emailSignIn({
  store,
  confirmationPath: '/sign-in/confirm',
  async sendEmail({ to, code, verificationUrl, expiresInSeconds }) {
    const now = Date.now()
    if (now >= nextPruneAt) {
      nextPruneAt = now + 30 * 60_000
      void store.pruneExpired(now).catch(() => {
        nextPruneAt = Date.now() + 60_000
      })
    }

    // Любой адрес получает одинаковый ответ. Письмо нужно только подтверждённым аккаунтам.
    const user = await prismaAuth.user.findUnique({ where: { email: to }, select: { emailVerified: true } })
    if (!user?.emailVerified) {
      return { success: true }
    }

    return sendGenericEmail({
      to,
      subject: 'Вход в Mandala / Sign in to Mandala',
      heading: 'Вход в Mandala / Sign in to Mandala',
      body: `Код входа / Sign-in code: ${code}. Срок действия / Expires in: ${expiresInSeconds / 60} min.`,
      buttonText: 'Подтвердить вход / Confirm sign-in',
      buttonUrl: verificationUrl,
    })
  },
})
