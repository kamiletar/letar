'use client'

import { Box, Button, Container, Heading, Text, VStack } from '@chakra-ui/react'
import { useLocale, useTranslations } from 'next-intl'
import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { getQuizSignInHref } from '../_lib/quiz-navigation'

interface QuizGuidanceProps {
  isAuthenticated: boolean
  onContinue: () => void
}

/** Короткая инструкция перед вопросами; вход остаётся добровольным. */
export function QuizGuidance({ isAuthenticated, onContinue }: QuizGuidanceProps) {
  const t = useTranslations('quiz.guidance')
  const locale = useLocale()
  const headingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  return (
    <Container
      id="quiz-guidance"
      maxW="2xl"
      pt={{ base: 8, md: 14 }}
      pb="calc(var(--letar-cookie-banner-height, 0px) + 2rem)"
    >
      <VStack gap={6} align="stretch">
        <Heading ref={headingRef} tabIndex={-1} size="xl">{t('title')}</Heading>
        <Box p={{ base: 5, md: 6 }} borderRadius="xl" bg="bg.subtle" borderWidth="1px" borderColor="border">
          <VStack asChild align="start" pl={5} gap={2} listStyleType="disc">
            <ul>
              <li>{t('answer')}</li>
              <li>{t('skip')}</li>
              <li>{t('advance')}</li>
            </ul>
          </VStack>
        </Box>
        <details>
          <Box asChild cursor="pointer" color="brand.fg" fontWeight="semibold">
            <summary>{t('learnMore')}</summary>
          </Box>
          <Text mt={2} color="fg.muted">{t('details')}</Text>
        </details>
        {!isAuthenticated && (
          <VStack gap={2} align="start">
            <Text color="fg.muted">{t('guestChoice')}</Text>
            <Box asChild color="brand.fg" textDecoration="underline">
              <Link href={getQuizSignInHref(locale, 'guidance')}>{t('signIn')}</Link>
            </Box>
          </VStack>
        )}
        <Button
          size="lg"
          colorPalette="brand"
          alignSelf={{ base: 'stretch', sm: 'center' }}
          minW="12rem"
          onClick={onContinue}
        >
          {t('continue')}
        </Button>
      </VStack>
    </Container>
  )
}
