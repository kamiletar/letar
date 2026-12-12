'use client'

import { Box, Button, Heading, Text, VStack } from '@chakra-ui/react'
import { useLocale, useTranslations } from 'next-intl'
import { useId, useState, useSyncExternalStore } from 'react'
import type { PersonalityTypeCode } from '../_data/personality-types'
import {
  PRACTICE_BOOKMARK_CHANGED,
  readPracticeBookmark,
  removePracticeBookmark,
  resolvePracticeBookmark,
  savePracticeBookmark,
} from '../_lib/practice-bookmark'

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange)
  window.addEventListener(PRACTICE_BOOKMARK_CHANGED, onChange)
  return () => {
    window.removeEventListener('storage', onChange)
    window.removeEventListener(PRACTICE_BOOKMARK_CHANGED, onChange)
  }
}

function usePracticeBookmark(userId: string) {
  const raw = useSyncExternalStore(subscribe, () => readPracticeBookmark(userId), () => null)
  return resolvePracticeBookmark(raw)
}

export function PracticeBookmark({ userId }: { userId: string }) {
  const t = useTranslations('practiceBookmark')
  const isRu = useLocale() === 'ru'
  const headingId = useId()
  const bookmark = usePracticeBookmark(userId)
  const [failedFor, setFailedFor] = useState<string | null>(null)

  if (!bookmark) { return null }
  return (
    <VStack as="section" aria-labelledby={headingId} align="start" p="4" borderWidth="1px" borderRadius="lg">
      <Heading id={headingId} as="h2" size="sm">{t('title')}</Heading>
      <Text fontSize="sm">{isRu ? bookmark.practice.text : bookmark.practice.textEn}</Text>
      <Button
        variant="outline"
        size="sm"
        minH="44px"
        onClick={() => setFailedFor(removePracticeBookmark(userId) ? null : userId)}
      >
        {t('remove')}
      </Button>
      {failedFor === userId && <Text role="alert" fontSize="sm" color="error.fg">{t('removeError')}</Text>}
    </VStack>
  )
}

export function PracticeBookmarkButton({ userId, code, index }: {
  userId: string
  code: PersonalityTypeCode
  index: number
}) {
  const t = useTranslations('practiceBookmark')
  const bookmark = usePracticeBookmark(userId)
  const [failedFor, setFailedFor] = useState<string | null>(null)
  const saved = bookmark?.code === code && bookmark.index === index
  return (
    <Box mt="1">
      <Button
        variant="plain"
        size="sm"
        px="0"
        minH="44px"
        aria-pressed={saved}
        onClick={() => setFailedFor(savePracticeBookmark(userId, code, index) ? null : userId)}
      >
        {t('save')}
      </Button>
      {saved && failedFor !== userId && <Text role="status" fontSize="xs" color="fg.muted">{t('saved')}</Text>}
      {failedFor === userId && <Text role="alert" fontSize="xs" color="error.fg">{t('saveError')}</Text>}
    </Box>
  )
}
