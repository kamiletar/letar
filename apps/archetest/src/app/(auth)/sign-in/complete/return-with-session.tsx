'use client'

import { ARCHETEST_SESSION_SCOPE } from '@/lib/session-return'
import { notifyAuthSessionChanged } from '@letar/email-auth/next'
import { useEffect } from 'react'

export function ReturnWithSession({ destination }: { destination: string }) {
  useEffect(() => {
    notifyAuthSessionChanged(ARCHETEST_SESSION_SCOPE)
    window.location.replace(destination)
  }, [destination])
  return null
}
