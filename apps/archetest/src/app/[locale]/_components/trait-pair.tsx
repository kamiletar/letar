import { Box, Text, VStack } from '@chakra-ui/react'
import { useLocale, useTranslations } from 'next-intl'
import { getGrowthPractices } from '../_data/growth-practices'
import type { PersonalityTypeCode } from '../_data/personality-types'
import { getTraitPair } from '../_data/trait-pairs'

export function TraitPair({ first, second }: { first: PersonalityTypeCode; second: PersonalityTypeCode }) {
  const lang = useLocale() === 'ru' ? 'ru' : 'en'
  const t = useTranslations('profileDetails')
  const pair = getTraitPair(first, second, lang)
  if (!pair) { return null }
  const label = (code: PersonalityTypeCode) =>
    getGrowthPractices(code).find((item) => item.example)?.example?.[lang].title
  return (
    <Box
      asChild
      w="full"
      borderRadius="2xl"
      bg="bg.subtle"
      p={{ base: 4, md: 7 }}
      overflowWrap="anywhere"
    >
      <section data-trait-pair="">
        <VStack gap="3" align="stretch" maxW="72ch">
          <p className="hz-kicker">{t('dynamic')}</p>
          <h3 className="hz-title">{label(first)} + {label(second)}</h3>
          <Text lineHeight="tall">{pair[0]}</Text>
          <Text lineHeight="tall">{pair[1]}</Text>
          <Box borderInlineStartWidth="1px" borderColor="brand.fg" ps="4" mt="1">
            <Text color="brand.fg" fontWeight="semibold">{t('advice')}</Text>
            <Text lineHeight="tall">{pair[2]}</Text>
          </Box>
        </VStack>
      </section>
    </Box>
  )
}
