'use client'

import { useShowClinicalNames } from '@/app/_hooks/use-psychologist'
import { getPathname, Link as LocalizedLink } from '@/i18n/navigation'
import { Alert, Box, Button, Dialog, Heading, HStack, Portal, Text, useBreakpointValue, VStack } from '@chakra-ui/react'
import { useNow } from '@letar/hooks/utility'
import { useLocale, useTranslations } from 'next-intl'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import { LuTriangleAlert } from 'react-icons/lu'
import { getGrowthPractices } from '../_data/growth-practices'
import type { PersonalityTypeCode } from '../_data/personality-types'
import { formatArchetypeName, PERSONALITY_TYPES } from '../_data/personality-types'
import { getLeadingCharacterTraits, getProfileScale } from '../_lib/profile-sections'
import { getQuizSignInHref } from '../_lib/quiz-navigation'
import { buildResultReport, type ReportMethodology } from '../_lib/result-report'
import { needsDarkReassurance, needsSafetyNet } from '../_lib/safety-net'
import type { ScaleConfidence } from '../_lib/scoring-core'
import { Hero as TogetherHero } from '../together/ui'
import { AchievementCard } from './achievement-card'
import { type BankProgress, BankProgressSummary } from './bank-progress-summary'
import { GuideProgress } from './guide-progress'
import { ProfileDetails } from './profile-details'
import { PsychologistLinkBlock } from './psychologist-link-block'
import { type QuizPortion, QuizPortionSummary } from './quiz-portion-summary'
import { RankBadge } from './rank-badge'
import { ReportPrintControls } from './report-print-controls'
import { ReportReadingLayout } from './report-reading-layout'
import { DarkReassuranceNote, SafetyNetBlock } from './safety-net-block'
import { ShareResultButton } from './share-result-button'
import { StatesBlock } from './states-block'
import { SynthesisAfter } from './synthesis-after'
import { SynthesisProfile } from './synthesis-profile'
import { WorkWithMe } from './work-with-me'

