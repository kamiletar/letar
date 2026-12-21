'use client'

import { Link } from '@/i18n/navigation'
import { useTranslations } from 'next-intl'
import { type ReactNode, useSyncExternalStore } from 'react'
import { LuArrowDown, LuArrowRight } from 'react-icons/lu'
import { chooseHomeAction, EMPTY_HOME_LOCAL_STATE, type HomeLocalState } from '../_lib/home-action'
import type { HomeProgress } from '../_lib/home-progress'
import { hasInvalidQuizDraft, readQuizDraft } from '../_lib/quiz-draft'
import { readPendingQuiz } from '../_lib/quiz-pending'
import styles from './entry.module.css'
import homeStyles from './home-entry.module.css'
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

export function HomeEntry({ data, children, situations, progressSummary, owner }: {
  data: Omit<HomeProgress, 'owner'>
  children: ReactNode
  situations?: ReactNode
  progressSummary?: ReactNode
  owner?: {
    name: string | null
    observation: string | null
    latest: string | null
    scoringNotice: boolean
  }
}) {
  const t = useTranslations('home')
  const quiz = useTranslations('quiz.intro')
  const journey = useTranslations('journey')
  const history = useTranslations('history')
  const signal = useSyncExternalStore(subscribe, () => getBrowserSignal(data), getServerSignal)
  const local: HomeLocalState = signal === 'preview' || signal === 'retry'
    ? { ...EMPTY_HOME_LOCAL_STATE, pending: signal }
    : { ...EMPTY_HOME_LOCAL_STATE, draft: signal }
  const action = chooseHomeAction(data, local)

  const title = t.rich('coverTitle', { em: (text) => <em>{text}</em> })
  const priority = signal !== 'none' || data.unavailable
  const hasProfile = action.key === 'profile' || action.showProfile
  const profileFirst = hasProfile && !priority
  const actionLink = (className: string) => (
    <Link className={className} href={action.href} prefetch={false}>
      {action.key === 'updated' ? quiz('answerUpdated') : t(`action.${action.key}`)}
      <LuArrowRight aria-hidden />
    </Link>
  )
  const profileLink = (className: string) => (
    <Link className={className} href="/profile" prefetch={false}>
      {t('action.profile')} <LuArrowRight aria-hidden />
    </Link>
  )
  const unavailable = data.unavailable && <p className="hz-note" role="status">{t('progressUnavailable')}</p>
  const conditions = (
    <div className="hz-note">
      <p>{t('limits')}</p>
      <Link className="hz-link" href="/privacy">{t('privacy')}</Link>
    </div>
  )

  if (data.userId || data.unavailable || action.collapseExample) {
    const { name, latest, observation, scoringNotice } = owner ?? {}
    return (
      <div className={`hz-wrap ${styles.chapter} ${homeStyles.personal}`}>
        {unavailable}
        {scoringNotice && (
          <p className="hz-note" role="status">
            {t('methodNotice')}{' '}
            <Link className="hz-link" href="/profile" prefetch={false}>{history('whatChanged')}</Link>
          </p>
        )}
        <div className={`hz-spread ${homeStyles.personalGrid}`}>
          <div className={styles.column}>
            {priority && <div className="hz-row">{actionLink('hz-button')}</div>}
            <h1 className="hz-chapter">
              {data.userId ? name ? t('welcomeName', { name }) : t('welcome') : title}
            </h1>
            {observation && <p className="hz-lead">{observation}</p>}
            {hasProfile && !observation && <p className="hz-lead">{t('savedCoverage')}</p>}
            <div className="hz-row">
              {!priority && (profileFirst ? profileLink('hz-button') : actionLink('hz-button'))}
              {priority && hasProfile && profileLink('hz-link')}
              {observation && (
                <Link className="hz-link" href="/profile#situations" prefetch={false}>{t('readSituations')}</Link>
              )}
            </div>
            {progressSummary}
          </div>
          <div className={homeStyles.destinations}>
            {hasProfile && (
              <>
                {latest && (
                  <div className={homeStyles.latest}>
                    <span>{t('latest')}</span>
                    <span className="hz-note">{latest}</span>
                  </div>
                )}
                {!!data.progress && data.progress.sessionsCount > 1 && (
                  <Link className={homeStyles.destination} href="/profile#profile-changes" prefetch={false}>
                    {t('changes')} <LuArrowRight aria-hidden />
                  </Link>
                )}
                <Link className={homeStyles.destination} href="/profile#my-instruction" prefetch={false}>
                  {t('instruction')} <LuArrowRight aria-hidden />
                </Link>
              </>
            )}
            {!!data.progress?.sessionsCount && (
              <Link className={homeStyles.destination} href="/history" prefetch={false}>
                {history('title')} <LuArrowRight aria-hidden />
              </Link>
            )}
            {[
              { href: '/together', title: t('together'), hint: t('togetherHint') },
              { href: '/perspectives', title: journey('peer'), hint: t('perspectiveHint') },
            ].map(({ href, title, hint }) => (
              <Link className={homeStyles.destination} key={href} href={href} prefetch={false}>
                <span>{title}</span>
                <LuArrowRight aria-hidden />
                <span className="hz-note">{hint}</span>
              </Link>
            ))}
            {profileFirst && action.key !== 'profile' && actionLink(homeStyles.destination)}
          </div>
        </div>
        {conditions}
        <details className={styles.sample}>
          <summary>{quiz('exampleSummary')}</summary>
          <Link className="hz-link" href="/example" prefetch={false}>{t('explore')}</Link>
          {children}
          {data.userId && !hasProfile && situations}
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
        {actionLink('hz-button')}
      </HorizonCover>
      <div data-horizon="auto">
        <div className="hz-wrap">
          <div className={homeStyles.guestIntro}>
            <p className="hz-note">{t('guest')}</p>
            <Link
              className={homeStyles.destination}
              href="/example"
              prefetch={false}
              aria-labelledby="home-example-label"
              aria-describedby="home-example-hint"
            >
              <span id="home-example-label">{t('explore')}</span> <LuArrowRight aria-hidden />
              <span className="hz-note" id="home-example-hint">{t('exampleHint')}</span>
            </Link>
            {situations && (
              <a className="hz-link" href="#situations">
                {t('jump')} <LuArrowDown aria-hidden />
              </a>
            )}
          </div>
          <div aria-hidden="true" className="hz-divider">✧</div>
          {situations}
          <div className={styles.conditions}>{conditions}</div>
        </div>
      </div>
      <div data-horizon="chapter">
        <div className={`hz-wrap ${styles.chapter}`}>{children}</div>
      </div>
    </>
  )
}
