import { Link } from '@/i18n/navigation'
import { Box, Button, Container, Heading, HStack, Text, VStack } from '@chakra-ui/react'
import { useLocale, useTranslations } from 'next-intl'
import { EXAMPLE_PROFILE } from '../../_data/example-profile'
import { getScaleName } from '../../_data/personality-types'
import { formatProfilePercent, getProfileScale } from '../../_lib/profile-sections'

const scores = Object.fromEntries(EXAMPLE_PROFILE.flatMap(({ code, score }) => score === null ? [] : [[code, score]]))
const counts = Object.fromEntries(EXAMPLE_PROFILE.map(({ code, answers }) => [code, answers]))

export function ExampleView() {
  const locale = useLocale()
  const t = useTranslations('example')
  const quiz = useTranslations('quiz')
  const history = useTranslations('history')
  const profile = useTranslations('profileSections')
  return (
    <Container maxW="3xl" py={{ base: '6', lg: '12' }}>
      <VStack align="stretch" gap="5">
        <Heading asChild size={{ base: '2xl', md: '3xl' }}>
          <h1>{t('title')}</h1>
        </Heading>
        <Text color="fg.muted">{quiz('intro.exampleSynthetic')}</Text>
        <VStack align="stretch" gap="3">
          {EXAMPLE_PROFILE.map(({ code }, index) => {
            const { score, answered } = getProfileScale(code, scores, counts)
            return (
              <Box key={code} asChild borderWidth="1px" borderRadius="lg" bg="bg.subtle">
                <details open={index === 0}>
                  <Box
                    asChild
                    px="4"
                    py="3"
                    cursor="pointer"
                    _focusVisible={{ outline: '2px solid', outlineColor: 'brand.fg', outlineOffset: '2px' }}
                  >
                    <summary>
                      <Text asChild fontWeight="semibold">
                        <span>{getScaleName(code, { audience: 'user' }, locale === 'ru')}</span>
                      </Text>
                      {' · '}
                      {score === null ? profile('noData') : formatProfilePercent(score, locale)}
                      {' · '}
                      {history('answers', { count: answered ?? 0 })}
                    </summary>
                  </Box>
                  <VStack align="stretch" px="4" pb="4" gap="3">
                    <Text>{t(code, { count: answered ?? 0 })}</Text>
                    {code === 'PAR' && (
                      <Box borderInlineStartWidth="2px" ps="3">
                        <Heading asChild size="sm">
                          <h2>{quiz('intro.examplePractice')}</h2>
                        </Heading>
                        <Text mt="1" color="fg.muted">{quiz('intro.exampleExercise')}</Text>
                      </Box>
                    )}
                  </VStack>
                </details>
              </Box>
            )
          })}
        </VStack>
        <HStack flexWrap="wrap">
          <Button asChild colorPalette="brand">
            <Link href="/test" prefetch={false}>{t('test')}</Link>
          </Button>
          <Button asChild variant="plain">
            <Link href="/">{t('home')}</Link>
          </Button>
          <Button asChild variant="plain">
            <Link href="/for-professionals#report-example">{t('professional')}</Link>
          </Button>
        </HStack>
      </VStack>
    </Container>
  )
}
