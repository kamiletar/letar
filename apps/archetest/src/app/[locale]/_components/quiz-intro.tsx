'use client'

import { Link } from '@/i18n/navigation'
import { Box, Button, Container, Grid, Heading, HStack, Progress, Text, VStack } from '@chakra-ui/react'
import { StickyActionBar } from '@letar/ui'
import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useMemo, useRef, useState } from 'react'
import { LuChartNoAxesCombined, LuRadar, LuTrendingUp } from 'react-icons/lu'
import { acceptDisclaimerAction } from '../_actions/disclaimer.action'
import type { QuizProgress } from '../_actions/quiz.action'
import { DISCLAIMER_CONSENT_KEY } from '../_data/disclaimer'
import { formatArchetypeName, PERSONALITY_TYPES } from '../_data/personality-types'
import { DisclaimerConsentCheckbox, DisclaimerSummary } from './disclaimer-consent'
import { LegacyExpressResult } from './legacy-express-result'
import { PersonalityRadarChart } from './personality-radar-chart'
import { PracticeBookmark } from './practice-bookmark'
import { PrintButton } from './print-button'
import { ProfileDetails } from './profile-details'
import { ReportPdfButton } from './report-pdf-button'
import { ResultReport } from './result-report'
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

function IntroResultExample() {
  const t = useTranslations('quiz.intro')
  const details = useRef<HTMLDetailsElement>(null)

  useEffect(() => {
    if (details.current && window.matchMedia?.('(min-width: 62rem)').matches) {
      details.current.open = true
    }
  }, [])

  return (
    <Box as="details" ref={details} w="full" minW={0} borderWidth="1px" borderRadius="xl" bg="bg.subtle">
      <Box
        as="summary"
        minH="44px"
        px="5"
        py="3"
        cursor="pointer"
        fontWeight="semibold"
        _focusVisible={{ outline: 'solid 2px', outlineColor: 'brand.fg', outlineOffset: '2px' }}
      >
        {t('exampleSummary')}
      </Box>
      <VStack align="stretch" gap="4" px="5" pb="5">
        <Box
          display="grid"
          placeItems="center"
          h="32"
          bg="bg.muted"
          borderRadius="lg"
          color="fg.muted"
          aria-hidden="true"
        >
          <LuRadar size={84} />
        </Box>
        <Box>
          <Heading as="h2" size="sm">{t('examplePractice')}</Heading>
          <Text mt="1" fontSize="sm" color="fg.muted">{t('exampleExercise')}</Text>
        </Box>
      </VStack>
    </Box>
  )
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
  const history = useTranslations('history')
  const locale = useLocale()
  const isRu = locale === 'ru'
  const [showProfile, setShowProfile] = useState(false)
  const startButton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (window.location.hash === '#my-profile') {
      // oxlint-disable-next-line react/set-state-in-effect
      setShowProfile(true)
    }
  }, [])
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
    if (disclaimerAccepted) {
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
  }, [disclaimerAccepted])

  const hasProgress = progress && progress.totalAnswered > 0
  const hasCumulativeScores = progress?.cumulativeScores !== null && progress?.cumulativeScores !== undefined

  const chartData = useMemo(() => {
    const scoresSource = progress?.cumulativeScores?.normalized ?? progress?.averagedScores
    if (!scoresSource) {
      return undefined
    }
    return PERSONALITY_TYPES.map((type) => {
      return {
        type: type.code,
        label: formatArchetypeName(type, isRu),
        clinicalLabel: isRu ? type.clinical : type.clinicalEn,
        value: scoresSource[type.code] ?? 0,
      }
    })
  }, [progress, isRu])

  const confidenceData = useMemo(() => {
    return progress?.cumulativeScores?.confidence ?? null
  }, [progress])

  return (
    <Container maxW={showProfile ? '6xl' : '5xl'} pt={{ base: 8, lg: 16 }} pb={0}>
      {/* pb резервирует место под StickyActionBar (высота панели + отступ от cookie-баннера) */}
      <Grid
        gap={{ base: 6, lg: 8 }}
        alignItems="start"
        templateColumns={{
          base: 'minmax(0, 1fr)',
          lg: showProfile ? 'minmax(0, 1fr)' : 'minmax(0, 3fr) minmax(0, 2fr)',
        }}
        pb="calc(var(--letar-sticky-actionbar-height, 0px) + var(--letar-cookie-banner-height, 0px) + 1rem)"
      >
        <VStack gap={6} align="stretch" minW={0}>
          <Box>
            <Heading as="h1" size="2xl">{t('intro.title')}</Heading>
            <Text mt="3" color="fg.muted">
              {bankUnavailable
                ? t('intro.bankUnavailable')
                : t(isAuthenticated ? 'intro.portion' : 'intro.guestPortion', { count: questionCount })}
            </Text>
          </Box>
          <LegacyExpressResult isAuthenticated={isAuthenticated} />
          {isAuthenticated && progress?.scoringNotice && onAcknowledgeNotice && (
            <ScoringUpdateNotice
              scales={progress.scoringNotice}
              acknowledge={onAcknowledgeNotice}
              onConfirmed={() => startButton.current?.focus()}
            />
          )}
          {onRetrySave && (
            <Button alignSelf="start" variant="outline" onClick={onRetrySave}>
              {t('container.retry')}
            </Button>
          )}
          {invalidDraft && <Text role="status" color="fg.muted">{t('intro.invalidDraft')}</Text>}

          {/* Прогресс (для пользователей с историей) */}
          {hasProgress && (
            <Box w="100%" maxW="lg" p={5} borderRadius="lg" borderWidth="1px" borderColor="border" bg="bg.subtle">
              <VStack gap={3}>
                <HStack gap={2}>
                  <LuTrendingUp />
                  <Text fontWeight="bold">{t('intro.yourProgress')}</Text>
                </HStack>

                <HStack w="100%" justify="space-between">
                  <Text fontSize="sm" color="fg.muted">
                    {t('coverage.completed', { answered: progress!.totalAnswered, total: progress!.totalQuestions })}
                  </Text>
                  <Text fontSize="sm" fontWeight="bold" color="brand.fg">
                    {progress!.coveragePercent}%
                  </Text>
                </HStack>

                <Progress.Root value={progress!.coveragePercent} size="sm" colorPalette="brand" w="100%">
                  <Progress.Track>
                    <Progress.Range />
                  </Progress.Track>
                </Progress.Root>

                {progress!.availableCount > 0
                  ? (
                    <Text fontSize="xs" color="fg.muted">
                      {t('intro.moreAvailable', { count: progress!.availableCount })}
                    </Text>
                  )
                  : (
                    <Text fontSize="xs" color="success.fg" fontWeight="bold">
                      {t('intro.allAnswered')}
                    </Text>
                  )}

                {progress!.sessionsCount > 0 && (
                  <Text fontSize="xs" color="fg.muted">
                    {t('intro.sessionsCompleted', { count: progress!.sessionsCount })}
                  </Text>
                )}
              </VStack>
            </Box>
          )}

          {/* Сводка дисклеймера (скрываем если уже принято ранее); чекбокс — в StickyActionBar ниже */}
          {!disclaimerAccepted && <DisclaimerSummary />}

          {isAuthenticated && (
            <Box id="my-profile" scrollMarginTop="6rem">
              {showProfile && (
                <Button asChild variant="outline" colorPalette="brand" minH="44px">
                  <Link href="/history">
                    <LuTrendingUp />
                    {history('title')}
                  </Link>
                </Button>
              )}
            </Box>
          )}

          {/* Накопительный профиль */}
          {showProfile && chartData && (
            <VStack gap={8} w="100%">
              {progress?.cumulativeScores && (
                <ProfileDetails
                  scores={progress.cumulativeScores.normalized}
                  confidence={progress.cumulativeScores.confidence}
                  relevantCounts={progress.cumulativeScores.relevantCounts}
                  userId={isAuthenticated ? userId : null}
                />
              )}
              <PersonalityRadarChart
                data={chartData}
                title={t('intro.cumulativeProfile')}
                color="green.500"
                confidence={confidenceData as Record<string, string> | undefined}
              />
              {confidenceData && (
                <Text fontSize="xs" color="fg.muted" maxW="lg">
                  {t('intro.fadedCodes')}
                </Text>
              )}
              {progress?.cumulativeScores && (
                <>
                  <HStack gap="3" flexWrap="wrap">
                    <ReportPdfButton reportId="cumulative-result-report" minH="44px" />
                    <PrintButton reportId="cumulative-result-report" minH="44px" />
                  </HStack>
                  <ResultReport
                    id="cumulative-result-report"
                    source="cumulative"
                    methodology={progress.reportMethodology}
                    scores={progress.cumulativeScores.normalized}
                    confidence={progress.cumulativeScores.confidence}
                    relevantCounts={progress.cumulativeScores.relevantCounts}
                  />
                </>
              )}
            </VStack>
          )}
        </VStack>
        {!showProfile && <IntroResultExample />}
      </Grid>

      {/* Липкая панель: чекбокс согласия (пока не принято) + CTA, всегда вместе на экране (UX-фикс 2026-07-29) */}
      <StickyActionBar bg="bg" {...STICKY_BAR_BLEED}>
        <VStack gap={3} w="100%">
          {!disclaimerAccepted && (
            <DisclaimerConsentCheckbox accepted={disclaimerAccepted} onChange={setDisclaimerAccepted} />
          )}
          {
            /* На телефоне кнопки делят ширину поровну (flex: 1): прежний `w=100%` у первой
              выталкивал «Мой профиль» за край экрана и давал горизонтальный скролл */
          }
          <HStack gap={3} justify="center" w="100%">
            <Button
              ref={startButton}
              size="lg"
              colorPalette="brand"
              flex={{ base: '1', sm: 'initial' }}
              minW={{ base: 0, sm: '14rem' }}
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
            </Button>
            {(hasCumulativeScores || isAuthenticated) && (
              <Button
                size="lg"
                variant="outline"
                flex={{ base: '1', sm: 'initial' }}
                minW={0}
                aria-expanded={showProfile}
                onClick={() => setShowProfile(!showProfile)}
              >
                <LuChartNoAxesCombined />
                {t('myProfile')}
              </Button>
            )}
          </HStack>
          {isAuthenticated && userId && <PracticeBookmark key={userId} userId={userId} returnFocus={startButton} />}
        </VStack>
      </StickyActionBar>
    </Container>
  )
}
