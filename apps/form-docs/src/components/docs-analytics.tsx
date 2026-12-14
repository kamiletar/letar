'use client'

import { type AdapterKey } from '@/lib/adapter-install'
import { isAdapterKey } from '@/lib/adapter-selection'
import { PACKAGE_MANAGERS, type PackageManager } from '@/lib/install-command'
import { trackEvent, UmamiScript } from '@letar/analytics'
import { useEffect, useState } from 'react'

const docsOrigin = 'https://forms.letar.best'

// Формируем полезную нагрузку только из разрешённых значений. Данные полей сюда не передаются.
export function trackDocsAction(
  event: 'docs-stack' | 'docs-copy' | 'docs-recovered' | 'docs-source',
  adapter: AdapterKey,
  manager?: PackageManager,
) {
  if (typeof window === 'undefined' || window.location.origin !== docsOrigin || !isAdapterKey(adapter)) { return }
  const locale = document.documentElement.lang
  if (locale !== 'ru' && locale !== 'en') { return }
  if (event === 'docs-copy' && (!manager || !PACKAGE_MANAGERS.includes(manager))) { return }
  try {
    trackEvent(event, event === 'docs-copy' ? { adapter, locale, manager } : { adapter, locale })
  } catch {
    // Отказ аналитики не должен мешать копированию команды и отправке формы.
  }
}

export function DocsAnalytics() {
  const [config, setConfig] = useState<{ websiteId: string; scriptUrl: string }>()

  useEffect(() => {
    if (window.location.origin !== docsOrigin) {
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
