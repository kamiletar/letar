'use client'
import { Link } from '@/i18n/navigation'
import { Box, Button, type ButtonProps, Heading, Text, VStack } from '@chakra-ui/react'
import { useLocale } from 'next-intl'
import type { ReactNode } from 'react'
import { getCharacterReading } from '../_data/character-readings'
import type { Trait } from './model'

export function useCopy() {
  const lang = useLocale()
  const tr = (ru: string, en: string) => lang === 'ru' ? ru : en
  const date = (value: number) => new Date(value).toLocaleString(lang, { dateStyle: 'medium', timeStyle: 'short' })
  const strength = (code: Trait) => getCharacterReading(code, lang)!.strengths[0]
  return { tr, lang, date, strength }
}

export function Choice(props: ButtonProps) {
  return (
    <Button
      variant={props['aria-pressed'] ? 'solid' : 'outline'}
      colorPalette="teal"
      borderRadius="full"
      fontSize="md"
      px="5"
      whiteSpace="normal"
      height="auto"
      minH="44px"
      py="2"
      maxW="full"
      {...props}
    />
  )
}
export function Title({ children }: { children: ReactNode }) {
  return (
    <Heading asChild fontFamily="Georgia, serif" fontWeight="normal" size="2xl" lineHeight="short">
      <h2>{children}</h2>
    </Heading>
  )
}
export function Hero({ compact = false, description }: { compact?: boolean; description?: string }) {
  const { tr } = useCopy()
  const label = tr('Как нам вместе', 'Better together')
  return (
    <Box
      w="full"
      borderRadius="2xl"
      bg="orange.subtle"
      color="fg"
      data-print-hide=""
      overflow="hidden"
      display="grid"
      gridTemplateColumns={{ base: '1fr', md: '1.6fr 1fr' }}
    >
      <VStack align="start" gap="3" p={{ base: 5, md: compact ? 6 : 9 }} pb={{ base: 1, md: 7 }}>
        <Heading
          asChild
          fontFamily="Georgia, serif"
          fontSize={compact ? '3xl' : { base: '4xl', md: '5xl' }}
          lineHeight="1.1"
          fontWeight="normal"
        >
          {compact ? <h3>{label}</h3> : <h1>{label}</h1>}
        </Heading>
        <Text fontSize={compact ? 'md' : 'lg'} lineHeight="tall">
          {description ?? tr(
            'Сравните привычки с близким человеком или коллегой. Узнайте, что важно каждому из вас, и выберите одну договорённость на неделю.',
            'Compare habits with someone close or a colleague. Discover what matters to each of you and choose one agreement to try for a week.',
          )}
        </Text>
        {compact && (
          <Choice asChild variant="solid">
            <Link href="/together">{tr('Сравнить привычки', 'Compare habits')}</Link>
          </Choice>
        )}
      </VStack>
      <Box
        aria-hidden
        alignSelf="end"
        justifySelf="end"
        w={{ base: '65%', md: 'full' }}
        aspectRatio={470 / 254}
        bgImage="url(/together.svg)"
        bgSize="contain"
        bgRepeat="no-repeat"
        bgPos="bottom right"
      />
    </Box>
  )
}
