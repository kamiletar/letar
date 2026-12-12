'use client'

import { useShowClinicalNames } from '@/app/_hooks/use-psychologist'
import { Box, Card, Heading, HStack, Text, VStack } from '@chakra-ui/react'
import { useLocale, useTranslations } from 'next-intl'
import { Fragment, type Ref, useMemo } from 'react'
import { LuCircleCheck, LuTriangleAlert } from 'react-icons/lu'
import type { PersonalityTypeCode } from '../_data/personality-types'
import {
  getPersonalityType,
  HEXAGRAM_SCALE_CODES,
  PERSONALITY_TYPES,
  replaceTypeCodes,
} from '../_data/personality-types'
import { getInteraction, getMoodModifier } from '../_data/type-interactions'
import {
  ATTENTION_CODES,
  AUDHD_SOURCE_URL,
  CHARACTER_CODES,
  formatProfilePercent,
  getLeadingCharacterTraits,
  getProfileScale,
  getTriadCodesByScore,
  isFocusScale,
} from '../_lib/profile-sections'
import type { ScaleConfidence } from '../_lib/scoring-core'
import { DevelopmentalProfileCard } from './developmental-profile-card'
import { HexagramChart } from './hexagram-chart'
import { ProfileDisclosure } from './profile-disclosure'
import { useScaleConfidenceLabel } from './use-scale-confidence-label'

interface ProfileDetailsProps {
  scores: Record<PersonalityTypeCode, number>
  confidence?: Record<PersonalityTypeCode, ScaleConfidence> | null
  /** Число отвеченных релевантных вопросов по шкалам — включает ipsative-интервалы (5.6) */
  relevantCounts?: Partial<Record<PersonalityTypeCode, number>> | null
  compact?: boolean
  userId?: string | null
  sectionRefs?: { traits: Ref<HTMLHeadingElement>; scales: Ref<HTMLHeadingElement> }
}

/**
 * Текстовые детали профиля: топ-3 типа, суперсила, взаимодействие, модификаторы.
 * Переиспользуется в quiz-results и quiz-intro (кнопка "Мой профиль").
 */
