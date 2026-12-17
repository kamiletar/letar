'use client'

import { type MouseEvent, useEffect, useState } from 'react'

export function openContactList(event: MouseEvent<HTMLAnchorElement>, onContacts: boolean) {
  if (!onContacts || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) { return }
  event.preventDefault()
  window.dispatchEvent(new Event('archetest-open-contacts'))
}

export function useContactNotices(viewer?: string) {
  const [result, setResult] = useState<{ viewer: string; count: number }>()
  useEffect(() => {
    if (!viewer) { return }
    let pending: AbortController | undefined
    const refresh = () => {
      if (document.visibilityState !== 'visible') { return }
      pending?.abort()
      const request = new AbortController()
      pending = request
      void fetch('/api/contacts/notifications', { cache: 'no-store', signal: request.signal })
        .then(async (response) => response.ok ? await response.json() as { count?: unknown } : {})
        .then(({ count }) => {
          if (!request.signal.aborted && typeof count === 'number') { setResult({ viewer, count }) }
        })
        .catch(() => {/* Следующее обновление повторит чтение. */})
    }
    refresh()
    const timer = window.setInterval(refresh, 30000)
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('archetest-profile-requests', refresh)
    return () => {
      clearInterval(timer)
      pending?.abort()
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('archetest-profile-requests', refresh)
    }
  }, [viewer])
  return result && result.viewer === viewer ? result.count : 0
}
