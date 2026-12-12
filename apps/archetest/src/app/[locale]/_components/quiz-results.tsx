'use client'

import { useShowClinicalNames } from '@/app/_hooks/use-psychologist'
import { getPathname, Link as LocalizedLink } from '@/i18n/navigation'
import {
  Alert,
  Box,
  Button,
  Container,
  Dialog,
  Grid,
  Heading,
  HStack,
  Portal,
  Progress,
  Text,
  useBreakpointValue,
  VStack,
} from '@chakra-ui/react'
import { useNow } from '@letar/hooks/utility'
import { useLocale, useTranslations } from 'next-intl'
import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { LuArrowRight, LuTriangleAlert } from 'react-icons/lu'
import { getGrowthPractices } from '../_data/growth-practices'
import type { PersonalityTypeCode } from '../_data/personality-types'
import { getPersonalityType, PERSONALITY_TYPES } from '../_data/personality-types'
import { getLeadingCharacterTraits, getProfileScale } from '../_lib/profile-sections'
import { getQuizSignInHref } from '../_lib/quiz-navigation'
import { buildResultReport } from '../_lib/result-report'
import { needsDarkReassurance, needsSafetyNet } from '../_lib/safety-net'
import type { ScaleConfidence } from '../_lib/scoring-core'
import { AchievementCard } from './achievement-card'
import { PersonalityRadarChart } from './personality-radar-chart'
import { ProfileDetails } from './profile-details'
import { PsychologistLinkBlock } from './psychologist-link-block'
import { type QuizPortion, QuizPortionSummary } from './quiz-portion-summary'
import { RankBadge } from './rank-badge'
import { ReportPrintControls } from './report-print-controls'
import { DarkReassuranceNote, SafetyNetBlock } from './safety-net-block'
import { ShareResultButton } from './share-result-button'
import { StatesBlock } from './states-block'

interface QuizResultsProps {
  scores: Record<PersonalityTypeCode, number>
  /** Достоверность шкал (от сервера) */
  confidence?: Record<PersonalityTypeCode, ScaleConfidence> | null
  /** Число отвеченных релевантных вопросов по шкалам (от сервера) — вход ipsative-интервалов (5.6) */
  relevantCounts?: Partial<Record<PersonalityTypeCode, number>> | null
  averagedScores: Record<PersonalityTypeCode, number> | null
  /** Авторизирован ли пользователь */
  isAuthenticated?: boolean
  userId?: string | null
  canRepeatPortion?: boolean
  hasUnsavedResult?: boolean
  portion: QuizPortion
  onRestart: () => void | Promise<void>
  /** Продолжить с новыми вопросами (null если все пройдены) */
  onContinue?: () => void
  newAchievements?: string[]
  rankInfo?: { rankCode: string; xp: number } | null
  /**
   * Вошла ли сессия в XP (5.9.3, гибрид: XP-гранула — сутки).
   * false → мягкая подпись «XP за сегодня уже получены», undefined → подпись не показывается
   */
  xpCountedToday?: boolean
  /** Прогресс прохождения */
  progress?: {
    totalAnswered: number
    totalQuestions: number
    coveragePercent: number
    availableCount: number
    sessionsCount: number
  }
}

/**
 * Генерация предупреждений по правилам BAR-фильтра.
 *
 * Клиническая лексика (названия расстройств, «клиническая оценка», дифференциальная
 * диагностика) показывается ТОЛЬКО психологу/админу (`showClinical`, этап 5.6.1).
 * Юзер видит мягкую developmental-формулировку без ярлыков — сопровождение специалиста
 * при этом предлагается в блоке «Состояния» через практики.
 */
function getWarnings(
  scores: Record<PersonalityTypeCode, number>,
  showClinical: boolean,
): { type: 'info' | 'warning'; messageKey: 'barClinical' | 'barUser' | 'borBar' | 'dprBar' }[] {
  const warnings: { type: 'info' | 'warning'; messageKey: 'barClinical' | 'barUser' | 'borBar' | 'dprBar' }[] = []

  // BAR ≥ 40%: цикличность настроения может завышать эмоциональные шкалы
  if ((scores.BAR ?? 0) >= 40) {
    warnings.push({ type: 'warning', messageKey: showClinical ? 'barClinical' : 'barUser' })
  }

  // Дифференциальные заметки — только для психолога (клинический контекст)
  if (!showClinical) {
    return warnings
  }

  // BOR ≥ 40% + BAR ≥ 40%: дифференциальная диагностика
  if ((scores.BOR ?? 0) >= 40 && (scores.BAR ?? 0) >= 40) {
    warnings.push({ type: 'info', messageKey: 'borBar' })
  }

  // DPR ≥ 40% + BAR ≥ 30%: маскировка
  if ((scores.DPR ?? 0) >= 40 && (scores.BAR ?? 0) >= 30) {
    warnings.push({ type: 'info', messageKey: 'dprBar' })
  }

  return warnings
}