export function ProfileDetails(
  { scores, confidence, relevantCounts, compact = false, userId, sectionRefs }: ProfileDetailsProps,
) {
  const locale = useLocale()
  const isRu = locale === 'ru'
  const t = useTranslations('profileDetails')
  const sections = useTranslations('profileSections')
  const confidenceLabel = useScaleConfidenceLabel()
  const showClinical = useShowClinicalNames()

  const top3 = useMemo(
    () =>
      getLeadingCharacterTraits(scores, relevantCounts, confidence).map((entry) => ({
        ...getPersonalityType(entry.code),
        ...entry,
      })),
    [scores, relevantCounts, confidence],
  )
  const remainingTraits = CHARACTER_CODES.filter((code) =>
    !top3.some((trait) => trait.code === code)
    && (code === 'SZD' || getProfileScale(code, scores, relevantCounts).score !== null)
  )
  const scaleProps = { scores, confidence, relevantCounts }

  return (
    <VStack gap={8} w="100%">
      {!relevantCounts && <Text color="fg.muted">{sections('answerCountsUnavailable')}</Text>}
      <VStack asChild gap={4} w="100%">
        <section data-profile-section="character">
          <Heading
            as="h2"
            size="xl"
            ref={sectionRefs?.traits}
            tabIndex={compact ? -1 : undefined}
            scrollMarginTop="6rem"
          >
            {sections('character')}
          </Heading>
          <Box maxW="2xl" w="full" textAlign="start">
            <Text fontSize="sm" color="fg.muted">{sections('scoreMeaning')}</Text>
            <Box as="details">
              <Box
                as="summary"
                display="list-item"
                minH="44px"
                py="3"
                fontSize="sm"
                fontWeight="semibold"
                cursor="pointer"
                _focusVisible={{ outline: 'solid 2px', outlineColor: 'brand.fg', outlineOffset: '2px' }}
              >
                {t('scoreMethod')}
              </Box>
              <Text fontSize="sm" color="fg.muted">{t('ipsativeNote')}</Text>
            </Box>
          </Box>
          {top3.length > 0
            ? (
              <Heading asChild size="lg">
                <h3>{t('title')}</h3>
              </Heading>
            )
            : <Text color="fg.muted">{sections('noCharacterData')}</Text>}
          {top3.map((type, i) => {
            const scale = getProfileScale(type.code, scores, relevantCounts, confidence)
            // Перекрывающиеся интервалы соседей = статистически неразличимы: честно говорим,
            // что порядок условен, вместо ложной точности «61,2% > 60,8%»
            const next = top3[i + 1]
            const tiedWithNext = type.interval && next?.interval && type.interval.tieGroup === next.interval.tieGroup
            return (
              <Fragment key={type.code}>
                <DevelopmentalProfileCard
                  code={type.code}
                  rank={i + 1}
                  score={type.score}
                  ciLow={type.interval?.ciLow}
                  ciHigh={type.interval?.ciHigh}
                  confidenceLabel={confidenceLabel(scale.confidence ?? undefined)}
                  coverageLabel={sections('answered', { count: scale.answered ?? sections('unknown') })}
                  confidenceNote={scale.confidence === 'low' ? t('lowConfidenceNote') : undefined}
                  compact={compact}
                  userId={userId}
                  showClinicalOverride={showClinical}
                />
                {tiedWithNext && (
                  <Text fontSize="xs" color="fg.muted" textAlign="center">
                    {t('tiedNote')}
                  </Text>
                )}
              </Fragment>
            )
          })}

          {remainingTraits.length > 0 && <ProfileScaleRows codes={remainingTraits} {...scaleProps} />}

          {/* Взаимодействие топ-2 */}
          {top3.length >= 2
            && (() => {
              const interaction = getInteraction(top3[0].code, top3[1].code)
              if (!interaction) {
                return null
              }
              const label1 = `${isRu ? top3[0].label : top3[0].labelEn} ${
                isRu ? top3[0].archetype : top3[0].archetypeEn
              }`
              const label2 = `${isRu ? top3[1].label : top3[1].labelEn} ${
                isRu ? top3[1].archetype : top3[1].archetypeEn
              }`
              return (
                <Card.Root w="100%" variant="outline">
                  <Card.Body>
                    <Heading size="md" mb={3}>
                      {label1} + {label2}
                    </Heading>
                    <ProfileDisclosure compact={compact}>
                      <VStack align="start" gap={3}>
                        <Box>
                          <Text fontWeight="bold" fontSize="sm" color="fg.muted" mb={1}>
                            {t('dynamic')}
                          </Text>
                          <Text fontSize="sm">
                            {replaceTypeCodes(
                              isRu ? interaction.dynamic : interaction.dynamicEn || interaction.dynamic,
                              isRu,
                              showClinical,
                            )}
                          </Text>
                        </Box>
                        <Box>
                          <HStack mb={1}>
                            <Box asChild color="success.fg">
                              <LuCircleCheck aria-hidden="true" />
                            </Box>
                            <Text fontWeight="bold" fontSize="sm" color="fg">{t('strengths')}</Text>
                          </HStack>
                          <Text fontSize="sm">
                            {replaceTypeCodes(
                              isRu ? interaction.strengths : interaction.strengthsEn || interaction.strengths,
                              isRu,
                              showClinical,
                            )}
                          </Text>
                        </Box>
                        <Box>
                          <HStack mb={1}>
                            <Box asChild color="warning.fg">
                              <LuTriangleAlert aria-hidden="true" />
                            </Box>
                            <Text fontWeight="bold" fontSize="sm" color="fg">{t('risks')}</Text>
                          </HStack>
                          <Text fontSize="sm">
                            {replaceTypeCodes(
                              isRu ? interaction.risks : interaction.risksEn || interaction.risks,
                              isRu,
                              showClinical,
                            )}
                          </Text>
                        </Box>
                        <Box p={3} bg="bg.subtle" borderRadius="md" w="100%">
                          <Text fontWeight="bold" fontSize="sm" mb={1}>
                            {t('advice')}
                          </Text>
                          <Text fontSize="sm">
                            {replaceTypeCodes(
                              isRu ? interaction.advice : interaction.adviceEn || interaction.advice,
                              isRu,
                              showClinical,
                            )}
                          </Text>
                        </Box>
                      </VStack>
                    </ProfileDisclosure>
                  </Card.Body>
                </Card.Root>
              )
            })()}

          {/* Модификатор PAG ≥ 40% (состояния BAR/DPR вынесены в отдельный блок «Состояния») */}
          {(['PAG'] as const).map((code) => {
            if ((scores[code] ?? 0) < 40) {
              return null
            }
            const mod = getMoodModifier(code)
            if (!mod) {
              return null
            }
            const type = PERSONALITY_TYPES.find((t) => t.code === code)
            return (
              <Card.Root key={code} w="100%" variant="outline" borderColor="orange.300">
                <Card.Body>
                  <Heading size="sm" mb={2}>
                    {t('ifPronounced', {
                      label: (isRu ? type?.label : type?.labelEn) ?? code,
                      archetype: (isRu ? type?.archetype : type?.archetypeEn) ?? '',
                    })}
                  </Heading>
                  <ProfileDisclosure compact={compact}>
                    <VStack align="start" gap={2}>
                      <Text fontSize="sm">
                        {replaceTypeCodes(isRu ? mod.forSelf : mod.forSelfEn || mod.forSelf, isRu, showClinical)}
                      </Text>
                    </VStack>
                  </ProfileDisclosure>
                </Card.Body>
              </Card.Root>
            )
          })}
        </section>
      </VStack>

      <VStack asChild gap={4} w="100%">
        <section data-profile-section="neurodivergence">
          <Heading
            as="h2"
            size="xl"
            ref={sectionRefs?.scales}
            tabIndex={compact ? -1 : undefined}
            scrollMarginTop="6rem"
          >
            {sections('neurodivergence')}
          </Heading>
          <Text fontSize="sm" color="fg.muted">{sections('neurodivergenceNote')}</Text>
          <Card.Root w="100%" variant="outline">
            <Card.Body gap={3}>
              <Heading asChild size="md">
                <h3>{sections('attention')}</h3>
              </Heading>
              <ProfileScaleRows codes={ATTENTION_CODES} {...scaleProps} />
            </Card.Body>
          </Card.Root>
          <ProfileScaleRows codes={['ASD']} {...scaleProps} />
          <Box w="100%" p={4} borderWidth="1px" borderColor="border" borderRadius="lg">
            <Heading asChild size="md" mb={2}>
              <h3>{sections('audhdTitle')}</h3>
            </Heading>
            <Text fontSize="sm" mb={2}>{sections('audhdDescription')}</Text>
            <Text asChild fontSize="sm" textDecoration="underline">
              <a href={AUDHD_SOURCE_URL}>{sections('audhdSource')}</a>
            </Text>
          </Box>
        </section>
      </VStack>

      <VStack asChild gap={4} w="100%">
        <section data-profile-section="triads">
          <Heading asChild size="xl">
            <h2>{sections('triads')}</h2>
          </Heading>
          {HEXAGRAM_SCALE_CODES.some((code) => getProfileScale(code, scores, relevantCounts).score !== null) && (
            <Box w="100%" p={{ base: 4, md: 6 }} borderWidth="1px" borderColor="border" borderRadius="lg">
              <HexagramChart scores={scores} showNarrative />
            </Box>
          )}
          <ProfileScaleRows codes={getTriadCodesByScore(scores, relevantCounts)} {...scaleProps} />
        </section>
      </VStack>
    </VStack>
  )
}

