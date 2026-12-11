'use client'

import { notifyHubSessionChanged } from '@/lib/session-sync'
import { useEffect } from 'react'

export function ReturnWithHubSession({ destination }: { destination: string }) {
  useEffect(() => {
    notifyHubSessionChanged()
    window.location.replace(destination)
  }, [destination])
  return null
}
