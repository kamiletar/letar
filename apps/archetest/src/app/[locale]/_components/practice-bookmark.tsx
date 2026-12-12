'use client'

import { Box, Button, Dialog, Portal, Text } from '@chakra-ui/react'
import { useLocale, useTranslations } from 'next-intl'
import { type RefObject, useRef, useState, useSyncExternalStore } from 'react'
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

export function PracticeBookmark({ userId, returnFocus }: {
  userId: string
  returnFocus: RefObject<HTMLButtonElement | null>
}) {
  const t = useTranslations('practiceBookmark')
  const isRu = useLocale() === 'ru'
  const bookmark = usePracticeBookmark(userId)
  const [failedFor, setFailedFor] = useState<string | null>(null)
  const close = useRef<HTMLButtonElement>(null)

  if (!bookmark) { return null }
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
