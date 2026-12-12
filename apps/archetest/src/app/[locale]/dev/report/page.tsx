'use client'

import { Box, Container, Heading, NativeSelect, Text } from '@chakra-ui/react'
import { useLocale, useTranslations } from 'next-intl'
import { useState } from 'react'
import { PersonalityRadarChart } from '../../_components/personality-radar-chart'
import { ReportPrintControls } from '../../_components/report-print-controls'
import { ALL_SCALE_CODES, PERSONALITY_TYPES } from '../../_data/personality-types'
import type { ScaleConfidence } from '../../_lib/scoring-core'

/** Искусственные данные для проверки PDF; общий dev/layout закрывает маршрут в production. */
export default function ReportPreviewPage() {
  const isRu = useLocale() === 'ru'
  const t = useTranslations('resultReport')
  const [fixture, setFixture] = useState('long')
  const scores = Object.fromEntries(ALL_SCALE_CODES.map((code, i) => [code, fixture === 'long' ? (i * 7) % 101 : 0]))
  const counts = Object.fromEntries(ALL_SCALE_CODES.map((code) => [code, fixture === 'long' ? 8 : 0]))
  counts.HYI = 0
  scores.INA = 0
  counts.SZD = fixture === 'long' ? 1 : 0
  scores.SZD = fixture === 'long' ? 100 : 0
  if (fixture === 'short') {
    counts.PAR = 25
    scores.PAR = 60
  }
  const confidence = Object.fromEntries(ALL_SCALE_CODES.map((code) => [code, 'low' as ScaleConfidence]))
  confidence.SZD = 'insufficient'
  return (
    <Container py={8}>
      <Heading>PDF: демонстрационный профиль</Heading>
      <Text mb={5}>
        {isRu
          ? 'Синтетические данные для проверки печати.'
          : 'Synthetic data for checking print output.'}
      </Text>
      <Box asChild display="block" maxW="sm" mb="4">
        <label>
          {isRu ? 'Набор данных' : 'Dataset'}
          <NativeSelect.Root>
            <NativeSelect.Field value={fixture} onChange={(event) => setFixture(event.target.value)}>
              <option value="short">{isRu ? 'Короткий' : 'Short'}</option>
              <option value="long">{isRu ? 'Длинный' : 'Long'}</option>
              <option value="empty">{isRu ? 'Пустой' : 'Empty'}</option>
            </NativeSelect.Field>
            <NativeSelect.Indicator />
          </NativeSelect.Root>
        </label>
      </Box>
      <ReportPrintControls
        id="preview-report"
        source="session"
        subject="Демонстрационный профиль / Sample profile"
        scores={scores}
        relevantCounts={counts}
        confidence={confidence}
      />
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
    </Container>
  )
}
