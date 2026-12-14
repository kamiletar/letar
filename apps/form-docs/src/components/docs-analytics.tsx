'use client'

import { UmamiScript } from '@letar/analytics'
import { useEffect, useState } from 'react'

export function DocsAnalytics() {
  const [config, setConfig] = useState<{ websiteId: string; scriptUrl: string }>()

  useEffect(() => {
    if (window.location.origin !== 'https://forms.letar.best') {
      return
    }

    const controller = new AbortController()
    void fetch('/api/docs-analytics', { signal: controller.signal })
      .then(async (response) => {
        if (response.status === 200) {
          const data = await response.json()
          if (data.websiteId && data.scriptUrl === 'https://stats.letar.best/script.js') {
            setConfig(data)
          }
        }
      })
      .catch(() => {
        // Блокировщик аналитики не должен мешать чтению документации.
      })
    return () => controller.abort()
  }, [])

  return config ? <UmamiScript websiteId={config.websiteId} scriptUrl={config.scriptUrl} /> : null
}
