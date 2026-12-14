'use client'

import { AUTH_SESSION_SCOPE } from '@/lib/auth-client'
import { notifyAuthSessionChanged } from '@letar/email-auth/next'
import { useEffect } from 'react'

export function ReturnWithSession({ callbackURL }: { callbackURL: string }) {
  useEffect(() => {
    notifyAuthSessionChanged(AUTH_SESSION_SCOPE)
    window.location.replace(callbackURL)
  }, [callbackURL])

  return null
}
