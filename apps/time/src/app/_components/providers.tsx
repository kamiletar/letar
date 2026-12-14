'use client'

import { ColorModeProvider, RootChakraProvider } from '@letar/chakra-provider'
import { EmotionRegistry } from '@letar/chakra-provider/next'
import { AuthSessionSync } from '@letar/email-auth/next'
import type { PropsWithChildren } from 'react'

import { sessionSyncClient } from '@/lib/auth-client'
import { TIME_SESSION_SCOPE } from '@/lib/session-return'
import { system } from '@/theme'

/**
 * Клиентский провайдер для Chakra UI + Color Mode.
 * Обёрнут в 'use client' чтобы избежать SSR проблем с ark-ui.
 */
export function ChakraProviders({ children }: PropsWithChildren) {
  return (
    <EmotionRegistry>
      <ColorModeProvider>
        <RootChakraProvider value={system}>
          <AuthSessionSync authClient={sessionSyncClient} scope={TIME_SESSION_SCOPE} />
          {children}
        </RootChakraProvider>
      </ColorModeProvider>
    </EmotionRegistry>
  )
}