function focusResultSection(section: HTMLElement | null) {
  section?.focus({ preventScroll: true })
  section?.scrollIntoView?.({ block: 'start' })
}

/** Метка достоверности для UI */
export function QuizResults({
  scores,
  confidence,
  relevantCounts,
  averagedScores,
  isAuthenticated = true,
  userId,
  canRepeatPortion = false,
  hasUnsavedResult = !isAuthenticated,
  portion,
  onRestart,
  onContinue,
  newAchievements,
  rankInfo,
  xpCountedToday,
  progress,
}: QuizResultsProps) {
  const t = useTranslations('quiz')
  const history = useTranslations('history')
  const locale = useLocale()
  const isRu = locale === 'ru'
  // Вход находится вне [locale]; язык сохраняем в адресе возврата после авторизации.
  const signInHref = getQuizSignInHref(locale, 'results')
  const showClinical = useShowClinicalNames()
  const now = useNow()
  const [confirmRestart, setConfirmRestart] = useState(false)
  const [isRestarting, setIsRestarting] = useState(false)
  const traitsRef = useRef<HTMLHeadingElement>(null)
  const scalesRef = useRef<HTMLHeadingElement>(null)
  const radarRef = useRef<HTMLDivElement>(null)
  const reportRef = useRef<HTMLDivElement>(null)
  const [mobileRadarOpen, setMobileRadarOpen] = useState(false)
  const focusRadarWhenOpen = useRef(false)
  const wideLayout = useBreakpointValue({ base: false, lg: true })
  const radarOpen = wideLayout || mobileRadarOpen
  useEffect(() => {
    if (radarOpen && focusRadarWhenOpen.current) {
      focusRadarWhenOpen.current = false
      focusResultSection(radarRef.current)
    }
  }, [radarOpen])
  const sections = [
    { key: 'traits', ref: traitsRef },
    { key: 'scales', ref: scalesRef },
    { key: 'radar', ref: radarRef },
    { key: 'report', ref: reportRef },
  ] as const

  async function restart() {
    if (isRestarting) { return }
    setIsRestarting(true)
    try {
      await onRestart()
    } finally {
      setIsRestarting(false)
      setConfirmRestart(false)
    }
  }
  // Радар и печать используют одну трактовку измеренных баллов и покрытия.
  const chartData = useMemo(
    () =>
      buildResultReport({ scores, confidence, relevantCounts, locale, showClinical }).map((row) => ({
        type: row.code,
        label: row.label,
        clinicalLabel: row.clinical ?? undefined,
        value: row.score,
        answered: row.answered,
      })),
    [scores, confidence, relevantCounts, locale, showClinical],
  )

  const comparisonData = useMemo(
    () =>
      averagedScores
        ? PERSONALITY_TYPES.map((type) => {
          const label = isRu ? type.label : type.labelEn
          const archetype = isRu ? type.archetype : type.archetypeEn
          return {
            type: type.code,
            label: `${label} ${archetype}`,
            clinicalLabel: isRu ? type.clinical : type.clinicalEn,
            value: getProfileScale(type.code, averagedScores).score,
          }
        })
        : undefined,
    [averagedScores, isRu],
  )

  // Предупреждения BAR-фильтра (клиническая лексика — только психологу)
  const warnings = useMemo(() => getWarnings(scores, showClinical), [scores, showClinical])
  // Safety-net (5.6.4): кризисный блок при выраженных шкалах состояния (DPR/BAR/BOR ≥ 60%)
  const showSafetyNet = useMemo(() => needsSafetyNet(scores), [scores])
  // Мягкая формулировка при высоких «тёмных» шкалах
  const showDarkReassurance = useMemo(() => needsDarkReassurance(scores), [scores])
  const leading = getLeadingCharacterTraits(scores, relevantCounts, confidence)[0]
  const leadingType = leading && getPersonalityType(leading.code)
  const leadingAnswers = leading && relevantCounts?.[leading.code]
  const practice = leading && getGrowthPractices(leading.code)[0]
  const hasRecentChange = portion.saveStatus === 'saved' && (progress?.sessionsCount ?? 0) >= 2

  return (
    <Container id="quiz-results" maxW="6xl" pt={8} pb="calc(var(--letar-cookie-banner-height, 0px) + 2rem)">
      <VStack gap={{ base: 5, md: 8 }}>
        <Heading as="h1" size="xl" textAlign="center">
          {t('results.title')}
        </Heading>

        {showSafetyNet && <SafetyNetBlock />}

        {warnings.map((warning) => (
          <Alert.Root key={warning.messageKey} status={warning.type} variant="outline" borderRadius="lg">
            <Alert.Indicator>
              <LuTriangleAlert />
            </Alert.Indicator>
            <Alert.Description>{t(`results.warnings.${warning.messageKey}`)}</Alert.Description>
          </Alert.Root>
        ))}

        <Grid
          w="full"
          alignItems="start"
          templateColumns={{ base: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) minmax(0, 1fr)' }}
          gap={{ base: 5, md: 8 }}
        >
          <VStack align="stretch" minW={0} gap="5">
            <QuizPortionSummary portion={portion}>
              <Box mt="4">
                {leadingType && leadingAnswers !== undefined
                  ? (
                    <>
                      <Heading as="h3" size="md">
                        {isRu ? leadingType.label : leadingType.labelEn}{' '}
                        {isRu ? leadingType.archetype : leadingType.archetypeEn}
                      </Heading>
                      <Text fontSize="sm" mt="1" color="fg.muted">
                        {t('portionSummary.traitAnswers', { count: leadingAnswers })}
                      </Text>
                      <Text fontSize="sm" color="fg.muted">{t('portionSummary.traitCaveat')}</Text>
                      {practice && (
                        <Box mt="3">
                          <Text fontWeight="semibold">{t('portionSummary.practice')}</Text>
                          <Text fontSize="sm">{isRu ? practice.text : practice.textEn}</Text>
                        </Box>
                      )}
                    </>
                  )
                  : <Text fontSize="sm" color="fg.muted">{t('portionSummary.noTrait')}</Text>}
              </Box>
            </QuizPortionSummary>

            <HStack
              as="nav"
              aria-label={t('resultNavigation.title')}
              w="full"
              gap="2"
              flexWrap="wrap"
              data-print-hide=""
            >
              {sections.map(({ key, ref }) => (
                <Button
                  key={key}
                  size="sm"
                  variant="outline"
                  minH="44px"
                  aria-controls={key === 'radar' ? 'quiz-result-radar' : undefined}
                  aria-expanded={key === 'radar' && !wideLayout ? radarOpen : undefined}
                  onClick={() => {
                    if (key === 'radar' && !radarOpen) {
                      focusRadarWhenOpen.current = true
                      setMobileRadarOpen(true)
                    } else {
                      focusResultSection(ref.current)
                    }
                  }}
                >
                  {t(`resultNavigation.${key}`)}
                </Button>
              ))}
            </HStack>

            {!isAuthenticated && (
              <VStack w="full" align="start" gap="2" data-print-hide="">
                <Button asChild colorPalette="brand" minH="44px">
                  <Link href={signInHref}>{t('guestBanner.save')}</Link>
                </Button>
                <Text fontSize="sm" color="fg.muted">{t('guestBanner.returnHint')}</Text>
              </VStack>
            )}
          </VStack>
          <Box
            id="quiz-result-radar"
            ref={radarRef}
            display={radarOpen ? 'block' : 'none'}
            minW={0}
            tabIndex={-1}
            role="region"
            aria-label={t('resultNavigation.radar')}
            scrollMarginTop="6rem"
          >
            {radarOpen && (
              <PersonalityRadarChart
                data={chartData}
                title={t('results.currentSession')}
                color="green.500"
                comparisonData={comparisonData}
                comparisonColor="gray.400"
                comparisonTitle={averagedScores ? t('results.averaged') : undefined}
                confidence={confidence ?? undefined}
                showCoverage
              />
            )}
          </Box>
        </Grid>

        {/* Прогресс прохождения */}
        {progress && (
          <Box
            w="100%"
            maxW="lg"
            mx="auto"
            p={4}
            borderRadius="lg"
            bg="bg.subtle"
            borderWidth="1px"
            borderColor="border"
          >
            <HStack justify="space-between" mb={2}>
              <Text fontSize="sm" color="fg.muted">
                {t('coverage.completed', { answered: progress.totalAnswered, total: progress.totalQuestions })}
              </Text>
              <Text fontSize="sm" fontWeight="bold" color="brand.fg">
                {progress.coveragePercent}%
              </Text>
            </HStack>
            <Progress.Root value={progress.coveragePercent} size="sm" colorPalette="brand">
              <Progress.Track>
                <Progress.Range />
              </Progress.Track>
            </Progress.Root>
            {progress.availableCount > 0 && (
              <Text fontSize="xs" color="fg.muted" mt={2}>
                {t('results.moreAvailable', { count: progress.availableCount })}
              </Text>
            )}
          </Box>
        )}

        {/* Кнопка «Продолжить» (главная CTA если есть ещё вопросы) */}
        {onContinue && progress && progress.availableCount > 0 && (
          <VStack gap={1} data-print-hide="">
            <Button size="lg" colorPalette="brand" onClick={onContinue}>
              <LuArrowRight />
              {t('results.answerMore', { count: Math.min(50, progress.availableCount) })}
            </Button>
            {/* 5.9.3 (гибрид): XP раз в сутки — повторные порции дня уточняют профиль без XP */}
            {xpCountedToday === false && (
              <Text fontSize="xs" color="fg.muted" textAlign="center">
                {t('results.xpAlreadyEarned')}
              </Text>
            )}
          </VStack>
        )}

        <ProfileDetails
          scores={scores}
          confidence={confidence}
          relevantCounts={relevantCounts}
          compact
          userId={isAuthenticated ? userId : null}
          sectionRefs={{ traits: traitsRef, scales: scalesRef }}
        />
        <StatesBlock scores={scores} confidence={confidence} userId={isAuthenticated ? userId : null} />

        {/* Индикаторы достоверности для шкал с низкой точностью */}
        {confidence && <LowConfidenceWarnings confidence={confidence} isRu={isRu} />}

        {/* Мягкая формулировка при высоких «тёмных» шкалах (5.6.4) */}
        {showDarkReassurance && <DarkReassuranceNote />}

        {/* Зачем проходить снова */}
        <Box w="100%" p={6} borderRadius="lg" bg="bg.subtle" borderWidth="1px" borderColor="border">
          <Heading size="md" mb={3}>
            {t('results.whyRetake.title')}
          </Heading>
          <Text color="fg.muted">{t('results.whyRetake.description')}</Text>
        </Box>

        {/* Ранг и достижения */}
        {rankInfo && (
          <Box w="100%" p={6} borderRadius="lg" borderWidth="1px" borderColor="border">
            <Heading size="md" mb={3}>
              {t('ranks.title')}
            </Heading>
            <RankBadge rankCode={rankInfo.rankCode} xp={rankInfo.xp} showProgress />
          </Box>
        )}

        {/* Новые достижения */}
        {newAchievements && newAchievements.length > 0 && (
          <Box w="100%">
            <Heading size="md" mb={3}>
              {t('achievements.newUnlocked')} 🎉
            </Heading>
            <HStack gap={3} overflowX="auto" pb={2}>
              {newAchievements.map((code) => <AchievementCard key={code} code={code} unlocked unlockedAt={now} />)}
            </HStack>
          </Box>
        )}

        {/* Блок привязки психолога — не для бумаги */}
        <Box w="100%" data-print-hide="">
          <PsychologistLinkBlock />
        </Box>

        {/* Действия — на бумаге не нужны (7.6), дисклеймер ниже печатается */}
        <VStack gap={3} data-print-hide="">
          {onContinue && progress && progress.availableCount > 0
            ? (
              <>
                <Button size="lg" colorPalette="brand" onClick={onContinue}>
                  <LuArrowRight />
                  {t('results.answerMore', { count: Math.min(50, progress.availableCount) })}
                </Button>
                <Button size="md" variant="ghost" onClick={onRestart}>
                  {t('results.backToMain')}
                </Button>
              </>
            )
            : (
              <Button
                size="lg"
                colorPalette="brand"
                loading={isRestarting}
                onClick={() => hasUnsavedResult ? setConfirmRestart(true) : void restart()}
              >
                {t(canRepeatPortion ? 'restart.repeatPortion' : 'restart.newAttempt')}
              </Button>
            )}
          <ShareResultButton
            shareText={t('shareText')}
            getUrl={() => new URL(getPathname({ href: '/', locale }), window.location.origin).href}
            size="md"
            minH="44px"
          />
          {/* Сохранить в PDF / распечатать (7.6) */}
          <Box
            ref={reportRef}
            tabIndex={-1}
            role="region"
            aria-label={t('resultNavigation.report')}
            scrollMarginTop="6rem"
          >
            <ReportPrintControls
              id="session-result-report"
              source="session"
              scores={scores}
              confidence={confidence}
              relevantCounts={relevantCounts}
              showClinical={showClinical}
            />
          </Box>
          {isAuthenticated && (
            <Button asChild size="md" variant="outline" minH="44px">
              <LocalizedLink href={hasRecentChange ? '/history#recent-profile-change' : '/history'}>
                {history(hasRecentChange ? 'whatChanged' : 'title')}
              </LocalizedLink>
            </Button>
          )}
        </VStack>
        {/* Сокращённый дисклеймер */}
        <Text fontSize="xs" color="fg.subtle" textAlign="center" maxW="lg">
          {t('results.shortDisclaimer')}
        </Text>
      </VStack>
      <Dialog.Root
        open={confirmRestart}
        onOpenChange={({ open }) => {
          if (!isRestarting) { setConfirmRestart(open) }
        }}
        size="md"
      >
        <Portal>
          <Dialog.Backdrop />
          <Dialog.Positioner pb="calc(var(--letar-cookie-banner-height, 0px) + 2rem)">
            <Dialog.Content data-print-hide="">
              <Dialog.Header>
                <Dialog.Title>{t('restart.title')}</Dialog.Title>
              </Dialog.Header>
              <Dialog.Body>
                <Dialog.Description>{t('restart.warning')}</Dialog.Description>
              </Dialog.Body>
              <Dialog.Footer flexWrap="wrap">
                <Button variant="ghost" disabled={isRestarting} onClick={() => setConfirmRestart(false)}>
                  {t('restart.cancel')}
                </Button>
                {!isAuthenticated && (
                  <Button asChild colorPalette="brand" disabled={isRestarting}>
                    <Link href={signInHref}>{t('restart.save')}</Link>
                  </Button>
                )}
                <Button variant="outline" loading={isRestarting} onClick={() => void restart()}>
                  {t('restart.replace')}
                </Button>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </Container>
  )
}

/** Предупреждения о шкалах с низкой достоверностью */
function LowConfidenceWarnings({
  confidence,
  isRu,
}: {
  confidence: Record<PersonalityTypeCode, ScaleConfidence>
  isRu: boolean
}) {
  const t = useTranslations('quiz')
  const lowScales = PERSONALITY_TYPES.filter(
    (type) => confidence[type.code] === 'insufficient' || confidence[type.code] === 'low',
  )

  if (lowScales.length === 0) {
    return null
  }

  return (
    <Box
      w="100%"
      p={4}
      borderRadius="lg"
      bg="bg.subtle"
      borderWidth="1px"
      borderColor="border"
      borderLeftWidth="3px"
      borderLeftColor="warning.solid"
    >
      <Text fontSize="sm" fontWeight="bold" color="warning.fg" mb={2}>
        {t('results.lowConfidence.title')}
      </Text>
      <Text fontSize="xs" color="fg.muted" mb={2}>
        {t('results.lowConfidence.hint')}
      </Text>
      <HStack flexWrap="wrap" gap={2}>
        {lowScales.map((type) => (
          <Box
            key={type.code}
            px={2}
            py={1}
            borderRadius="md"
            borderWidth="1px"
            borderColor={confidence[type.code] === 'insufficient' ? 'border.emphasized' : 'warning.emphasized'}
            borderStyle={confidence[type.code] === 'insufficient' ? 'dashed' : 'solid'}
          >
            <Text fontSize="xs" color={confidence[type.code] === 'insufficient' ? 'fg.muted' : 'warning.fg'}>
              {isRu ? type.label : type.labelEn} {isRu ? type.archetype : type.archetypeEn}
            </Text>
          </Box>
        ))}
      </HStack>
    </Box>
  )
}
