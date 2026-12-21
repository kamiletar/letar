'use client'

import { useTranslations } from 'next-intl'
import { type ReactNode, useId } from 'react'

export interface QuizPortion {
  answered: number
  skipped: number
  saveStatus: 'inTab' | 'saving' | 'saved' | 'failed'
}

export function QuizPortionSummary({ portion, children }: { portion: QuizPortion; children?: ReactNode }) {
  const t = useTranslations('quiz.portionSummary')
  const headingId = useId()
  return (
    <section className={children ? 'result-summary' : 'hz-panel'} aria-labelledby={headingId}>
      <div className={children ? 'result-status hz-wrap' : 'hz-note'} role="group" aria-labelledby={headingId}>
        <h2 id={headingId} className="hz-title">{t('title')}</h2>
        <p>{t('answered', { count: portion.answered })}</p>
        <p>{t('skipped', { count: portion.skipped })}</p>
        <p role="status">{t(`status.${portion.saveStatus}`)}</p>
      </div>
      {children}
    </section>
  )
}
