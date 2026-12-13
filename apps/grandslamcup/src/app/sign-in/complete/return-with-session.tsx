'use client'

import { GRANDSLAMCUP_SESSION_SCOPE } from '@/lib/session-return'
import { notifyAuthSessionChanged } from '@letar/email-auth/next'
import { useEffect, useRef } from 'react'

export function ReturnWithSession({ destination }: { destination: string }) {
  const announced = useRef(false)
  useEffect(() => {
    if (announced.current) {
      return
    }
    announced.current = true
    notifyAuthSessionChanged(GRANDSLAMCUP_SESSION_SCOPE)
    window.location.replace(destination)
  }, [destination])
  return null
}
