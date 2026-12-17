'use client'

import { Box, Button, Dialog, Heading, HStack, Portal, Text, VStack } from '@chakra-ui/react'
import { useLocale, useTranslations } from 'next-intl'
import { type RefObject, useRef, useState, useSyncExternalStore } from 'react'
import type { PersonalityTypeCode } from '../_data/personality-types'
import {
  PRACTICE_BOOKMARK_CHANGED,
  PRACTICE_OUTCOMES,
  readPracticeBookmark,
  recordPracticeOutcome,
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

function PracticeCheckIn(
  { userId, bookmark }: { userId: string; bookmark: NonNullable<ReturnType<typeof resolvePracticeBookmark>> },
) {
  const t = useTranslations('practiceBookmark')
  const [error, setError] = useState(false)
  return (
    <Box mt="4">
      <Text fontWeight="semibold" mb="2">{t('question')}</Text>
      <HStack wrap="wrap" role="group" aria-label={t('question')}>
        {PRACTICE_OUTCOMES.map((outcome) => (
          <Button
            maxW="full"
            key={outcome}
            aria-pressed={bookmark.outcome === outcome}
            variant={bookmark.outcome === outcome ? 'solid' : 'outline'}
            colorPalette="brand"
            whiteSpace="normal"
            h="auto"
            minH="44px"
            py="2"
            onClick={() => setError(!recordPracticeOutcome(userId, bookmark.code, bookmark.index, outcome))}
          >
            {t(outcome)}
          </Button>
        ))}
      </HStack>
      <Text role="status" mt="3" lineHeight="tall">
        {error ? t('saveError') : bookmark.outcome ? t(`next.${bookmark.outcome}`) : t('local')}
      </Text>
    </Box>
  )
}

export function PracticeBookmark({ userId, returnFocus, inline }: {
  inline?: boolean
  userId: string
  returnFocus: RefObject<HTMLElement | null>
}) {
  const t = useTranslations('practiceBookmark')
  const isRu = useLocale() === 'ru'
  const bookmark = usePracticeBookmark(userId)
  const [failedFor, setFailedFor] = useState<string | null>(null)
  const close = useRef<HTMLButtonElement>(null)

  if (!bookmark) { return null }
  const checkIn = <PracticeCheckIn key={userId + bookmark.code + bookmark.index} userId={userId} bookmark={bookmark} />
  if (inline) {
    return (
      <VStack
        as="section"
        overflowWrap="anywhere"
        align="stretch"
        gap="2"
        bg="bg.subtle"
        borderRadius="2xl"
        p={{ base: 4, md: 6 }}
      >
        <HStack justify="space-between" wrap="wrap">
          <Heading asChild size="xl" color="brand.fg">
            <h2>{t('title')}</h2>
          </Heading>
          <Button
            minH="44px"
            variant="plain"
            onClick={() => {
              if (removePracticeBookmark(userId)) { returnFocus.current?.focus() }
              else { setFailedFor(userId) }
            }}
          >
            {t('remove')}
          </Button>
        </HStack>
        {failedFor === userId && <Text role="alert">{t('removeError')}</Text>}
        <Text lineHeight="tall" maxW="68ch">{isRu ? bookmark.practice.text : bookmark.practice.textEn}</Text>
        {checkIn}
      </VStack>
    )
  }
  return (
    <Dialog.Root lazyMount unmountOnExit initialFocusEl={() => close.current}>
      <Dialog.Trigger asChild>
        <Button size="sm" variant="plain" minH="44px">{t('open')}</Button>
      </Dialog.Trigger>
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner pb="calc(var(--letar-cookie-banner-height, 0px) + 1rem)">
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>{t('title')}</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              <Dialog.Description>{isRu ? bookmark.practice.text : bookmark.practice.textEn}</Dialog.Description>
              {checkIn}
              {failedFor === userId && (
                <Text role="alert" mt="2" fontSize="sm" color="error.fg">{t('removeError')}</Text>
              )}
            </Dialog.Body>
            <Dialog.Footer flexWrap="wrap">
              <Button
                variant="ghost"
                minH="44px"
                onClick={() => {
                  if (removePracticeBookmark(userId)) {
                    window.requestAnimationFrame(() => returnFocus.current?.focus())
                  } else {
                    setFailedFor(userId)
                  }
                }}
              >
                {t('remove')}
              </Button>
              <Dialog.CloseTrigger asChild>
                <Button ref={close} variant="outline" position="static" minH="44px">{t('close')}</Button>
              </Dialog.CloseTrigger>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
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
        maxW="full"
        h="auto"
        py="2"
        whiteSpace="normal"
        variant="plain"
        size="sm"
        px="0"
        minH="44px"
        color={saved ? 'brand.fg' : undefined}
        aria-disabled={saved}
        aria-live="polite"
        onClick={() => {
          if (!saved) { setFailedFor(savePracticeBookmark(userId, code, index) ? null : userId) }
        }}
      >
        {saved ? t('saved') : bookmark ? t('replace') : t('save')}
      </Button>
      {!saved && failedFor === userId && <Text role="alert" fontSize="xs" color="error.fg">{t('saveError')}</Text>}
    </Box>
  )
}
