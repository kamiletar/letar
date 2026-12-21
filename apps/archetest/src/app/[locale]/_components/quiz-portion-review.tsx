'use client'

import { Button, Dialog, Portal, Text } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

interface QuizPortionReviewProps {
  answered: number
  skipped: number
  unresolved: number
  onCancel: () => void
  onReturn: () => void
  onFinish: () => void
  onDiscard: () => void
}

export function QuizPortionReview(
  { answered, skipped, unresolved, onCancel, onReturn, onFinish, onDiscard }: QuizPortionReviewProps,
) {
  const t = useTranslations('quiz.portionReview')
  const [confirmDiscard, setConfirmDiscard] = useState(false)

  return (
    <Dialog.Root
      open
      onOpenChange={({ open }) => {
        if (!open) { onCancel() }
      }}
      size="md"
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner pb="calc(var(--letar-cookie-banner-height, 0px) + 2rem)">
          <Dialog.Content data-horizon="auto">
            <Dialog.Header>
              <Dialog.Title className="hz-title">{t(confirmDiscard ? 'discardTitle' : 'title')}</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              {confirmDiscard
                ? <Dialog.Description>{t('discardDescription')}</Dialog.Description>
                : (
                  <>
                    <Dialog.Description>{t('summary', { answered, skipped, unresolved })}</Dialog.Description>
                    <Text mt={3}>{t(answered > 0 ? 'remainingBecomeSkips' : 'requiresAnswer')}</Text>
                  </>
                )}
            </Dialog.Body>
            <Dialog.Footer flexWrap="wrap">
              <button
                type="button"
                className="hz-link"
                onClick={confirmDiscard
                  ? () => setConfirmDiscard(false)
                  : onCancel}
              >
                {t('cancel')}
              </button>
              {confirmDiscard
                ? (
                  <Button
                    colorPalette="red"
                    h="auto"
                    minH="var(--hz-target)"
                    whiteSpace="normal"
                    py="2"
                    onClick={onDiscard}
                  >
                    {t('discard')}
                  </Button>
                )
                : (
                  <>
                    <button type="button" className="hz-chip" onClick={onReturn}>
                      {t(answered > 0 ? 'returnUnresolved' : 'returnFirst')}
                    </button>
                    {answered > 0
                      ? <button type="button" className="hz-button" onClick={onFinish}>{t('finish')}</button>
                      : (
                        <button type="button" className="hz-chip" onClick={() => setConfirmDiscard(true)}>
                          {t('exit')}
                        </button>
                      )}
                  </>
                )}
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
