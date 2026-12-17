'use client'

import { Link } from '@/i18n/navigation'
import { Box, Button, Text, VStack } from '@chakra-ui/react'
import { useLocale, useTranslations } from 'next-intl'
import { LuTrendingUp } from 'react-icons/lu'
import type { QuizProgress } from '../_actions/quiz.action'
import { getGrowthPractices } from '../_data/growth-practices'
import { formatArchetypeName, PERSONALITY_TYPES } from '../_data/personality-types'
import { getLeadingCharacterTraits, getProfileScale } from '../_lib/profile-sections'
import { Hero as TogetherHero } from '../together/ui'
import { ProfileDetails } from './profile-details'
import { ReportCharts } from './report-charts'
import { ReportPrintControls } from './report-print-controls'
import { ReportReadingLayout } from './report-reading-layout'
import { TraitReview } from './trait-review'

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
  { progress, userId, children }: { progress: QuizProgress; userId: string; children?: React.ReactNode },
) {
  const t = useTranslations('quiz.intro')
  const isRu = useLocale() === 'ru'
  const cumulative = progress.cumulativeScores
  const scores = cumulative?.normalized ?? progress.averagedScores

  if (!scores) { return <ProfileHistoryLink /> }

  const traits = getLeadingCharacterTraits(scores, cumulative?.relevantCounts, cumulative?.confidence)
  const hasPractices = traits.leaders.some(({ code }) => getGrowthPractices(code).length > 0)

  const chartData = PERSONALITY_TYPES.map((type) => {
    const scale = getProfileScale(type.code, scores, cumulative?.relevantCounts)
    return {
      type: type.code,
      label: formatArchetypeName(type, isRu),
      clinicalLabel: isRu ? type.clinical : type.clinicalEn,
      value: scale.score,
      answered: scale.answered,
    }
  })

  return (
    <VStack gap={8} w="full">
      {cumulative && (
        <Box w="full" maxW="5xl" borderRadius="2xl" borderWidth="1px" bg="bg.surface" p={{ base: 4, md: 8 }}>
          <TraitReview
            {...traits}
            evidence={progress.evidence}
            confidence={cumulative.confidence}
            userId={userId}
            cumulative
          />
        </Box>
      )}
      {children}
      <TogetherHero compact />
      <ProfileHistoryLink />
      <ReportReadingLayout summaryId="profile-summary" hasDetails={!!cumulative} hasPractices={hasPractices}>
        <ReportCharts
          radar={{
            data: chartData,
            title: t('cumulativeProfile'),
            color: 'green.500',
            confidence: cumulative?.confidence,
            showCoverage: true,
          }}
          scores={cumulative?.normalized}
          relevantCounts={cumulative?.relevantCounts}
        />
        {cumulative && (
          <ProfileDetails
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
    </VStack>
  )
}
