'use client'

import { getDemoFrameTitle, getDemoLocale } from '@/lib/demo-copy'
import { useI18n } from 'fumadocs-ui/contexts/i18n'

/** Iframe-обёртка для live-демо — полная изоляция CSS от Fumadocs */
export function DemoContainer({ demo, height = 400 }: { demo: string; height?: number }) {
  const { locale } = useI18n()
  const lang = getDemoLocale(locale)

  return (
    <div style={{ margin: '24px 0' }}>
      <iframe
        src={`/demo/${demo}?lang=${lang}&embed=1`}
        loading="lazy"
        style={{
          width: '100%',
          height: `${height}px`,
          border: '1px solid var(--color-fd-border, #e2e8f0)',
          borderRadius: '8px',
          background: 'white',
        }}
        title={getDemoFrameTitle(demo, lang)}
      />
    </div>
  )
}
