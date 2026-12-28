'use client'

import { Link } from '@/i18n/navigation'
import { Box, Button, Text, VStack } from '@chakra-ui/react'
import { useLocale, useTranslations } from 'next-intl'
import { LuTrendingUp } from 'react-icons/lu'
import type { QuizProgress } from '../_actions/quiz.action'
import { getGrowthPractices } from '../_data/growth-practices'
import { getPersonalCharacterTraits } from '../_lib/profile-sections'
import { buildResultReport } from '../_lib/result-report'
import { Hero as TogetherHero } from '../together/ui'
import { CoverageSummary, useGuideForecast } from './guide-progress'
import { ProfileDetails } from './profile-details'
import { ReportPrintControls } from './report-print-controls'
import { ReportReadingLayout } from './report-reading-layout'
import { SynthesisProfile } from './synthesis-profile'
import { WorkWithMe } from './work-with-me'

export function ProfileHistoryLink() {
  const t = useTranslations('history')
  return (
    <Button asChild variant="outline" colorPalette="brand" minH="44px">
      <Link href="/history">
        <LuTrendingUp aria-hidden />
        {t('title')}
      </Link>
    </Button>
  )
}

const REPORT_ID = 'cumulative-result-report'

export function CumulativeProfile(
  { progress, userId, children, cover }: {
    progress: QuizProgress
    userId: string
    children?: React.ReactNode
    cover?: React.ReactNode
  },
) {
  const t = useTranslations('quiz.intro')
  const isRu = useLocale() === 'ru'
  const cumulative = progress.cumulativeScores
  const forecast = useGuideForecast(cumulative ? userId : null)
  const scores = cumulative?.normalized ?? progress.averagedScores

  if (!scores) { return <ProfileHistoryLink /> }

  const traits = getPersonalCharacterTraits(scores, cumulative?.relevantCounts, cumulative?.confidence)
  const hasPractices = traits.leaders.some(({ code }) => getGrowthPractices(code).length > 0)

  const chartData = buildResultReport({
    scores,
    relevantCounts: cumulative?.relevantCounts,
    confidence: cumulative?.confidence,
    locale: isRu ? 'ru' : 'en',
    showClinical: true,
  })
    .map((row) => ({
      type: row.code,
      label: row.label,
      clinicalLabel: row.clinical ?? undefined,
      value: row.score,
      answered: row.answered,
    }))

  return (
    <>
      <SynthesisProfile
        cover={cover}
        {...traits}
        instruction={{ source: 'cumulative', methodology: progress.reportMethodology, forecast }}
        evidence={progress.evidence}
        confidence={cumulative?.confidence}
        userId={userId}
        charts={{
          radar: {
            data: chartData,
            title: t('cumulativeProfile'),
            color: 'var(--hz-self)',
            confidence: cumulative?.confidence,
            showCoverage: true,
          },
          scores: cumulative?.normalized,
          relevantCounts: cumulative?.relevantCounts,
        }}
        work={
          <WorkWithMe
            source="cumulative"
            scores={cumulative?.normalized}
            relevantCounts={cumulative?.relevantCounts}
            confidence={cumulative?.confidence}
            locale={isRu ? 'ru' : 'en'}
          />
        }
        together={<TogetherHero compact />}
        changes={
          <VStack gap={6} w="full">
            {cumulative && <CoverageSummary forecast={forecast} lang={isRu ? 'ru' : 'en'} />}
            {children}
            <ProfileHistoryLink />
          </VStack>
        }
      >
        <div className="hz-wrap result-details">
          <ReportReadingLayout summaryId="profile-summary" hasDetails={!!cumulative} hasPractices={hasPractices}>
            {cumulative && (
              <ProfileDetails
                everyday
                scores={cumulative.normalized}
                confidence={cumulative.confidence}
                relevantCounts={cumulative.relevantCounts}
                userId={userId}
              />
            )}
            {cumulative && (
              <>
                <Text fontSize="xs" color="fg.muted" maxW="lg">{t('fadedCodes')}</Text>
                <Box id="report-export" tabIndex={-1} scrollMarginTop="6rem">
                  <ReportPrintControls
                    id={REPORT_ID}
                    source="cumulative"
                    methodology={progress.reportMethodology}
                    scores={cumulative.normalized}
                    confidence={cumulative.confidence}
                    relevantCounts={cumulative.relevantCounts}
                  />
                </Box>
              </>
            )}
          </ReportReadingLayout>
        </div>
      </SynthesisProfile>
    </>
  )
}
