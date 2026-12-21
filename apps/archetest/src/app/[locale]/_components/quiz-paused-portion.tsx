'use client'

import { Button, Container, Dialog, HStack, Portal, Text, VStack } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState } from 'react'

export function QuizPausedPortion(
  { number, temporary, onResume, onReset }: {
    number: number
    temporary: boolean
    onResume: () => void
    onReset: () => void
  },
) {
  const t = useTranslations('quiz.pause')
  const headingRef = useRef<HTMLHeadingElement>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  return (
    <Container maxW="md" pt={8} pb="calc(var(--letar-cookie-banner-height, 0px) + 2rem)">
      <VStack gap={4} textAlign="center">
        <h1 className="hz-chapter" ref={headingRef} tabIndex={-1}>{t('title')}</h1>
        <Text>{t('rest')}</Text>
        {!temporary && <Text color="fg.muted">{t('local')}</Text>}
        {temporary && <Text role="status" color="warning.fg">{t('temporary')}</Text>}
        <HStack wrap="wrap" justify="center">
          <button type="button" className="hz-button" onClick={onResume}>
            {t('resume', { number })}
          </button>
          <button type="button" className="hz-chip" onClick={() => setConfirmReset(true)}>{t('reset')}</button>
        </HStack>
      </VStack>
      <Dialog.Root open={confirmReset} onOpenChange={({ open }) => setConfirmReset(open)} size="md">
        <Portal>
          <Dialog.Backdrop />
          <Dialog.Positioner pb="calc(var(--letar-cookie-banner-height, 0px) + 2rem)">
            <Dialog.Content data-horizon="auto">
              <Dialog.Header>
                <Dialog.Title className="hz-title">{t('resetTitle')}</Dialog.Title>
              </Dialog.Header>
              <Dialog.Body>
                <Dialog.Description>{t('resetDescription')}</Dialog.Description>
              </Dialog.Body>
              <Dialog.Footer flexWrap="wrap">
                <button type="button" className="hz-link" onClick={() => setConfirmReset(false)}>{t('cancel')}</button>
                <Button
                  colorPalette="red"
                  h="auto"
                  minH="var(--hz-target)"
                  whiteSpace="normal"
                  py="2"
                  onClick={onReset}
                >
                  {t('discard')}
                </Button>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </Container>
  )
}
