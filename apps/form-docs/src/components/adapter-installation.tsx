'use client'

import { trackDocsAction } from '@/components/docs-analytics'

import { getAdapterInstall } from '@/lib/adapter-install'
import type { ReactNode } from 'react'
import { InstallCommand } from './install-command'
import { useSkin } from './skin/skin-context'

export function AdapterInstallation({ locale, children }: { locale: 'ru' | 'en'; children: ReactNode }) {
  const { adapter } = useSkin()
  const { notes, npmUrl, packageName, requirements } = getAdapterInstall(adapter)
  return (
    <>
      <p>
        <a href={npmUrl}>{packageName}</a> · {requirements[locale]}
      </p>
      <InstallCommand adapter={adapter} locale={locale} />
      <p>{notes[locale]}</p>
      {adapter === 'react-chakra' ? children : null}
      <p>
        <a
          onClick={() => trackDocsAction('docs-source', adapter)}
          href={`/${locale}/docs/quick-start?variant=${adapter}`}
        >
          {locale === 'ru' ? 'К быстрому старту' : 'Continue to Quick Start'}
        </a>
      </p>
    </>
  )
}
