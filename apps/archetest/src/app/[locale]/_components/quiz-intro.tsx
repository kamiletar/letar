'use client'

import { Link } from '@/i18n/navigation'
import { Box, Button, Container, Heading, HStack, Progress, Text, VStack } from '@chakra-ui/react'
import { StickyActionBar } from '@letar/ui'
import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useMemo, useState } from 'react'
import { LuBrain, LuChartNoAxesCombined, LuTrendingUp } from 'react-icons/lu'
import { acceptDisclaimerAction } from '../_actions/disclaimer.action'
import type { QuizProgress } from '../_actions/quiz.action'
import { DISCLAIMER_CONSENT_KEY } from '../_data/disclaimer'
import { PERSONALITY_TYPES } from '../_data/personality-types'
import { DisclaimerConsentCheckbox, DisclaimerSummary } from './disclaimer-consent'
import { LegacyExpressResult } from './legacy-express-result'
import { PersonalityRadarChart } from './personality-radar-chart'
import { PrintButton } from './print-button'
import { ProfileDetails } from './profile-details'
import { ResultReport } from './result-report'
import { STICKY_BAR_BLEED } from './sticky-bar-bleed'

interface QuizIntroProps {
  onStart: () => void
  isAuthenticated: boolean
  /** Прогресс пользователя (null для неавторизованных / первый раз) */
  progress?: QuizProgress | null
  /** Дисклеймер уже принят (из БД) */
  initialDisclaimerAccepted?: boolean
}

export function QuizIntro({ onStart, isAuthenticated, progress, initialDisclaimerAccepted }: QuizIntroProps) {
  const t = useTranslations('quiz')
  const history = useTranslations('history')
  const locale = useLocale()
  const isRu = locale === 'ru'
  const [showProfile, setShowProfile] = useState(false)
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
    if (!initialDisclaimerAccepted && localStorage.getItem(DISCLAIMER_CONSENT_KEY) === '1') {
      // Гидратация из localStorage после монтирования, см. комментарий у useState выше
      // oxlint-disable-next-line react/set-state-in-effect
      setDisclaimerAccepted(true)
    }
  }, [initialDisclaimerAccepted])

  // Сохраняем согласие в localStorage + БД
  useEffect(() => {
    if (disclaimerAccepted) {
      localStorage.setItem(DISCLAIMER_CONSENT_KEY, '1')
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
      const label = isRu ? type.label : type.labelEn
      const archetype = isRu ? type.archetype : type.archetypeEn
      return {
        type: type.code,
        label: `${label} ${archetype}`,
        clinicalLabel: isRu ? type.clinical : type.clinicalEn,
        value: scoresSource[type.code] ?? 0,
      }
    })
  }, [progress, isRu])

  const confidenceData = useMemo(() => {
    return progress?.cumulativeScores?.confidence ?? null
  }, [progress])

  return (
    <Container maxW={showProfile ? '6xl' : '2xl'} pt={16} pb={0}>
      {/* pb резервирует место под StickyActionBar (высота панели + отступ от cookie-баннера) */}
      <VStack
        gap={8}
        textAlign="center"
        pb="calc(var(--letar-sticky-actionbar-height, 0px) + var(--letar-cookie-banner-height, 0px) + 1rem)"
      >
        <LuBrain size={64} />
        <Heading size="2xl">{t('title')}</Heading>
        <Text fontSize="lg" color="fg.muted" maxW="lg">
          {t('description')}
        </Text>
        <LegacyExpressResult isAuthenticated={isAuthenticated} />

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

        {/* Информация о тесте */}
        <VStack gap={3} fontSize="sm" color="fg.muted">
          <Text>
            {hasProgress
              ? t('intro.newQuestionsInfo')
              : t('info.questions')}
          </Text>
          <Text>{t('info.time')}</Text>
        </VStack>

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
                <PrintButton reportId="cumulative-result-report" />
                <ResultReport
                  id="cumulative-result-report"
                  source="cumulative"
                  scores={progress.cumulativeScores.normalized}
                  confidence={progress.cumulativeScores.confidence}
                  relevantCounts={progress.cumulativeScores.relevantCounts}
                />
              </>
            )}
          </VStack>
        )}
      </VStack>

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
              size="lg"
              colorPalette="brand"
              flex={{ base: '1', sm: 'initial' }}
              minW={{ base: 0, sm: '14rem' }}
              onClick={onStart}
              disabled={!disclaimerAccepted}
            >
              {hasProgress ? t('intro.continue') : t('start')}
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
        </VStack>
      </StickyActionBar>
    </Container>
  )
}
