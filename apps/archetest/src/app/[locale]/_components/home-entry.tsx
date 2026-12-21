'use client'

import { Link } from '@/i18n/navigation'
import { useTranslations } from 'next-intl'
import { type ReactNode, useSyncExternalStore } from 'react'
import { LuArrowDown, LuArrowRight } from 'react-icons/lu'
import { chooseHomeAction, EMPTY_HOME_LOCAL_STATE, type HomeLocalState } from '../_lib/home-action'
import type { HomeProgress } from '../_lib/home-progress'
import { hasInvalidQuizDraft, readQuizDraft } from '../_lib/quiz-draft'
import { readPendingQuiz } from '../_lib/quiz-pending'
import { BankProgressSummary } from './bank-progress-summary'
import styles from './entry.module.css'
import { HomeSituations } from './home-situations'
import { HorizonCover } from './horizon-cover'

type LocalSignal = 'none' | 'preview' | 'retry' | 'valid' | 'invalid'

function getBrowserSignal(data: HomeProgress): LocalSignal {
  const { userId, unavailable } = data
  if (unavailable && !userId) { return 'none' }

  const pending = readPendingQuiz(userId)
  if (pending) {
    if (userId) { return 'retry' }
    if (pending.mode === 'full' && pending.previewScores) { return 'preview' }
  }
  if (readQuizDraft('full', userId)) { return 'valid' }
  if (hasInvalidQuizDraft('full', userId)) { return 'invalid' }
  if (userId && readQuizDraft('full', null)) { return 'valid' }
  return 'none'
}

function subscribe(callback: () => void) {
  window.addEventListener('pageshow', callback)
  window.addEventListener('storage', callback)
  return () => {
    window.removeEventListener('pageshow', callback)
    window.removeEventListener('storage', callback)
  }
}

function getServerSignal(): LocalSignal {
  return 'none'
}

export function HomeEntry({ data, children }: {
  data: HomeProgress
  children: ReactNode
}) {
  const t = useTranslations('home')
  const quiz = useTranslations('quiz.intro')
  const journey = useTranslations('journey')
  const signal = useSyncExternalStore(subscribe, () => getBrowserSignal(data), getServerSignal)
  const local: HomeLocalState = signal === 'preview' || signal === 'retry'
    ? { ...EMPTY_HOME_LOCAL_STATE, pending: signal }
    : { ...EMPTY_HOME_LOCAL_STATE, draft: signal }
  const action = chooseHomeAction(data, local)

  const title = t.rich('coverTitle', { em: (text) => <em>{text}</em> })
  const progress = data.unavailable
    ? <p className="hz-note" role="status">{t('progressUnavailable')}</p>
    : data.progress && <BankProgressSummary progress={data.progress} />
  const primary = (
    <Link className="hz-button" href={action.href} prefetch={false}>
      {action.key === 'updated' ? quiz('answerUpdated') : t(`action.${action.key}`)}
      <LuArrowRight aria-hidden />
    </Link>
  )
  const conditions = (
    <div className="hz-note">
      <p>{t('limits')}</p>
      <Link className="hz-link" href="/privacy">{t('privacy')}</Link>
    </div>
  )

  if (action.collapseExample) {
    return (
      <div className={`hz-wrap ${styles.chapter}`}>
        <div className="hz-spread">
          <div className={styles.column}>
            <h1 className="hz-chapter">{title}</h1>
            {progress}
            <div className="hz-row">
              {primary}
              {action.showProfile && (
                <Link className="hz-chip" href="/profile" prefetch={false}>{t('action.profile')}</Link>
              )}
            </div>
            {conditions}
          </div>
          <div className={styles.column}>
            {[
              { href: '/together', title: t('together'), hint: t('togetherHint') },
              { href: '/perspectives', title: journey('peer'), hint: t('perspectiveHint') },
            ].map(({ href, title, hint }) => (
              <Link className={`hz-panel ${styles.destination}`} key={href} href={href} prefetch={false}>
                <span className="hz-title">{title}</span>
                <LuArrowRight aria-hidden />
                <span className="hz-note">{hint}</span>
              </Link>
            ))}
          </div>
        </div>
        <details className={styles.sample}>
          <summary>{quiz('exampleSummary')}</summary>
          {children}
        </details>
      </div>
    )
  }

  return (
    <>
      <link
        rel="preload"
        as="image"
        href="/horizon/solo.webp"
        fetchPriority="high"
        media="screen and (forced-colors: none)"
      />
      <HorizonCover variant="solo" compactTitle eyebrow={t('time')} title={title} intro={t('lead')}>
        {primary}
        <a className="hz-link" href="#situations">
          {t('jump')} <LuArrowDown aria-hidden />
        </a>
      </HorizonCover>
      <div data-horizon="night">
        <div className="hz-wrap">
          <div className={styles.conditions}>
            {!data.userId && <p className="hz-note">{t('guest')}</p>}
            {progress}
            {conditions}
          </div>
          <div aria-hidden="true" className="hz-divider">✧</div>
          <HomeSituations />
        </div>
      </div>
      <div data-horizon="paper">
        <div className={`hz-wrap ${styles.chapter}`}>{children}</div>
      </div>
    </>
  )
}
