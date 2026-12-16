'use client'

import { Box, Button, Heading, Text, VStack } from '@chakra-ui/react'
import { useLocale, useTranslations } from 'next-intl'
import { useState } from 'react'
import { PERSONALITY_TYPES, type PersonalityTypeCode } from '../_data/personality-types'

export function ScoringUpdateNotice({
  scales,
  acknowledge,
  onConfirmed,
}: {
  scales: readonly PersonalityTypeCode[]
  acknowledge: () => Promise<boolean>
  onConfirmed?: () => void
}) {
  const t = useTranslations('quiz.scoringUpdate')
  const locale = useLocale()
  const [status, setStatus] = useState<'idle' | 'saving' | 'error' | 'acknowledged'>('idle')
  if (!scales.length || status === 'acknowledged') { return null }

  const labels = PERSONALITY_TYPES.filter(({ code }) => scales.includes(code))
    .map(({ label, labelEn }) => locale === 'ru' ? label : labelEn)

  async function handleAcknowledge() {
    setStatus('saving')
    try {
      if (await acknowledge()) {
        setStatus('acknowledged')
        onConfirmed?.()
        return
      }
    } catch {
      // Можно продолжить квиз или повторить подтверждение.
    }
    setStatus('error')
  }

  return (
    <VStack align="stretch" gap={3} w="full" maxW="lg" bg="bg.subtle" borderWidth="1px" borderRadius="lg" p={4}>
      <Heading as="h2" size="sm">{t('title')}</Heading>
      <Text>{t('message')}</Text>
      <Box as="details">
        <Box as="summary" cursor="pointer" fontWeight="medium">{t('details')}</Box>
        <Text mt={2}>{t('history', { scales: new Intl.ListFormat(locale).format(labels) })}</Text>
      </Box>
      {status === 'error' && <Text role="status" color="fg.muted">{t('error')}</Text>}
      <Button alignSelf="start" variant="outline" loading={status === 'saving'} onClick={handleAcknowledge}>
        {t('acknowledge')}
      </Button>
    </VStack>
  )
}
