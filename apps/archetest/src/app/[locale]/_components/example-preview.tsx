import { Box, Heading, HStack, Text, VStack } from '@chakra-ui/react'
import { useLocale, useTranslations } from 'next-intl'
import { EXAMPLE_PROFILE } from '../_data/example-profile'
import { getScaleName } from '../_data/personality-types'
import { formatProfilePercent } from '../_lib/profile-sections'

export function ExamplePreview() {
  const locale = useLocale()
  const isRu = locale === 'ru'
  const t = useTranslations()
  const sections = useTranslations('profileSections')

  return (
    <VStack align="stretch" gap="4">
      <Text fontSize="sm" color="fg.muted">{t('quiz.intro.exampleSynthetic')}</Text>
      <VStack asChild align="stretch" gap="3" listStyleType="none" m="0" p="0">
        <ul>
          {EXAMPLE_PROFILE.map(({ code, score, answers }) => (
            <VStack asChild key={code} gap="1" align="stretch" borderBottomWidth="1px" pb="2">
              <li>
                <HStack justify="space-between" flexWrap="wrap" gap="1">
                  <Text fontWeight="semibold">{getScaleName(code, { audience: 'user' }, isRu)}</Text>
                  <Text fontWeight="medium">
                    {score === null ? sections('noData') : formatProfilePercent(score, locale)}
                  </Text>
                </HStack>
                <Text fontSize="sm" color="fg.muted">{t('history.answers', { count: answers })}</Text>
                {score !== null && (
                  <Box asChild color="brand.fg" w="full" h="1">
                    <svg viewBox="0 0 100 4" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                      <rect width="100" height="4" fill="currentColor" opacity="0.18" />
                      <rect width={score} height="4" fill="currentColor" />
                    </svg>
                  </Box>
                )}
                {code === 'PAR' && (
                  <Box borderInlineStartWidth="2px" ps="3" mb="1" mt="2">
                    <Heading asChild size="sm">
                      <h2>{t('quiz.intro.examplePractice')}</h2>
                    </Heading>
                    <Text mt="1" fontSize="sm" color="fg.muted">{t('quiz.intro.exampleExercise')}</Text>
                  </Box>
                )}
              </li>
            </VStack>
          ))}
        </ul>
      </VStack>
    </VStack>
  )
}
