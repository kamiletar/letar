'use client'

import { Container, Heading, Text } from '@chakra-ui/react'
import { useLocale, useTranslations } from 'next-intl'
import { PersonalityRadarChart } from '../../_components/personality-radar-chart'
import { PrintButton } from '../../_components/print-button'
import { ResultReport } from '../../_components/result-report'
import { ALL_SCALE_CODES, PERSONALITY_TYPES } from '../../_data/personality-types'
import type { ScaleConfidence } from '../../_lib/scoring-core'

/** Искусственные данные для проверки PDF; общий dev/layout закрывает маршрут в production. */
export default function ReportPreviewPage() {
  const isRu = useLocale() === 'ru'
  const t = useTranslations('resultReport')
  const scores = Object.fromEntries(ALL_SCALE_CODES.map((code, i) => [code, (i * 7) % 101]))
  const counts = Object.fromEntries(ALL_SCALE_CODES.map((code) => [code, 8]))
  counts.HYI = 0
  scores.INA = 0
  counts.SZD = 1
  scores.SZD = 100
  const confidence = Object.fromEntries(ALL_SCALE_CODES.map((code) => [code, 'low' as ScaleConfidence]))
  confidence.SZD = 'insufficient'
  return (
    <Container py={8}>
      <Heading>PDF: демонстрационный профиль</Heading>
      <Text mb={5}>
        {isRu
          ? 'Искусственные данные: INA — измеренный ноль, HYI — нет данных, SZD — 100% по одному ответу.'
          : 'Sample data: INA is a measured zero, HYI has no data, and SZD is 100% based on one answer.'}
      </Text>
      <PrintButton reportId="preview-report" />
      <PersonalityRadarChart
        data={PERSONALITY_TYPES.map((type) => ({
          type: type.code,
          label: isRu ? type.archetype : type.archetypeEn,
          value: scores[type.code],
        }))}
        title={t('radar')}
        color="gray.500"
        confidence={confidence}
      />
      <ResultReport
        id="preview-report"
        source="cumulative"
        subject="Демонстрационный профиль / Sample profile"
        scores={scores}
        relevantCounts={counts}
        confidence={confidence}
      />
    </Container>
  )
}
