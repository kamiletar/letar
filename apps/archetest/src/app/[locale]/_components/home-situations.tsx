'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { LuMessageCircle, LuMoon, LuSun } from 'react-icons/lu'
import styles from './entry.module.css'

const traits = ['direct', 'care', 'caution'] as const

export function HomeSituations() {
  const t = useTranslations('home')
  const [trait, setTrait] = useState<typeof traits[number]>('direct')

  return (
    <section id="situations" className={`hz-spread ${styles.chapter}`} aria-labelledby="situations-title">
      <div className={styles.column}>
        <h2 className="hz-chapter" id="situations-title">{t('situations')}</h2>
        <div className="hz-row">
          {traits.map((item) => (
            <button
              type="button"
              className="hz-chip"
              key={item}
              aria-pressed={trait === item}
              onClick={() => setTrait(item)}
            >
              {t(`${item}.label`)}
            </button>
          ))}
        </div>
        <p className="hz-quote">{t(`${trait}.quote`)}</p>
      </div>
      <div className={styles.column} aria-live="polite" aria-atomic="true">
        {([
          ['strength', LuSun],
          ['trap', LuMoon],
          ['practice', LuMessageCircle],
        ] as const).map(([key, Icon]) => (
          <div key={key}>
            <h3 className={styles.observation}>
              <Icon size={20} aria-hidden />
              {t(key === 'practice' ? 'tryIt' : key)}
            </h3>
            <p className="hz-copy">{t(`${trait}.${key}`)}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
