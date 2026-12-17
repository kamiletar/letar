'use client'

import { Box, Heading, HStack, Text } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import { type ReactNode, useId } from 'react'

export interface QuizPortion {
  answered: number
  skipped: number
  saveStatus: 'inTab' | 'saving' | 'saved' | 'failed'
}

export function QuizPortionSummary({ portion, children }: { portion: QuizPortion; children?: ReactNode }) {
  const t = useTranslations('quiz.portionSummary')
  const headingId = useId()
  return (
    <Box
      as="section"
      aria-labelledby={headingId}
      w="full"
      p={{ base: 4, md: 8 }}
      borderRadius="2xl"
      borderWidth="1px"
      bg="bg.surface"
    >
      <HStack gapX="4" gapY="1" flexWrap="wrap" fontSize="sm" color="fg.muted" borderBottomWidth="1px" pb="4" mb="4">
        <Heading id={headingId} as="h2" size="md" color="fg">{t('title')}</Heading>
        <Text>{t('answered', { count: portion.answered })}</Text>
        <Text>{t('skipped', { count: portion.skipped })}</Text>
        <Text role="status">{t(`status.${portion.saveStatus}`)}</Text>
      </HStack>
      {children}
    </Box>
  )
}
