import { getSession } from '@/lib/auth'
import type { Metadata } from 'next'
import { setRequestLocale } from 'next-intl/server'
import { getQuizProgressAction } from '../_actions/quiz.action'
import { QUESTION_BANK_VERSION } from '../_data/question-bank-version'
import { SCORING_VERSION } from '../_lib/scoring-core'
import { makeGuideInput } from './guide-input'
import { GuideRoute } from './guide-route'

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  return { title: locale === 'en' ? 'A guide to me' : 'Инструкция ко мне', robots: { index: false, follow: false } }
}

export default async function GuidePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  const lang = locale === 'en' ? 'en' : 'ru'
  const session = await getSession()
  const owner = session?.user?.id ?? null
  if (!owner) {
    return (
      <main>
        <GuideRoute key="guest" owner={null} lang={lang} input={null} />
      </main>
    )
  }
  const progress = await getQuizProgressAction().catch(() => null)
  const cumulative = progress?.cumulativeScores
  const methodology = progress?.reportMethodology
  const input = cumulative && makeGuideInput({
    source: 'cumulative',
    date: methodology?.calculatedAt ?? null,
    bankVersion: methodology?.bankVersion ?? QUESTION_BANK_VERSION,
    scoringVersion: methodology?.scoringVersion ?? SCORING_VERSION,
    scores: cumulative.normalized,
    relevantCounts: cumulative.relevantCounts,
    confidence: cumulative.confidence,
  })
  return (
    <main>
      <GuideRoute key={owner} owner={owner} lang={lang} input={input ?? null} unavailable={!progress} />
    </main>
  )
}
