'use client'

import { Link } from '@/i18n/navigation'
import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'
import { getQuizChangesAction } from '../_actions/result-history.action'
import { getScaleName, type PersonalityTypeCode } from '../_data/personality-types'
import { SCENE_COPY } from '../_lib/guide-scenes-copy'
import type { GuideTopic } from '../_lib/guide-topics'
import { CHARACTER_CODES, formatProfilePercent, isFocusScale } from '../_lib/profile-sections'
import { insightCopy } from './profile-insights'

type Summary = Awaited<ReturnType<typeof getQuizChangesAction>>

/** Только на экране подтверждённой порции. Ключ родителя меняется вместе с владельцем и квитанцией. */
export function SynthesisAfter({ ownerId, sessionId }: { ownerId: string; sessionId: string }) {
  const locale = useLocale()
  const ru = locale === 'ru'
  const t = useTranslations('profileSections')
  const [result, setResult] = useState<Summary>()
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    let active = true
    void getQuizChangesAction({ ownerId, sessionId }).then(
      (value) => {
        if (active) { setResult(value) }
      },
      () => {
        if (active) { setResult(null) }
      },
    )
    return () => {
      active = false
    }
  }, [ownerId, sessionId, retry])
  const name = (code: PersonalityTypeCode) =>
    isFocusScale(code) ? t(`scales.${code}.label`) : getScaleName(code, { audience: 'user' }, ru)
  function scale(code: PersonalityTypeCode) {
    return (
      <Link
        className="hz-link"
        href={CHARACTER_CODES.includes(code) ? '/profile#trait-' + code : '/profile#axis-' + code}
      >
        {name(code)}
      </Link>
    )
  }

  if (result === undefined) {
    return <p role="status" className="hz-note">{ru ? 'Сравниваем две порции…' : 'Comparing the two batches…'}</p>
  }
  if (!result) {
    return (
      <div role="status" className="hz-row">
        <p className="hz-note">{ru ? 'Сравнение пока недоступно.' : 'Comparison is unavailable.'}</p>
        <button
          className="hz-link"
          type="button"
          onClick={() => {
            setResult(undefined)
            setRetry((r) => r + 1)
          }}
        >
          {ru ? 'Повторить сравнение' : 'Retry comparison'}
        </button>
      </div>
    )
  }
  if (result.kind === 'incompatible') {
    return (
      <p className="hz-note">
        {ru
          ? 'Методика изменилась. Эти результаты нельзя сопоставить.'
          : 'The method changed. These results cannot be compared.'}
      </p>
    )
  }
  const { growth, score, insight, chapter, pending } = result
  if (!growth && !score && !insight && !chapter) {
    return (
      <p className="hz-note">
        {ru ? 'Пока нет сопоставимых изменений в профиле.' : 'No comparable changes to your profile yet.'}
      </p>
    )
  }
  return (
    <div aria-live="polite">
      <h2 className="hz-title">{ru ? 'Что нового в профиле' : 'What’s new in your profile'}</h2>
      {growth && (
        <p className="hz-copy">
          {scale(growth.code)} · {ru ? 'Ответов' : 'Answers'} {growth.before} → {growth.after}
        </p>
      )}
      {score && (
        <p className="hz-copy">
          {scale(score.code)} · {ru ? 'Балл' : 'Score'} {formatProfilePercent(score.before, locale)} →{' '}
          {formatProfilePercent(score.after, locale)}
        </p>
      )}
      {insight && (
        <p className="hz-copy">
          {insight.tentative
            ? (ru ? 'Предварительное сочетание' : 'Tentative combination')
            : (ru ? 'Новое сочетание' : 'New combination')} ·{' '}
          <Link href={'/profile#scene-' + insight.id} className="hz-link">
            {insightCopy[ru ? 'ru' : 'en'][insight.id].title}
          </Link>
        </p>
      )}
      {chapter && (
        <p className="hz-copy">
          {ru ? 'Теперь хватает данных для главы' : 'Enough answers for a guide chapter'} ·{' '}
          <Link href={'/profile#guide-' + chapter.id} className="hz-link">
            {SCENE_COPY[ru ? 'ru' : 'en'][chapter.id as GuideTopic].title}
          </Link>
        </p>
      )}
      {pending && (
        <p className="hz-note">
          {ru ? 'Пока мало ответов' : 'Too few answers yet'} · {scale(pending.code)} ({pending.count})
        </p>
      )}
    </div>
  )
}
