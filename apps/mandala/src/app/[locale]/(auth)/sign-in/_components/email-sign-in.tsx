'use client'

import type { Locale } from '@/i18n/routing'
import { AUTH_SESSION_SCOPE, authClient } from '@/lib/auth-client'
import { localAuthReturnPath } from '@/lib/auth-return-path'
import { MandalaForm } from '@/mandala-form/mandala-form'
import { Stack } from '@chakra-ui/react'
import { createEmailSignInActions, EmailSignInFlow, EmailSignInLinkConfirmation } from '@letar/email-auth/client'
import { notifyAuthSessionChanged } from '@letar/email-auth/next'
import { useIsHydrated } from '@letar/hooks/browser'
import { useLocale, useTranslations } from 'next-intl'
import { z } from 'zod/v4'

const actions = createEmailSignInActions()
const emailSchema = z.object({ email: z.email() })
const pinSchema = z.object({ pin: z.string().regex(/^\d{6}$/) })

async function checkSession(email: string) {
  const { data } = await authClient.getSession({ query: { disableCookieCache: true } })
  return data?.user.email.toLowerCase() === email.trim().toLowerCase()
}

function useEmailSignInPresentation() {
  const t = useTranslations('auth.emailSignIn')
  const locale = useLocale() as Locale

  return {
    onSignedIn(callbackURL: string) {
      const target = URL.parse(callbackURL, window.location.origin)
      const path = target?.origin === window.location.origin ? target.pathname + target.search + target.hash : undefined
      notifyAuthSessionChanged(AUTH_SESSION_SCOPE)
      window.location.replace(localAuthReturnPath(path, locale))
    },
    translateError(code?: string) {
      return code && t.has(`errors.${code}`) ? t(`errors.${code}`) : t('errors.default')
    },
    texts: {
      editEmail: t('editEmail'),
      confirmed: t('confirmed'),
      continue: t('continue'),
      checkingSession: t('checkingSession'),
      noSession: t('noSession'),
      invalidLink: t('invalidLink'),
      confirmLink: t('confirmLink'),
      codePanel: {
        title: t('codeTitle'),
        hint: t('hint'),
        resend: t('resend'),
        resendIn: (seconds: number) => t('resendIn', { seconds }),
        verified: t('verified'),
      },
    },
  }
}

export function MandalaEmailSignInForm({ callbackURL }: { callbackURL: string }) {
  const t = useTranslations('auth.emailSignIn')
  const hydrated = useIsHydrated()
  const presentation = useEmailSignInPresentation()

  return (
    <EmailSignInFlow
      {...presentation}
      callbackURL={callbackURL}
      actions={actions}
      verification={{ streamUrl: '/api/auth/email-sign-in/verification-stream', checkSession }}
      renderEmailForm={({ disabled, initialEmail, onSubmit }) => (
        <MandalaForm
          schema={emailSchema}
          initialValue={{ email: initialEmail }}
          onSubmit={({ email }) => onSubmit(email)}
        >
          <Stack gap={3}>
            <MandalaForm.Field.String
              name="email"
              label={t('email')}
              type="email"
              autoComplete="email"
              disabled={disabled || !hydrated}
              required
            />
            <MandalaForm.Button.Submit disabled={disabled || !hydrated}>{t('request')}</MandalaForm.Button.Submit>
          </Stack>
        </MandalaForm>
      )}
      renderCodeForm={({ disabled, formKey, onComplete }) => (
        <MandalaForm
          key={formKey}
          schema={pinSchema}
          initialValue={{ pin: '' }}
          onSubmit={({ pin }) => onComplete(pin)}
        >
          <Stack gap={3}>
            <MandalaForm.Field.String
              name="pin"
              label={t('code')}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              disabled={disabled}
              required
            />
            <MandalaForm.Button.Submit disabled={disabled}>{t('verify')}</MandalaForm.Button.Submit>
          </Stack>
        </MandalaForm>
      )}
    />
  )
}

export function MandalaEmailSignInConfirmation() {
  const presentation = useEmailSignInPresentation()
  return <EmailSignInLinkConfirmation {...presentation} confirmLink={actions.confirmLink} />
}
