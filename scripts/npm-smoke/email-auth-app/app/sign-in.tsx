'use client'

import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { createEmailSignInActions, EmailSignInFlow } from '@letar/email-auth/client'
import { AuthSessionSync, notifyAuthSessionChanged } from '@letar/email-auth/next'
import { createForm } from '@letar/forms'
import { createAuthClient } from 'better-auth/react'
import { z } from 'zod/v4'

const authClient = createAuthClient()
const actions = createEmailSignInActions()
const Form = createForm()
const emailSchema = z.object({ email: z.email() })

export function SignIn({ codeLength, serverPlugin }: { codeLength: number; serverPlugin: string }) {
  return (
    <ChakraProvider value={defaultSystem}>
      <AuthSessionSync authClient={authClient} scope={serverPlugin} />
      <EmailSignInFlow
        actions={actions}
        onSignedIn={(url) => {
          notifyAuthSessionChanged(serverPlugin)
          window.location.assign(url)
        }}
        renderEmailForm={({ initialEmail, disabled, onSubmit }) => (
          <Form
            schema={emailSchema}
            initialValue={{ email: initialEmail }}
            onSubmit={({ email }) => onSubmit(email)}
          >
            <Form.Field.String name="email" label="Почта" />
            <Form.Button.Submit disabled={disabled}>Войти</Form.Button.Submit>
          </Form>
        )}
        renderCodeForm={({ formKey, disabled, onComplete }) => (
          <Form
            key={formKey}
            schema={z.object({ code: z.string().length(codeLength) })}
            initialValue={{ code: '' }}
            onSubmit={({ code }) => onComplete(code)}
          >
            <Form.Field.String name="code" label="Код" />
            <Form.Button.Submit disabled={disabled}>Подтвердить</Form.Button.Submit>
          </Form>
        )}
      />
    </ChakraProvider>
  )
}
