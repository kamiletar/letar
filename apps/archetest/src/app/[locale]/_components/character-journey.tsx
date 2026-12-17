'use client'
import { Link } from '@/i18n/navigation'
import { Box, Button, Grid, Heading, NativeSelect, Text, VStack } from '@chakra-ui/react'
import { useLocale, useTranslations } from 'next-intl'
import { type ReactNode, useState } from 'react'
import { LuChevronDown, LuChevronUp, LuUsers } from 'react-icons/lu'
import { getCharacterReading, LIFE_AREAS } from '../_data/character-readings'
import type { PersonalityTypeCode } from '../_data/personality-types'
import { getTraitPair } from '../_data/trait-pairs'
import type { Evidence } from '../_lib/answer-evidence'
import { ReportFeedback } from './report-feedback'
import { StrengthCard } from './strength-card'

type Trait = { code: PersonalityTypeCode; example: { title: string } }
export function Portrait({ traits }: { traits: Trait[] }) {
  const t = useTranslations('journey')
  const locale = useLocale()
  const [first, second] = traits
  const data = getCharacterReading(first.code, locale)
  if (!data) { return null }
  const pair = second && getTraitPair(first.code, second.code, locale)
  return (
    <Box borderInlineStartWidth="3px" borderColor="brand.400" ps={{ base: 4, md: 6 }} mb="6" maxW="70ch">
      <Heading asChild size="md" color="brand.fg">
        <h3>{t('portrait')}</h3>
      </Heading>
      <Text fontSize={{ base: 'xl', md: '2xl' }} lineHeight="1.4" fontFamily="Georgia, serif" my="3">
        {data.portrait}
      </Text>
      {pair && <Text mb="2">{t('pair', { trait: second.example.title })} {pair[0]}</Text>}
      <Text lineHeight="tall">
        <strong>{t('next')}.</strong> {pair?.[2] ?? data.actions[5]}
      </Text>
    </Box>
  )
}

function Reveal({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <Box borderTopWidth="1px">
      <Button
        variant="plain"
        colorPalette="brand"
        w="full"
        py="4"
        px="0"
        h="auto"
        whiteSpace="normal"
        textAlign="start"
        justifyContent="space-between"
        fontSize="md"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {label}
        {open ? <LuChevronUp aria-hidden /> : <LuChevronDown aria-hidden />}
      </Button>
      {open && <Box pb="5">{children}</Box>}
    </Box>
  )
}

export function TraitExploration({ trait, evidence }: { trait: Trait; evidence?: Evidence }) {
  const t = useTranslations('journey')
  const locale = useLocale()
  const [area, setArea] = useState(0)
  const data = getCharacterReading(trait.code, locale)
  if (!data) { return null }
  const rows = evidence?.filter((row) => row.code === trait.code)
  const ru = locale === 'ru'
  return (
    <Box mt="6" data-print-hide="">
      <Reveal key={'answers' + trait.code} label={t('evidence')}>
        <Text color="fg.muted" mb="3">{rows?.length ? t('reason') : t('missing')}</Text>
        {rows?.map((row, i) => (
          <Box key={i} pt="3" pb="2" maxW="72ch">
            <Text>{ru ? row.scenario : row.scenarioEn}</Text>
            <Text fontWeight="semibold" color="brand.fg" my="1">{ru ? row.answer : row.answerEn}</Text>
            <Text color="fg.muted" fontSize="sm">{t(row.kind)}</Text>
          </Box>
        ))}
      </Reveal>
      <Box borderTopWidth="1px" py="6">
        <Heading asChild size="xl">
          <h4>{t('balance')}</h4>
        </Heading>
        <Text my="3" maxW="70ch" color="fg.muted">{t('guide')}</Text>
        <Grid templateColumns={{ md: 'repeat(3,minmax(0,1fr))' }} gap="1">
          {(['less', 'enough', 'more'] as const).map((key, i) => (
            <Box
              key={key}
              borderRadius="lg"
              p="4"
              bg={i === 1 ? 'brand.50' : 'bg.subtle'}
              _dark={{ bg: i === 1 ? 'gray.900' : 'bg.subtle' }}
            >
              <Text mb="1" color={i === 1 ? 'brand.fg' : 'fg.muted'} fontWeight="semibold">{t(key)}</Text>
              <Text>{data.balance[i]}</Text>
            </Box>
          ))}
        </Grid>
        <Grid templateColumns={{ md: 'minmax(12rem,1fr) 2fr' }} alignItems="center" mt="5" gap="4">
          <Box asChild>
            <label>
              <Text as="span" fontWeight="medium">{t('area')}</Text>
              <NativeSelect.Root mt="2">
                <NativeSelect.Field
                  minH="44px"
                  value={area}
                  onChange={(e) => setArea(Number(e.target.value))}
                  aria-label={t('area')}
                >
                  {LIFE_AREAS.map((key, i) => <option value={i} key={key}>{t(key)}</option>)}
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
            </label>
          </Box>
          <Text aria-live="polite" fontSize="lg" lineHeight="tall" color="brand.fg">{data.actions[area]}</Text>
        </Grid>
      </Box>
      <Reveal key={'card' + trait.code} label={t('card')}>
        <StrengthCard reading={data} code={trait.code} title={trait.example.title} />
      </Reveal>
      <Reveal label={t('feedback')}>
        <ReportFeedback />
      </Reveal>
      <VStack align="start" gap="2" borderTopWidth="1px" pt="5">
        <Heading asChild size="lg">
          <h4>{t('peer')}</h4>
        </Heading>
        <Text maxW="65ch">{t('intro')}</Text>
        <Button asChild variant="outline" colorPalette="brand" whiteSpace="normal" minH="44px" h="auto" py="2">
          <Link href="/perspectives">
            <LuUsers aria-hidden />
            {t('open')}
          </Link>
        </Button>
      </VStack>
    </Box>
  )
}
