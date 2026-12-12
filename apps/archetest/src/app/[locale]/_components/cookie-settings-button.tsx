'use client'

import { CookieSettingsButton as UiCookieSettingsButton } from '@letar/ui'
import { useTranslations } from 'next-intl'

/** Кнопка настроек cookie в шапке Archetest (в приложении нет отдельного футера) */
export function CookieSettingsButton() {
  const t = useTranslations('nav')
  return <UiCookieSettingsButton appKey="archetest" label={t('cookieSettings')} />
}
