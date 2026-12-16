'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { legacyEntryTarget } from '../_lib/quiz-navigation'

export function LegacyEntryRedirect() {
  const router = useRouter()
  const lastTarget = useRef<string | null>(null)

  useEffect(() => {
    function replaceLegacyEntry() {
      const { pathname, hash } = window.location
      const target = legacyEntryTarget(pathname, hash)
      if (lastTarget.current === target) { return }
      lastTarget.current = target
      if (target) { router.replace(target) }
    }
    replaceLegacyEntry()
    window.addEventListener('hashchange', replaceLegacyEntry)
    return () => window.removeEventListener('hashchange', replaceLegacyEntry)
  }, [router])

  return null
}
