'use client'

import { Link } from '@/i18n/navigation'
import { Box, Container, HStack, Text, VStack } from '@chakra-ui/react'
import { StickyActionBar } from '@letar/ui'
import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState } from 'react'
import { LuChartNoAxesCombined } from 'react-icons/lu'
import { acceptDisclaimerAction } from '../_actions/disclaimer.action'
import type { QuizProgress } from '../_actions/quiz.action'
import { DISCLAIMER_CONSENT_KEY } from '../_data/disclaimer'
import { BankProgressSummary } from './bank-progress-summary'
import { DisclaimerConsentCheckbox, DisclaimerSummary } from './disclaimer-consent'
import { LegacyExpressResult } from './legacy-express-result'
import { PracticeBookmark } from './practice-bookmark'
import { ScoringUpdateNotice } from './scoring-update-notice'
import { STICKY_BAR_BLEED } from './sticky-bar-bleed'

interface QuizIntroProps {
  onStart: () => void
  onRetrySave?: () => void
  onAcknowledgeNotice?: () => Promise<boolean>
  invalidDraft?: boolean
  bankUnavailable?: boolean
  isAuthenticated: boolean
  userId?: string | null
  questionCount: number
  /** Прогресс пользователя (null для неавторизованных / первый раз) */
  progress?: QuizProgress | null
  /** Дисклеймер уже принят (из БД) */
  initialDisclaimerAccepted?: boolean
}

export function QuizIntro({
  onStart,
  onRetrySave,
  onAcknowledgeNotice,
  invalidDraft,
  bankUnavailable,
  isAuthenticated,
  userId,
  questionCount,
  progress,
  initialDisclaimerAccepted,
}: QuizIntroProps) {
  const t = useTranslations('quiz')
  const startButton = useRef<HTMLButtonElement>(null)
  const exitLink = useRef<HTMLAnchorElement>(null)
  const noQuestions = questionCount === 0 && !bankUnavailable
  const returnFocus = noQuestions ? exitLink : startButton
  // Дефолт совпадает на сервере и при первом клиентском рендере — localStorage
  // читается только в useEffect ниже, иначе гидратация "поженит" DOM с чужим
  // значением и клик по чекбоксу перестанет срабатывать
  // (см. .claude/docs/ssr-hydration-persisted-state.md)
  const [disclaimerAccepted, setDisclaimerAccepted] = useState(() => Boolean(initialDisclaimerAccepted))

  // Приоритет: сервер (БД) → localStorage — подтягиваем сохранённое согласие после монтирования
  useEffect(() => {
    if (initialDisclaimerAccepted) { return }
    try {
      if (localStorage.getItem(DISCLAIMER_CONSENT_KEY) === '1') {
        // oxlint-disable-next-line react/set-state-in-effect
        setDisclaimerAccepted(true)
      }
    } catch {
      // Без localStorage согласие можно подтвердить на текущем экране.
    }
  }, [initialDisclaimerAccepted])

  // Сохраняем согласие в localStorage + БД
  useEffect(() => {
    if (disclaimerAccepted && !noQuestions) {
      try {
        localStorage.setItem(DISCLAIMER_CONSENT_KEY, '1')
      } catch {
        // В этой вкладке продолжает действовать состояние выбранного согласия.
      }
      // Сохраняем в БД (fire and forget)
      acceptDisclaimerAction().catch(() => {
        /* fire and forget */
      })
    }
  }, [disclaimerAccepted, noQuestions])

  const hasProgress = progress && progress.totalAnswered > 0

  return (
    <Container maxW="3xl" pt={{ base: 8, lg: 12 }} pb={0}>
      <VStack
        gap={6}
        align="stretch"
        minW={0}
        pb="calc(var(--letar-sticky-actionbar-height, 0px) + var(--letar-cookie-banner-height, 0px) + 1rem)"
      >
        <Box>
          <h1 className="hz-chapter">{t('intro.testTitle')}</h1>
          {(!noQuestions || !hasProgress) && (
            <Text mt="3" color="fg.muted" role={noQuestions ? 'status' : undefined}>
              {bankUnavailable
                ? t('intro.bankUnavailable')
                : noQuestions
                ? t('intro.allAnswered')
                : t(isAuthenticated ? 'intro.portion' : 'intro.guestPortion', { count: questionCount })}
            </Text>
          )}
        </Box>
        {!noQuestions && !bankUnavailable && !invalidDraft && (
          <Box className="hz-voice" borderColor="var(--hz-action)">
            <p className="hz-copy">{t('intro.approach')}</p>
          </Box>
        )}
        <LegacyExpressResult isAuthenticated={isAuthenticated} />
        {isAuthenticated && progress?.scoringNotice && onAcknowledgeNotice && (
          <ScoringUpdateNotice
            scales={progress.scoringNotice}
            acknowledge={onAcknowledgeNotice}
            onConfirmed={() => returnFocus.current?.focus()}
          />
        )}
        {onRetrySave && (
          <button type="button" className="hz-chip" onClick={onRetrySave}>
            {t('container.retry')}
          </button>
        )}
        {invalidDraft && <Text role="status" color="fg.muted">{t('intro.invalidDraft')}</Text>}

        {hasProgress && <BankProgressSummary progress={noQuestions ? { ...progress, availableCount: 0 } : progress} />}

        {/* Сводка дисклеймера (скрываем если уже принято ранее); чекбокс — в StickyActionBar ниже */}
        {!noQuestions && !disclaimerAccepted && <DisclaimerSummary />}

        {!noQuestions && (
          <div>
            <Link className="hz-link" href="/example">{t('intro.exampleLink')}</Link>
          </div>
        )}
      </VStack>

      {/* Липкая панель: чекбокс согласия (пока не принято) + CTA, всегда вместе на экране (UX-фикс 2026-07-29) */}
      <StickyActionBar bg="var(--hz-page)" {...STICKY_BAR_BLEED}>
        <VStack gap={3} w="100%">
          {!noQuestions && !disclaimerAccepted && (
            <DisclaimerConsentCheckbox accepted={disclaimerAccepted} onChange={setDisclaimerAccepted} />
          )}
          <HStack gap={3} justify="center" w="100%" flexWrap="wrap">
            {noQuestions
              ? (
                <Link
                  className="hz-button"
                  prefetch={false}
                  ref={exitLink}
                  href={isAuthenticated && hasProgress ? '/profile' : '/example'}
                >
                  {isAuthenticated && hasProgress ? t('myProfile') : t('intro.exampleLink')}
                </Link>
              )
              : (
                <button
                  type="button"
                  ref={startButton}
                  className="hz-button"
                  onClick={onStart}
                  disabled={!disclaimerAccepted}
                >
                  {bankUnavailable
                    ? t('intro.retryBank')
                    : invalidDraft
                    ? t('intro.discardDraft')
                    : progress?.hasOnlyUpdatedQuestions
                    ? t('intro.answerUpdated')
                    : hasProgress
                    ? t('intro.continue')
                    : t('start')}
                </button>
              )}
            {!noQuestions && isAuthenticated && (
              <Link className="hz-chip" href="/profile" prefetch={false}>
                <LuChartNoAxesCombined aria-hidden />
                {t('myProfile')}
              </Link>
            )}
          </HStack>
          {isAuthenticated && userId && <PracticeBookmark key={userId} userId={userId} returnFocus={returnFocus} />}
        </VStack>
      </StickyActionBar>
    </Container>
  )
}
