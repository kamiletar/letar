'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { Ref } from 'react'
import { LuArrowDown, LuChartNoAxesCombined } from 'react-icons/lu'
import { HorizonCover } from './horizon-cover'
import { WorkWithMeLink } from './work-with-me'
import './result-chapters.css'

export function ResultCover({ source, headingRef }: {
  source: 'session' | 'cumulative' | 'example'
  headingRef?: Ref<HTMLHeadingElement>
}) {
  const ru = useLocale() === 'ru'
  const t = useTranslations('quiz')
  const profile = useTranslations('profilePage')
  const example = useTranslations('example')
  const demo = source === 'example'
  const cumulative = source === 'cumulative'
  const title = demo ? example('title') : cumulative ? profile('title') : t('results.title')
  const split = title.lastIndexOf(' ')
  return (
    <HorizonCover
      variant="solo"
      id={cumulative ? 'profile-summary' : undefined}
      headingRef={headingRef}
      compactTitle={title.length > 16}
      eyebrow={demo
        ? t('intro.exampleSynthetic')
        : cumulative
        ? t('intro.cumulativeProfile')
        : (ru ? 'Результаты теста' : 'Test results')}
      title={
        <>
          {title.slice(0, split)} <em>{title.slice(split + 1)}</em>
        </>
      }
      intro={demo ? example('story') : t(cumulative ? 'portionSummary.profileCaveat' : 'portionSummary.traitCaveat')}
    >
      <a className="hz-button" href="#result-story">
        {ru ? 'Читать историю' : 'Read the story'} <LuArrowDown aria-hidden />
      </a>
      <a className="hz-link" href="#quiz-result-radar">
        <LuChartNoAxesCombined aria-hidden /> {ru ? 'К графикам' : 'View charts'}
      </a>
      {!demo && (
        <a className="hz-chip" href="#my-instruction" data-print-hide="">
          {ru ? 'Инструкция ко мне' : 'A guide to me'}
        </a>
      )}
      {!demo && <WorkWithMeLink locale={ru ? 'ru' : 'en'} />}
    </HorizonCover>
  )
}
