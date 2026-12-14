'use client'

import { type AdapterKey } from '@/lib/adapter-install'
import { isAdapterKey } from '@/lib/adapter-selection'
import { useSkin } from './skin-context'
import styles from './skin-switcher.module.css'

const variants: Record<AdapterKey, string> = {
  'react-chakra': 'React · Chakra UI',
  'react-shadcn': 'React · shadcn/ui',
  'react-headless': 'React · Headless',
  'vue-headless': 'Vue · Headless',
  'vue-shadcn': 'Vue · shadcn-vue',
  angular: 'Angular',
}

export function AdapterSwitcher({ locale }: { locale: string }) {
  const { adapter, ready, setAdapter } = useSkin()
  return (
    <label className={styles.adapterSwitcher}>
      {locale === 'ru' ? 'Стек форм' : 'Forms stack'}
      <select
        value={adapter}
        disabled={!ready}
        onChange={(event) => {
          const next = event.target.value
          if (isAdapterKey(next)) { setAdapter(next) }
        }}
      >
        {Object.entries(variants).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
    </label>
  )
}
