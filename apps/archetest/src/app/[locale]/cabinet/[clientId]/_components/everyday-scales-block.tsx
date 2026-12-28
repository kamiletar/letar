'use client'

import { Box, Card, Heading, HStack, Text, VStack } from '@chakra-ui/react'
import { useLocale, useTranslations } from 'next-intl'
import { ScoreBar } from '../../../_components/score-bar'
import { PROFILE_SCALE_COUNT } from '../../../_data/bank-stats'
import { EVERYDAY_SCALES, type ScaleCode } from '../../../_data/personality-types'
import { computeArmorRadar } from '../../../_lib/armor-radar'
import { formatProfilePercent, getProfileScale, isPreliminaryScale } from '../../../_lib/profile-sections'

interface EverydayScalesBlockProps {
  /** Кумулятивные баллы клиента (включают шкалы повседневного опыта 5.5) */
  scores: Partial<Record<ScaleCode, number>>
  /**
   * Число отвеченных релевантных вопросов по шкалам. Нужно, чтобы отличить
   * «шкала не отвечена» от честного нуля: по баллу это неразличимо.
   */
  relevantCounts?: Partial<Record<ScaleCode, number>>
}

/** Те же показатели, что у клиента. Совместный индекс остаётся только в кабинете специалиста. */
export function EverydayScalesBlock({ scores, relevantCounts }: EverydayScalesBlockProps) {
  const isRu = useLocale() === 'ru'
  const t = useTranslations('cabinet.everyday')

  const phys = getProfileScale('RES_PHYS', scores, relevantCounts).score
  const aff = getProfileScale('RES_AFF', scores, relevantCounts).score
  const armorRadar = phys !== null && aff !== null ? computeArmorRadar(phys, aff) : null

  return (
    <Card.Root w="100%" variant="outline" borderColor="brand.border">
      <Card.Body>
        <HStack mb={1} gap={2}>
          <Heading size="md">{t('title')}</Heading>
        </HStack>
        <Text fontSize="xs" color="fg.subtle" mb={4}>
          {t('intro', { coreScales: PROFILE_SCALE_COUNT })}
        </Text>

        <VStack gap={4} align="stretch">
          {EVERYDAY_SCALES.map((scale) => {
            const scaleValue = getProfileScale(scale.code, scores, relevantCounts)
            const { score: value, answered: count } = scaleValue
            const hasAnswers = value !== null
            return (
              <Box key={scale.code}>
                <HStack justify="space-between" mb={1}>
                  <HStack gap={2}>
                    <Text fontWeight="bold" fontSize="sm">
                      {isRu ? scale.label : scale.labelEn} · {isRu ? scale.clinical : scale.clinicalEn}
                    </Text>
                  </HStack>
                  <Text fontWeight="bold" fontSize="sm" color="fg.muted">
                    {hasAnswers ? formatProfilePercent(value, isRu ? 'ru' : 'en') : t('noData')}
                  </Text>
                </HStack>
                {/* Полоса балла */}
                {hasAnswers && <ScoreBar value={value} color={scale.color} mb={2} />}
                <Text fontSize="xs" color="fg.subtle" mb={2}>
                  {t('answered', { count: count ?? '—' })}
                  {hasAnswers && isPreliminaryScale(scaleValue) && ' · ' + t('preliminary')}
                </Text>
                <Text fontSize="xs" color="fg.muted">
                  {!hasAnswers ? t('notInterpreted') : value >= 40 && !isPreliminaryScale(scaleValue)
                    ? isRu
                      ? scale.whenHigh
                      : scale.whenHighEn
                    : isRu
                    ? scale.description
                    : scale.descriptionEn}
                </Text>
                <Text fontSize="2xs" color="fg.subtle" mt={1}>
                  {t('prototype')}
                  {isRu ? scale.prototype : scale.prototypeEn}
                </Text>
              </Box>
            )
          })}
        </VStack>

        {/* Кросс-индекс «Броня и Радар» (RES_PHYS × RES_AFF) */}
        {armorRadar && (
          <Box mt={5} p={3} bg="bg.subtle" borderRadius="md">
            <HStack gap={2} mb={1}>
              <Text fontWeight="bold" fontSize="sm">
                {t('armorRadar')}
                {isRu ? armorRadar.label : armorRadar.labelEn}
              </Text>
            </HStack>
            <Text fontSize="xs" color="fg.muted" mb={2}>
              {isRu ? armorRadar.description : armorRadar.descriptionEn}
            </Text>
            <Text fontSize="sm" color="brand.fg">
              {t('attention')}
              {isRu ? armorRadar.attention : armorRadar.attentionEn}
            </Text>
          </Box>
        )}
      </Card.Body>
    </Card.Root>
  )
}
