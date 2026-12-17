'use client'

import { Box, Button, Grid, Heading, HStack, NativeSelect, Text, VStack } from '@chakra-ui/react'
import { useLocale, useTranslations } from 'next-intl'
import Image from 'next/image'
import { useState } from 'react'
import { LuLightbulb, LuMessageCircle, LuTriangleAlert } from 'react-icons/lu'
import { getGrowthPractices } from '../_data/growth-practices'
import { formatArchetypeName, getPersonalityType, type PersonalityTypeCode } from '../_data/personality-types'
import type { Evidence } from '../_lib/answer-evidence'
import { formatProfilePercent, type getLeadingCharacterTraits } from '../_lib/profile-sections'
import { confidenceFromCount, type ScaleConfidence } from '../_lib/scoring-core'
import { Portrait, TraitExploration } from './character-journey'
import { PracticeBookmarkButton } from './practice-bookmark'

interface TraitReviewProps extends ReturnType<typeof getLeadingCharacterTraits> {
  confidence?: Partial<Record<PersonalityTypeCode, ScaleConfidence>> | null
  userId?: string | null
  cumulative?: boolean
  evidence?: Evidence
  demo?: boolean
}

export function TraitReview({ leaders, onlyZeros, confidence, userId, cumulative, demo, evidence }: TraitReviewProps) {
  const locale = useLocale()
  const isRu = locale === 'ru'
  const t = useTranslations('quiz.portionSummary')
  const sections = useTranslations('profileSections')
  const labels = useTranslations('home')
  const [selected, setSelected] = useState<PersonalityTypeCode>()
  const options = leaders.flatMap(({ code, score, interval }) => {
    const practices = getGrowthPractices(code)
    const index = practices.findIndex((practice) => practice.example)
    const practice = practices[index]
    const example = practice?.example?.[isRu ? 'ru' : 'en']
    if (!example) { return [] }
    return [{ code, score, interval, example, practice, index }]
  })
  const current = options.find(({ code }) => code === selected) ?? options[0]
  if (!current) {
    return (
      <Box maxW="65ch" py="3">
        <Text fontWeight="medium">{onlyZeros ? sections('zeroCharacterScores') : t('noTrait')}</Text>
        <Text mt="2" color="fg.muted">{t('reflect')}</Text>
      </Box>
    )
  }

  const { code, score, interval, example, practice, index } = current
  const low = confidence?.[code] === 'low' || confidenceFromCount(interval.n) === 'low'
  const tied = options.some((option) => option.code !== code && option.interval.tieGroup === interval.tieGroup)
  return (
    <Box w="full" minW="0" overflowWrap="anywhere" data-trait-review="">
      {!demo && <Text mb="4" color="fg.muted">{cumulative ? t('profileCaveat') : t('traitCaveat')}</Text>}
      {!demo && <Portrait traits={options} />}
      {options.length > 1 && (
        <>
          <NativeSelect.Root display={{ md: 'none' }} mb="4" color="brand.fg">
            <NativeSelect.Field
              aria-label={t('choose')}
              value={code}
              minH="44px"
              fontWeight="semibold"
              onChange={(event) => setSelected(options.find((item) => item.code === event.target.value)?.code)}
            >
              {options.map((item) => <option key={item.code} value={item.code}>{item.example.title}</option>)}
            </NativeSelect.Field>
            <NativeSelect.Indicator />
          </NativeSelect.Root>
          <HStack
            display={{ base: 'none', md: 'flex' }}
            flexWrap="wrap"
            gap="2"
            mb="5"
            role="group"
            aria-label={t('choose')}
          >
            {options.map((option) => (
              <Button
                key={option.code}
                aria-pressed={option.code === code}
                variant={option.code === code ? 'solid' : 'outline'}
                colorPalette="brand"
                borderRadius="full"
                h="auto"
                minH="44px"
                py="2"
                whiteSpace="normal"
                onClick={() => setSelected(option.code)}
              >
                {option.example.title}
              </Button>
            ))}
          </HStack>
        </>
      )}
      <Grid
        templateColumns={{ base: 'minmax(0, 1fr)', lg: 'minmax(0, 2fr) minmax(0, 3fr)' }}
        gap={{ base: '6', lg: '10' }}
        alignItems="start"
      >
        <VStack align="start" gap="3" minW="0">
          {options.length === 1 && <Text color="brand.fg" fontWeight="semibold">{example.title}</Text>}
          <Heading
            asChild
            fontFamily="Georgia, serif"
            fontWeight="normal"
            fontSize={{ base: 'clamp(1.35rem, 7vw, 1.875rem)', md: '4xl' }}
            maxW="full"
            hyphens="auto"
            lineHeight="1.1"
            color="brand.fg"
          >
            <h3 aria-live="polite">{formatArchetypeName(getPersonalityType(code), isRu)}</h3>
          </Heading>
          <HStack gapX="3" flexWrap="wrap" align="baseline">
            <Text fontSize="xl" fontWeight="semibold">{formatProfilePercent(score, locale)}</Text>
            <Text fontSize="sm">{t('traitAnswers', { count: interval.n })}</Text>
          </HStack>
          <Text fontSize="sm" color="fg.muted">{t('score')}</Text>
          {low && <Text fontSize="sm" color="warning.fg">{t('few')}</Text>}
          {tied && <Text fontSize="sm" color="fg.muted">{t('close')}</Text>}
          {!demo && (
            <Box display={{ base: 'none', lg: 'block' }} maxW="19rem" mt="2">
              <Image src="/paths.webp" width={780} height={520} sizes="304px" alt="" loading="eager" />
            </Box>
          )}
        </VStack>
        <VStack align="stretch" gap="5" minW="0">
          <Box>
            <HStack color="accent.fg" mb="1">
              <LuMessageCircle aria-hidden />
              <Heading asChild size="lg">
                <h4>{labels('strength')}</h4>
              </Heading>
            </HStack>
            <Text lineHeight="tall">{example.strength}</Text>
          </Box>
          <Box>
            <HStack color="warning.fg" mb="1">
              <LuTriangleAlert aria-hidden />
              <Heading asChild size="lg">
                <h4>{labels('trap')}</h4>
              </Heading>
            </HStack>
            <Text lineHeight="tall">{example.trap}</Text>
          </Box>
          <Box bg="brand.50" _dark={{ bg: 'gray.900' }} p={{ base: '4', md: '5' }} borderRadius="xl">
            <HStack color="brand.fg" mb="2">
              <LuLightbulb aria-hidden />
              <Heading asChild size="lg">
                <h4>{t('practice')}</h4>
              </Heading>
            </HStack>
            <Text lineHeight="tall">{isRu ? practice.text : practice.textEn}</Text>
            {userId && <PracticeBookmarkButton key={userId + code} userId={userId} code={code} index={index} />}
          </Box>
        </VStack>
      </Grid>
      {!demo && <TraitExploration trait={current} evidence={evidence} />}
    </Box>
  )
}
