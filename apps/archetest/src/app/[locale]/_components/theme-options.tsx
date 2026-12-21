'use client'

import { horizonInk } from '@/theme/horizon/graphics'
import { ColorModeButton, useColorMode } from '@letar/chakra-provider'
import { useTranslations } from 'next-intl'
import { useEffect, useId } from 'react'
import { LuMoon, LuSun } from 'react-icons/lu'

/** На телефоне быстрый переход всегда ведёт к противоположной видимой теме. */
export function ThemeToggle() {
  const t = useTranslations('nav')
  const { resolvedColorMode } = useColorMode()
  const label = t(resolvedColorMode === 'dark' ? 'switchToLight' : 'switchToDark')

  // До гидратации браузер берёт цвет из системных media в layout.
  useEffect(() => {
    if (!resolvedColorMode) { return }
    const color = resolvedColorMode === 'light' ? horizonInk.paper : horizonInk.sky
    for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
      meta.content = color
    }
  }, [resolvedColorMode])

  return <ColorModeButton aria-label={label} title={label} disabled={!resolvedColorMode} />
}

export function ThemeOptions({ compact = false }: { compact?: boolean }) {
  const t = useTranslations('nav')
  const name = useId()
  const { colorMode, resolvedColorMode, setColorMode } = useColorMode()
  const options = [
    ['light', t('themeLight'), LuSun],
    ['system', t('themeSystem'), null],
    ['dark', t('themeDark'), LuMoon],
  ] as const
  return (
    <fieldset className="hz-themes" aria-label={t('theme')} disabled={!resolvedColorMode}>
      {options.map(([mode, label, Icon]) => (
        <label key={mode} title={label}>
          <input
            type="radio"
            name={name}
            value={mode}
            aria-label={label}
            checked={colorMode === mode}
            onChange={() => setColorMode(mode)}
          />
          {compact && Icon ? <Icon aria-hidden /> : label}
        </label>
      ))}
    </fieldset>
  )
}
