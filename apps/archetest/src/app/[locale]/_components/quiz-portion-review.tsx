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
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>{t(confirmDiscard ? 'discardTitle' : 'title')}</Dialog.Title>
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
              <Button variant="ghost" onClick={confirmDiscard ? () => setConfirmDiscard(false) : onCancel}>
                {t('cancel')}
              </Button>
              {confirmDiscard
                ? <Button colorPalette="red" onClick={onDiscard}>{t('discard')}</Button>
                : (
                  <>
                    <Button variant="outline" onClick={onReturn}>
                      {t(answered > 0 ? 'returnUnresolved' : 'returnFirst')}
                    </Button>
                    {answered > 0
                      ? <Button colorPalette="brand" onClick={onFinish}>{t('finish')}</Button>
                      : <Button variant="outline" onClick={() => setConfirmDiscard(true)}>{t('exit')}</Button>}
                  </>
                )}
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
