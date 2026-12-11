'use client'

import { checkEmailSignInSession } from '@/app/(auth)/_actions/check-email-sign-in-session.action'
import { AuthHubForm } from '@/auth-hub-form'
import { emailSignInCallback } from '@/lib/email-sign-in-paths'
import { finishHubSignIn } from '@/lib/session-sync'
import { Stack } from '@chakra-ui/react'
import { createEmailSignInActions, EmailSignInFlow } from '@letar/email-auth/client'
import { createPinSchema } from '@letar/pin-auth/schemas'
import { z } from 'zod/v4'
import { usePostSignInCallback } from '../../_hooks/use-post-sign-in-callback'
import { usePasskeyConditionalAuth } from '../_hooks/use-passkey-conditional-auth'

const actions = createEmailSignInActions()
const EmailSchema = z.object({ email: z.email('Проверьте адрес почты') })
const PinSchema = createPinSchema({ length: 6 })
const verification = {
  streamUrl: '/api/auth/email-sign-in/verification-stream',
  checkSession: checkEmailSignInSession,
}

interface EmailSignInFormProps {
  initialEmail: string
  onEmailChange: (email: string) => void
}

export function EmailSignInForm({ initialEmail, onEmailChange }: EmailSignInFormProps) {
  const callbackURL = usePostSignInCallback()
  usePasskeyConditionalAuth(callbackURL)

  return (
    <EmailSignInFlow
      actions={{
        ...actions,
        request: (email) => actions.request(email, emailSignInCallback(callbackURL, window.location.origin)),
      }}
      initialEmail={initialEmail}
      callbackURL="/profile"
      verification={verification}
      onSignedIn={(target) => finishHubSignIn(emailSignInCallback(target, window.location.origin))}
      texts={{
        confirmed: 'Вход подтверждён',
        continue: 'Открыть Ключницу',
        codePanel: {
          hint: 'Можно также подтвердить вход по ссылке. Если указали дополнительный адрес, проверьте основную почту.',
        },
      }}
      renderEmailForm={({ initialEmail: email, disabled, onSubmit }) => (
        <AuthHubForm
          schema={EmailSchema}
          initialValue={{ email }}
          onSubmit={({ email }) => onSubmit(email)}
        >
          <Stack gap={4}>
            <AuthHubForm.Watch field="email" onChange={(value) => onEmailChange(String(value ?? ''))} />
            <AuthHubForm.Field.String
              name="email"
              label="Почта"
              type="email"
              inputMode="email"
              autoComplete="username webauthn"
              placeholder="you@example.com"
              disabled={disabled}
            />
            <AuthHubForm.Button.Submit width="full" size="lg" disabled={disabled}>
              Получить письмо
            </AuthHubForm.Button.Submit>
          </Stack>
        </AuthHubForm>
      )}
      renderCodeForm={({ formKey, disabled, onComplete }) => (
        <AuthHubForm key={formKey} schema={PinSchema} initialValue={{ pin: '' }} onSubmit={() => {}}>
          <AuthHubForm.Field.PinInput
            name="pin"
            label="Код из письма"
            count={6}
            otp
            disabled={disabled}
            onComplete={onComplete}
          />
        </AuthHubForm>
      )}
    />
  )
}
