'use client'

import { AUTH_SESSION_SCOPE, authClient } from '@/lib/auth-client'
import { SessionProvider as BetterAuthSessionProvider } from '@letar/auth/client'
import { AuthSessionSync } from '@letar/email-auth/next'

export function SessionProvider({ children }: { children: React.ReactNode }) {
  return (
    <BetterAuthSessionProvider>
      <AuthSessionSync authClient={authClient} scope={AUTH_SESSION_SCOPE} />
      {children}
    </BetterAuthSessionProvider>
  )
}
