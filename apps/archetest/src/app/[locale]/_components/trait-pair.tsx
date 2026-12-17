import { Box, Heading, Text, VStack } from '@chakra-ui/react'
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
      as="section"
      w="full"
      borderRadius="2xl"
      bg="bg.subtle"
      p={{ base: 4, md: 7 }}
      overflowWrap="anywhere"
      data-trait-pair=""
    >
      <VStack gap="3" align="stretch" maxW="72ch">
        <Text color="brand.fg" fontWeight="semibold">{t('dynamic')}</Text>
        <Heading
          asChild
          fontFamily="Georgia, serif"
          fontSize={{ base: '2xl', md: '3xl' }}
          fontWeight="normal"
          lineHeight="1.2"
        >
          <h3>{label(first)} + {label(second)}</h3>
        </Heading>
        <Text lineHeight="tall">{pair[0]}</Text>
        <Text lineHeight="tall">{pair[1]}</Text>
        <Box borderInlineStartWidth="3px" borderColor="brand.fg" ps="4" mt="1">
          <Text color="brand.fg" fontWeight="semibold">{t('advice')}</Text>
          <Text lineHeight="tall">{pair[2]}</Text>
        </Box>
      </VStack>
    </Box>
  )
}