function ProfileScaleRows({ codes, scores, confidence, relevantCounts }: ProfileDetailsProps & {
  codes: readonly PersonalityTypeCode[]
}) {
  const locale = useLocale()
  const t = useTranslations('profileSections')
  const confidenceLabel = useScaleConfidenceLabel()
  return (
    <VStack align="stretch" w="100%" gap={2}>
      {codes.map((code) => {
        const type = getPersonalityType(code)
        const { score, answered, confidence: scaleConfidence } = getProfileScale(
          code,
          scores,
          relevantCounts,
          confidence,
        )
        const warning = confidenceLabel(scaleConfidence ?? undefined)
        const title = isFocusScale(code) ? t(`scales.${code}.label`) : locale === 'ru' ? type.label : type.labelEn
        return (
          <Box key={code} data-profile-scale={code} p={3} bg="bg.subtle" borderRadius="md">
            <HStack justify="space-between" align="baseline" wrap="wrap">
              <Text fontWeight="semibold">{title}</Text>
              <Text>{score === null ? t('noData') : formatProfilePercent(score, locale)}</Text>
            </HStack>
            {isFocusScale(code) && <Text fontSize="sm">{t(`scales.${code}.description`)}</Text>}
            {HEXAGRAM_SCALE_CODES.includes(code) && <Text fontSize="sm">{t(`triadDescriptions.${code}`)}</Text>}
            <HStack gap={2} wrap="wrap" fontSize="sm" color="fg.muted">
              <Text>{t('answered', { count: answered ?? t('unknown') })}</Text>
              {warning && <Text color="warning.fg">{warning}</Text>}
            </HStack>
          </Box>
        )
      })}
    </VStack>
  )
}