import type { Evidence } from '../_lib/answer-evidence'
interface QuizResultsProps {
  savedSessionId?: string | null
  evidence?: Evidence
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
  reportMethodology?: ReportMethodology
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
  progress?: BankProgress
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

/** Метка достоверности для UI */
export function QuizResults({
  savedSessionId,
  evidence,
  scores,
  confidence,
  relevantCounts,
  averagedScores,
  isAuthenticated = true,
  userId,
  canRepeatPortion = false,
  hasUnsavedResult = !isAuthenticated,
  portion,
  reportMethodology,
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
  const wideLayout = useBreakpointValue({ base: false, md: true })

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
          return {
            type: type.code,
            label: formatArchetypeName(type, isRu),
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
  const traits = getLeadingCharacterTraits(scores, relevantCounts, confidence)
  const hasRecentChange = portion.saveStatus === 'saved' && (progress?.sessionsCount ?? 0) >= 2

  return (
    <div id="quiz-results" className="result-page" tabIndex={-1}>
      <div data-horizon="night">
        <div className="hz-wrap result-warnings">
          {showSafetyNet && <SafetyNetBlock />}

          {warnings.map((warning) => (
            <Alert.Root key={warning.messageKey} status={warning.type} variant="outline" borderRadius="lg">
              <Alert.Indicator>
                <LuTriangleAlert />
              </Alert.Indicator>
              <Alert.Description>{t(`results.warnings.${warning.messageKey}`)}</Alert.Description>
            </Alert.Root>
          ))}
        </div>
        <QuizPortionSummary portion={portion}>
          <div className="hz-wrap" data-print-hide="">
            <VStack align="start" gap="2" pb="4">
              {!isAuthenticated
                ? (
                  <>
                    <Link className="hz-button" href={signInHref}>{t('guestBanner.save')}</Link>
                    <p className="hz-note">{t('guestBanner.returnHint')}</p>
                  </>
                )
                : portion.saveStatus === 'saved' && !hasUnsavedResult && (
                  <>
                    {hasRecentChange && userId && savedSessionId && (
                      <SynthesisAfter
                        key={JSON.stringify([userId, savedSessionId])}
                        ownerId={userId}
                        sessionId={savedSessionId}
                      />
                    )}
                    <div className="hz-row">
                      <LocalizedLink
                        className={hasRecentChange ? 'hz-button' : 'hz-link'}
                        href="/profile"
                        prefetch={false}
                      >
                        {isRu ? 'Открыть профиль' : 'Open profile'}
                      </LocalizedLink>
                      {onContinue && progress && progress.availableCount > 0 && (
                        <button className="hz-chip" type="button" onClick={onContinue}>
                          {progress.hasOnlyUpdatedQuestions
                            ? t('intro.answerUpdated')
                            : hasRecentChange
                            ? (isRu ? 'Продолжить тест' : 'Continue test')
                            : t('results.answerMore', { count: Math.min(50, progress.availableCount) })}
                        </button>
                      )}
                    </div>
                  </>
                )}
            </VStack>
          </div>
        </QuizPortionSummary>
      </div>
      <SynthesisProfile
        {...traits}
        instruction={{ source: 'session', methodology: reportMethodology }}
        evidence={evidence}
        confidence={confidence}
        userId={isAuthenticated ? userId : null}
        charts={{
          radar: {
            data: chartData,
            title: t('results.currentSession'),
            color: 'var(--hz-self)',
            comparisonData,
            comparisonTitle: averagedScores ? t('results.averaged') : undefined,
            confidence: confidence ?? undefined,
            showCoverage: true,
          },
          radarOpen: !!wideLayout,
          scores,
          relevantCounts,
        }}
        work={
          <WorkWithMe
            source="session"
            scores={scores}
            relevantCounts={relevantCounts}
            confidence={confidence}
            locale={isRu ? 'ru' : 'en'}
          />
        }
        together={<TogetherHero compact />}
      >
        <div className="hz-wrap result-details">
          <ReportReadingLayout
            summaryId="quiz-results"
            hasPractices={traits.leaders.some(({ code }) => getGrowthPractices(code).length > 0)}
          >
            {progress && (
              <Box mx="auto" w="full" maxW="lg">
                <BankProgressSummary progress={progress} />
              </Box>
            )}

            {isAuthenticated && userId && !hasUnsavedResult && progress && (
              <GuideProgress owner={userId} lang={isRu ? 'ru' : 'en'} />
            )}
            <ProfileDetails
              scores={scores}
              confidence={confidence}
              relevantCounts={relevantCounts}
              compact
              userId={isAuthenticated ? userId : null}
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
            {xpCountedToday === false && onContinue && progress && progress.availableCount > 0 && (
              <Text fontSize="xs" color="fg.muted" textAlign="center">
                {t('results.xpAlreadyEarned')}
              </Text>
            )}

            {/* Блок привязки психолога — не для бумаги */}
            <Box w="100%" data-print-hide="">
              <PsychologistLinkBlock />
            </Box>

            {/* Действия — на бумаге не нужны (7.6), дисклеймер ниже печатается */}
            <VStack gap={3} maxW="full" minW="0" data-print-hide="">
              {onContinue && progress && progress.availableCount > 0
                ? (
                  <Button size="md" variant="ghost" onClick={onRestart}>
                    {t('results.backToMain')}
                  </Button>
                )
                : (
                  <Button
                    size="lg"
                    colorPalette="brand"
                    maxW="full"
                    whiteSpace="normal"
                    minH="44px"
                    h="auto"
                    py="3"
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
                id="report-export"
                maxW="full"
                tabIndex={-1}
                role="region"
                aria-label={t('resultNavigation.report')}
                scrollMarginTop="6rem"
              >
                <ReportPrintControls
                  id="session-result-report"
                  source="session"
                  methodology={reportMethodology}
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
          </ReportReadingLayout>
        </div>
      </SynthesisProfile>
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
    </div>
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
              {formatArchetypeName(type, isRu)}
            </Text>
          </Box>
        ))}
      </HStack>
    </Box>
  )
}
