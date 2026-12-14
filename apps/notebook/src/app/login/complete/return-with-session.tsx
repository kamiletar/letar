'use client'

import { NOTEBOOK_SESSION_SCOPE } from '@/lib/auth-client'
import { notifyAuthSessionChanged } from '@letar/email-auth/next'
import { useEffect } from 'react'

export function ReturnWithSession() {
  useEffect(() => {
    notifyAuthSessionChanged(NOTEBOOK_SESSION_SCOPE)
    window.location.replace('/')
  }, [])
  return null
}
