'use client'

import { ColorModeProvider, RootChakraProvider } from '@letar/chakra-provider'
import { AuthSessionSync } from '@letar/email-auth/next'
import { FormI18nProvider } from '@letar/forms'
import type { PropsWithChildren } from 'react'

import { authClient, NOTEBOOK_SESSION_SCOPE } from '@/lib/auth-client'
import { system } from '@/theme'

export function Providers({ children }: PropsWithChildren) {
  return (
    <ColorModeProvider>
      <RootChakraProvider value={system}>
        <AuthSessionSync authClient={authClient} scope={NOTEBOOK_SESSION_SCOPE} />
        <FormI18nProvider locale="ru">{children}</FormI18nProvider>
      </RootChakraProvider>
    </ColorModeProvider>
  )
}
