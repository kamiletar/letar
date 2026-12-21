'use client'

import { IconButton } from '@chakra-ui/react'
import { createConsentConfig } from '@letar/ui/consent-types'
import { useTranslations } from 'next-intl'
import { LuCookie } from 'react-icons/lu'

/** На десктопе повторно открывает те же настройки, что и пункт мобильного меню. */
export function CookieSettingsButton() {
  const t = useTranslations('nav')
  const label = t('cookieSettings')
  return (
    <IconButton
      size="sm"
      variant="ghost"
      title={label}
      aria-label={label}
      onClick={() => window.dispatchEvent(new Event(createConsentConfig('archetest').openSettingsEvent))}
    >
      <LuCookie />
    </IconButton>
  )
}
