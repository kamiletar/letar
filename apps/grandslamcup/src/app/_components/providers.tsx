'use client'

import { ColorModeProvider, RootChakraProvider } from '@letar/chakra-provider'
import { EmotionRegistry } from '@letar/chakra-provider/next'
import { FormI18nProvider } from '@letar/forms'
import { QueryProvider } from '@letar/query-provider'
import type { PropsWithChildren } from 'react'

import { authClient } from '@/lib/auth-client'
import { GRANDSLAMCUP_SESSION_SCOPE } from '@/lib/session-return'
import { system } from '@/theme'
import { AuthSessionSync } from '@letar/email-auth/next'

export function Providers({ children }: PropsWithChildren) {
  return (
    <EmotionRegistry>
      <QueryProvider preset="standard">
        <ColorModeProvider>
          <RootChakraProvider value={system}>
            <AuthSessionSync authClient={authClient} scope={GRANDSLAMCUP_SESSION_SCOPE} />
            <FormI18nProvider locale="ru">{children}</FormI18nProvider>
          </RootChakraProvider>
        </ColorModeProvider>
      </QueryProvider>
    </EmotionRegistry>
  )
}
