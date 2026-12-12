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
      p={{ base: 4, md: 5 }}
      borderRadius="xl"
      borderWidth="1px"
      bg="bg.subtle"
    >
      <Heading id={headingId} as="h2" size="md">{t('title')}</Heading>
      <HStack mt="2" gapX="4" gapY="1" flexWrap="wrap" fontSize="sm" color="fg.muted">
        <Text>{t('answered', { count: portion.answered })}</Text>
        <Text>{t('skipped', { count: portion.skipped })}</Text>
        <Text role="status">{t(`status.${portion.saveStatus}`)}</Text>
      </HStack>
      {children}
    </Box>
  )
}
