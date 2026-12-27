'use client'

import { useLocale, useTranslations } from 'next-intl'
import { LuArrowRight } from 'react-icons/lu'
import { getExperience } from '../_data/experience-chapters'
import { type Theme, topics } from '../_lib/experience-topics'
import {
  canPreviewScale,
  formatProfilePercent,
  getProfileDefinitionKey,
  getProfileScale,
  isPreliminaryScale,
} from '../_lib/profile-sections'
import { CopyChoice } from './copy-choice'
import { AddPhrase, StoryPages } from './portrait-book'
import { RoleIllustration } from './role-illustration'
import { ChapterReading } from './synthesis-traits'
import type { TraitReviewProps } from './trait-review'

type Props = Pick<TraitReviewProps, 'charts' | 'confidence'> & { theme: Theme }

export function ExperienceChapter({ theme, charts, confidence }: Props) {
  const lang = useLocale() === 'ru' ? 'ru' : 'en'
  const ru = lang === 'ru'
  const t = useTranslations('profileSections')
  const topic = topics.find((row) => row.id === theme)!
  const chapter = getExperience(theme, lang)
  const triad = theme === 'light' || theme === 'dark'
  const state = theme === 'energy' || theme === 'interest'
  return (
    <article className="synthesis-trait-chapter ym-hide-content" data-print-hide="">
      <p className="hz-kicker">
        <span>{state && t('states') + ' · '}{topic[lang][0]}</span>
      </p>
      <h2 className="hz-chapter">{topic[lang][1]}</h2>
      <p className="hz-copy">{chapter.intro}</p>
      {chapter.urgent && (
        <p data-urgent="" className="hz-copy">
          <strong>{ru ? 'Когда помощь нужна срочно. ' : 'When to get urgent help. '}</strong>
          {chapter.urgent}
        </p>
      )}
      {topic.codes.length === 0
        ? (
          <aside className="book-accept" data-general="">
            <p className="hz-copy">
              {ru
                ? 'Эта глава для самостоятельного чтения. Экспериментальная шкала не входит в личный портрет.'
                : 'For independent reading. The experimental scale is outside your personal portrait.'}
            </p>
            <p className="hz-note">{chapter.limit}</p>
          </aside>
        )
        : (
          <section>
            <h3 className="hz-title">{ru ? 'Что видно по вашим ответам' : 'What your answers show'}</h3>
            {topic.codes.map((code) => {
              const scale = getProfileScale(code, charts.scores ?? {}, charts.relevantCounts, confidence)
              const title = t(getProfileDefinitionKey(code))
              if (!canPreviewScale(scale) || scale.score === null || scale.answered === null) {
                return (
                  <p key={code} className="hz-note book-passage">
                    {code} · {title} {scale.answered === null ? t('answerCountsUnavailable') : t('noData')}
                  </p>
                )
              }
              return (
                <a key={code} className="synthesis-row" href={'#axis-' + code}>
                  <span>
                    {title}
                    <small className="hz-note">
                      {code} · {formatProfilePercent(scale.score, lang)} · {t('answered', { count: scale.answered })}
                      {isPreliminaryScale(scale) && (ru ? ' · предварительно' : ' · preliminary')}
                    </small>
                  </span>
                  <LuArrowRight aria-hidden />
                </a>
              )
            })}
            <p className="hz-note book-passage">
              {triad
                ? (ru
                  ? 'Процент отражает долю баллов за выбранные ответы.'
                  : 'Percentages reflect points from your answers.')
                : ru
                ? 'Процент показывает долю баллов за выбранные ответы. По нему нельзя поставить или исключить диагноз.'
                : 'Percentages reflect points from your answers. They cannot establish or rule out a diagnosis.'}{' '}
              {chapter.limit}
            </p>
          </section>
        )}
      {chapter.parts && (
        <section>
          <h3 className="hz-title">{ru ? 'Три шкалы в жизни' : 'Three scales in daily life'}</h3>
          {chapter.parts.map(([label, example, question]) => (
            <details data-triad-part="" key={label} className="book-fold">
              <summary>{label}</summary>
              <div className="book-passage">
                <p className="hz-copy">{example}</p>
                <p className="hz-quote">{question}</p>
              </div>
            </details>
          ))}
          <p className="hz-note book-passage">
            {ru
              ? 'SAD и MAS на внешнем кольце показаны отдельно. Они не входят в эти шесть шкал.'
              : 'SAD and MAS on the outer ring are separate from the six triad scales.'}
          </p>
          <a className="hz-link" href="#report-hexagram">
            {ru ? 'Открыть график триад' : 'View triad chart'} <LuArrowRight aria-hidden />
          </a>
        </section>
      )}
      <StoryPages
        story={chapter}
        sceneKey={theme}
        kind={state ? 'state' : 'needs'}
        header={
          <header>
            <RoleIllustration code={theme} />
            <div>
              <p className="hz-kicker">{ru ? 'Пример из жизни' : 'An everyday example'}</p>
              <h3 className="hz-title">{chapter.title}</h3>
              <p className="hz-copy">{chapter.example}</p>
            </div>
          </header>
        }
      />
      <div className="chapter-example">
        <h3 className="hz-title">{ru ? 'Что можно попробовать' : 'Something to try'}</h3>
        <p className="hz-copy">{chapter.step}</p>
        {chapter.quotes.map((phrase, i) => (
          <aside key={phrase} data-horizon="chapter">
            <p className="hz-kicker">
              {i === 0
                ? (ru ? 'Можно сказать так' : 'One way to say it')
                : theme === 'dark'
                ? (ru ? 'Как вернуть человеку выбор' : 'Restoring a choice')
                : (ru ? 'Как попросить о поддержке' : 'Asking for support')}
            </p>
            <blockquote className="hz-quote">{phrase}</blockquote>
            <div className="hz-row">
              <CopyChoice value={phrase} />
              <AddPhrase text={phrase} topic={2} />
            </div>
          </aside>
        ))}
      </div>
      <ChapterReading
        chapter={chapter}
        triad={triad || !['focus', 'senses', 'rhythm', 'energy', 'interest'].includes(theme)}
      />
      <div className="hz-row">
        {triad && (
          <a href={theme === 'light' ? '#reading-dark' : '#reading-light'} className="hz-link">
            {ru ? 'Та же смена в субботу' : 'The same Saturday shift'} ·{' '}
            {theme === 'light' ? (ru ? 'Тёмная триада' : 'Dark triad') : (ru ? 'Светлая триада' : 'Light triad')}
          </a>
        )}
        <a href="#guide-card" className="hz-link">{ru ? 'Карточка для близких' : 'My card for others'}</a>
        <a href="#beyond-character" className="hz-link">{ru ? 'Все главы' : 'All chapters'}</a>
      </div>
    </article>
  )
}
