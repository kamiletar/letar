'use client'

import { Button, Container, Dialog, Heading, HStack, Portal, Text, VStack } from '@chakra-ui/react'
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
        <Heading ref={headingRef} tabIndex={-1} size="lg">{t('title')}</Heading>
        <Text>{t('rest')}</Text>
        {!temporary && <Text color="fg.muted">{t('local')}</Text>}
        {temporary && <Text role="status" color="warning.fg">{t('temporary')}</Text>}
        <HStack wrap="wrap" justify="center">
          <Button
            size="lg"
            maxW="full"
            whiteSpace="normal"
            py="2"
            h="auto"
            minH="44px"
            colorPalette="brand"
            onClick={onResume}
          >
            {t('resume', { number })}
          </Button>
          <Button size="lg" variant="ghost" onClick={() => setConfirmReset(true)}>{t('reset')}</Button>
        </HStack>
      </VStack>
      <Dialog.Root open={confirmReset} onOpenChange={({ open }) => setConfirmReset(open)} size="md">
        <Portal>
          <Dialog.Backdrop />
          <Dialog.Positioner pb="calc(var(--letar-cookie-banner-height, 0px) + 2rem)">
            <Dialog.Content>
              <Dialog.Header>
                <Dialog.Title>{t('resetTitle')}</Dialog.Title>
              </Dialog.Header>
              <Dialog.Body>
                <Dialog.Description>{t('resetDescription')}</Dialog.Description>
              </Dialog.Body>
              <Dialog.Footer flexWrap="wrap">
                <Button variant="ghost" onClick={() => setConfirmReset(false)}>{t('cancel')}</Button>
                <Button colorPalette="red" onClick={onReset}>{t('discard')}</Button>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </Container>
  )
}
