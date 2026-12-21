'use client'

import { Container, Text, VStack } from '@chakra-ui/react'
import { useLocale, useTranslations } from 'next-intl'
import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { getQuizSignInHref } from '../_lib/quiz-navigation'
import styles from './entry.module.css'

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
        <h1 ref={headingRef} tabIndex={-1} className="hz-chapter">{t('title')}</h1>
        <div className="hz-panel">
          <VStack asChild align="start" pl={5} gap={3} listStyleType="disc">
            <ul>
              <li>{t('answer')}</li>
              <li>{t('skip')}</li>
              <li>{t('advance')}</li>
            </ul>
          </VStack>
        </div>
        <details className={styles.hint}>
          <summary>{t('learnMore')}</summary>
          <Text mt={2} color="fg.muted">{t('details')}</Text>
        </details>
        {!isAuthenticated && (
          <div>
            <p className="hz-note">{t('guestChoice')}</p>
            <Link className="hz-link" href={getQuizSignInHref(locale, 'guidance')}>{t('signIn')}</Link>
          </div>
        )}
        <div>
          <button type="button" className="hz-button" onClick={onContinue}>{t('continue')}</button>
        </div>
      </VStack>
    </Container>
  )
}
