'use client'

import { Link } from '@/i18n/navigation'
import { Box, Heading, Text, VStack } from '@chakra-ui/react'
import { useFormatter, useLocale, useTranslations } from 'next-intl'
import { ALL_SCALE_CODES, getScaleName } from '../../_data/personality-types'
import {
  findRecentCoverageChanges,
  findRecentProfileChange,
  type ProfileHistorySnapshot,
} from '../../_lib/profile-history'
import {
  canInterpretProfileScale,
  formatProfilePercent,
  getProfileScale,
  isFocusScale,
} from '../../_lib/profile-sections'
import type { QuizScores } from '../../_lib/scoring-core'

export function ProfileChangeSummary({ current, snapshots }: {
  current: Pick<QuizScores, 'normalized' | 'relevantCounts' | 'confidence'>
  snapshots: readonly ProfileHistorySnapshot[]
}) {
  const t = useTranslations('profilePage.summary')
  const history = useTranslations('history')
  const sections = useTranslations('profileSections')
  const format = useFormatter()
  const locale = useLocale()
  const dayKey = (date: Date) => format.dateTime(date, { dateStyle: 'medium' })
  const change = findRecentProfileChange(snapshots, ALL_SCALE_CODES, dayKey)
  const nowCovered = findRecentCoverageChanges(snapshots, ALL_SCALE_CODES, dayKey)
  const insufficient = ALL_SCALE_CODES.filter((code) => {
    const row = getProfileScale(code, current.normalized, current.relevantCounts, current.confidence)
    return row.score !== null && row.answered !== null && !canInterpretProfileScale(row)
  }).length
  if (!change && !nowCovered.length && !insufficient) { return null }

  const name = (code: typeof ALL_SCALE_CODES[number]) =>
    isFocusScale(code) ? sections(`scales.${code}.label`) : getScaleName(code, { audience: 'user' }, locale === 'ru')
  return (
    <Box asChild w="full" maxW="5xl" p={{ base: '4', md: '5' }} borderWidth="1px" borderRadius="lg">
      <section aria-labelledby="profile-change-summary">
        <VStack align="stretch" gap="2">
          <Heading asChild size="md">
            <h2 id="profile-change-summary">{t('title')}</h2>
          </Heading>
          {change && (
            <>
              <Text>
                {t('change', {
                  scale: name(change.code),
                  before: formatProfilePercent(change.earlier.score, locale),
                  after: formatProfilePercent(change.later.score, locale),
                  difference: history('points', {
                    value: format.number(Number(change.difference.toFixed(1)), { signDisplay: 'exceptZero' }),
                  }),
                })}
              </Text>
              <Text color="fg.muted">{t('context')}</Text>
              <Box
                asChild
                textDecoration="underline"
                minH="44px"
                display="inline-flex"
                alignItems="center"
                alignSelf="start"
              >
                <Link href="/history#recent-profile-change">{history('whatChanged')}</Link>
              </Box>
            </>
          )}
          {nowCovered.length > 0 && <Text>{t('covered', { scales: format.list(nowCovered.map(name)) })}</Text>}
          {insufficient > 0 && (
            <Text>
              {t('insufficient', { count: insufficient })}{' '}
              <Box asChild textDecoration="underline">
                <a href="#report-traits">{t('details')}</a>
              </Box>
            </Text>
          )}
        </VStack>
      </section>
    </Box>
  )
}
