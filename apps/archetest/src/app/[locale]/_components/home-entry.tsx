'use client'

import { Link } from '@/i18n/navigation'
import { Box, Button, Grid, HStack, Text, VStack } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import { type ReactNode, useSyncExternalStore } from 'react'
import { chooseHomeAction, EMPTY_HOME_LOCAL_STATE, type HomeLocalState } from '../_lib/home-action'
import type { HomeProgress } from '../_lib/home-progress'
import { hasInvalidQuizDraft, readQuizDraft } from '../_lib/quiz-draft'
import { readPendingQuiz } from '../_lib/quiz-pending'
import { BankProgressSummary } from './bank-progress-summary'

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

export function HomeEntry({ data, intro, conditions, firstVisit, children }: {
  data: HomeProgress
  intro?: ReactNode
  conditions?: ReactNode
  firstVisit?: ReactNode
  children: ReactNode
}) {
  const t = useTranslations('home')
  const quiz = useTranslations('quiz.intro')
  const signal = useSyncExternalStore(subscribe, () => getBrowserSignal(data), getServerSignal)
  const local: HomeLocalState = signal === 'preview' || signal === 'retry'
    ? { ...EMPTY_HOME_LOCAL_STATE, pending: signal }
    : { ...EMPTY_HOME_LOCAL_STATE, draft: signal }
  const action = chooseHomeAction(data, local)

  return (
    <Grid
      gap={{ base: '6', lg: '8' }}
      alignItems="start"
      templateColumns={{
        base: 'minmax(0, 1fr)',
        lg: action.collapseExample ? 'minmax(0, 1fr)' : 'minmax(0, 3fr) minmax(0, 2fr)',
      }}
    >
      <VStack minW="0" align="stretch" gap="4">
        {intro}
        {!action.collapseExample && firstVisit}
        {data.progress && !data.unavailable && <BankProgressSummary progress={data.progress} />}
        {data.unavailable && <Text role="status" color="fg.muted">{t('progressUnavailable')}</Text>}
        {conditions}
        <HStack gap="3" flexWrap="wrap">
          <Button asChild colorPalette="brand" minH="44px" h="auto" py="2" whiteSpace="normal">
            <Link href={action.href} prefetch={false}>
              {action.key === 'updated' ? quiz('answerUpdated') : t(`action.${action.key}`)}
            </Link>
          </Button>
          {action.showProfile && (
            <Button asChild variant="plain" minH="44px" h="auto" py="2" whiteSpace="normal">
              <Link href="/profile" prefetch={false}>{t('action.profile')}</Link>
            </Button>
          )}
        </HStack>
      </VStack>
      {action.collapseExample
        ? (
          <Box asChild borderWidth="1px" borderRadius="xl" bg="bg.subtle">
            <details>
              <Box asChild px="4" py="3" minH="44px" cursor="pointer" fontWeight="semibold">
                <summary>{quiz('exampleSummary')}</summary>
              </Box>
              <Box px="4" pb="4">{children}</Box>
            </details>
          </Box>
        )
        : <Box p={{ base: '4', md: '6' }} borderWidth="1px" borderRadius="xl" bg="bg.subtle">{children}</Box>}
    </Grid>
  )
}
