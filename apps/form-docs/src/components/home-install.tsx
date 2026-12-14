'use client'

import { trackDocsAction } from '@/components/docs-analytics'

import { ADAPTER_INSTALL } from '@/lib/adapter-install'
import Link from 'next/link'
import { InstallCommand } from './install-command'
import { AdapterSwitcher } from './skin/adapter-switcher'
import { useSkin } from './skin/skin-context'

export function HomeInstall({ lang }: { lang: 'ru' | 'en' }) {
  const { adapter } = useSkin()
  const stack = ADAPTER_INSTALL[adapter]
  const query = '?fw=' + stack.framework + '&variant=' + adapter
  const ru = lang === 'ru'
  return (
    <div className="mt-6 min-w-0">
      <AdapterSwitcher locale={lang} />
      <div className="mt-3 text-sm text-fd-muted-foreground">{stack.requirements[lang]}</div>
      <div className="text-sm">
        <InstallCommand adapter={adapter} locale={lang} />
      </div>
      <div className="flex flex-wrap items-center gap-4 font-medium">
        <Link
          onClick={() => trackDocsAction('docs-source', adapter)}
          href={'/' + lang + '/docs/quick-start' + query}
          className="rounded-xl bg-fd-primary px-5 py-3 text-fd-primary-foreground"
        >
          {ru ? 'Открыть пример' : 'Open example'} →
        </Link>
        <Link
          href={'/' + lang + '/docs/installation' + query}
          data-umami-event="docs-install"
          className="text-fd-primary underline underline-offset-4"
        >
          {ru ? 'Установка' : 'Installation'}
        </Link>
      </div>
    </div>
  )
}
