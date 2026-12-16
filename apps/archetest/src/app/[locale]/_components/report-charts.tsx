'use client'

import { Box, Grid, Heading, Link, Text } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import type { ComponentProps } from 'react'
import { HEXAGRAM_SCALE_CODES, type PersonalityTypeCode } from '../_data/personality-types'
import { getProfileScale } from '../_lib/profile-sections'
import { HexagramChart } from './hexagram-chart'
import { PersonalityRadarChart } from './personality-radar-chart'

type ScaleValues = Partial<Record<PersonalityTypeCode, number>>

export function ReportCharts({
  radar,
  scores,
  relevantCounts,
  radarOpen = true,
}: {
  radar: ComponentProps<typeof PersonalityRadarChart>
  scores?: ScaleValues
  relevantCounts?: ScaleValues | null
  radarOpen?: boolean
}) {
  const t = useTranslations('profileSections')
  const nav = useTranslations('quiz.resultNavigation')
  const measured = scores
    && HEXAGRAM_SCALE_CODES.every((code) => getProfileScale(code, scores, relevantCounts).score !== null)
  return (
    <Grid
      data-report-charts=""
      w="full"
      alignItems="start"
      templateColumns={{ base: 'minmax(0, 1fr)', lg: scores ? 'repeat(2, minmax(0, 1fr))' : 'minmax(0, 1fr)' }}
      gap={{ base: '4', md: '6' }}
    >
      <Box
        id="quiz-result-radar"
        display={radarOpen ? 'block' : 'none'}
        minW={0}
        tabIndex={-1}
        role="region"
        aria-label={nav('radar')}
        scrollMarginTop="6rem"
        p={{ base: '3', md: '5' }}
        borderWidth="1px"
        borderRadius="lg"
      >
        {radarOpen && <PersonalityRadarChart {...radar} />}
      </Box>
      {scores && (
        <Box p={{ base: '3', md: '5' }} minW={0} borderWidth="1px" borderRadius="lg">
          <Heading asChild size="md" mb="2" scrollMarginTop="6rem">
            <h2 id="report-hexagram" tabIndex={-1}>{t('hexagram')}</h2>
          </Heading>
          {measured
            ? <HexagramChart scores={scores} showNarrative />
            : <Text maxW="60ch" color="fg.muted" fontSize="sm">{t('hexagramPartial')}</Text>}
          <Link asChild display="inline-flex" minH="44px" alignItems="center" textDecoration="underline">
            <a href="#report-triads">{t('hexagramDetails')}</a>
          </Link>
        </Box>
      )}
    </Grid>
  )
}
