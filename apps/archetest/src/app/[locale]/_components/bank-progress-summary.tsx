import { Box, HStack, Progress, Text, VStack } from '@chakra-ui/react'
import { useLocale, useTranslations } from 'next-intl'
import { useId } from 'react'
import { LuTrendingUp } from 'react-icons/lu'
import type { QuizProgress } from '../_actions/quiz.action'
import { formatProfilePercent } from '../_lib/profile-sections'

export type BankProgress = Pick<
  QuizProgress,
  | 'totalAnswered'
  | 'totalQuestions'
  | 'coveragePercent'
  | 'availableCount'
  | 'hasOnlyUpdatedQuestions'
  | 'sessionsCount'
>

export function BankProgressSummary({ progress }: { progress: BankProgress }) {
  const locale = useLocale()
  const t = useTranslations('quiz')
  const labelId = useId()
  const { totalAnswered, totalQuestions, coveragePercent, availableCount, hasOnlyUpdatedQuestions, sessionsCount } =
    progress

  return (
    <Box w="full" className="hz-panel">
      <VStack align="stretch" gap="3">
        <HStack gap="2" fontWeight="bold">
          <LuTrendingUp aria-hidden />
          <Text id={labelId}>{t('intro.yourProgress')}</Text>
        </HStack>
        <HStack justify="space-between" flexWrap="wrap">
          <Text fontSize="sm" color="fg.muted">
            {t('coverage.completed', { answered: totalAnswered, total: totalQuestions })}
          </Text>
          <Text fontSize="sm" fontWeight="bold" color="var(--hz-self)">
            {formatProfilePercent(coveragePercent, locale)}
          </Text>
        </HStack>
        <Progress.Root value={coveragePercent} size="sm" colorPalette="brand">
          <Progress.Track bg="var(--hz-rule)" borderRadius="full" aria-labelledby={labelId}>
            <Progress.Range bg="var(--hz-self)" borderRadius="full" />
          </Progress.Track>
        </Progress.Root>
        <Text fontSize="sm" color="fg.muted">
          {availableCount <= 0
            ? t('intro.allAnswered')
            : hasOnlyUpdatedQuestions
            ? t('intro.updatedAvailable')
            : t('intro.moreAvailable', { count: availableCount })}
        </Text>
        {sessionsCount > 0 && (
          <Text fontSize="xs" color="fg.muted">{t('intro.sessionsCompleted', { count: sessionsCount })}</Text>
        )}
      </VStack>
    </Box>
  )
}
