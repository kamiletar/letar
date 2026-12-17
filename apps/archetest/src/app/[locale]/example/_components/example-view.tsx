import { Link } from '@/i18n/navigation'
import { Box, Button, Container, Grid, Heading, HStack, Text, VStack } from '@chakra-ui/react'
import { useLocale, useTranslations } from 'next-intl'
import Image from 'next/image'
import { TraitPair } from '../../_components/trait-pair'
import { TraitReview } from '../../_components/trait-review'
import { EXAMPLE_PROFILE } from '../../_data/example-profile'
import { getScaleName } from '../../_data/personality-types'
import { formatProfilePercent, getLeadingCharacterTraits, getProfileScale } from '../../_lib/profile-sections'

const scores = Object.fromEntries(EXAMPLE_PROFILE.flatMap(({ code, score }) => score === null ? [] : [[code, score]]))
const counts = Object.fromEntries(EXAMPLE_PROFILE.map(({ code, answers }) => [code, answers]))

const traits = getLeadingCharacterTraits({ ...scores, OBC: 72 }, { ...counts, OBC: 25 })
export function ExampleView() {
  const locale = useLocale()
  const t = useTranslations('example')
  const quiz = useTranslations('quiz')
  const history = useTranslations('history')
  const profile = useTranslations('profileSections')
  return (
    <Container maxW="5xl" pt={{ base: 6, lg: 12 }} pb="calc(var(--letar-cookie-banner-height, 0px) + 3rem)">
      <VStack align="stretch" gap={{ base: 6, md: 10 }} overflowWrap="anywhere">
        <Grid templateColumns={{ base: 'minmax(0,1fr)', md: 'repeat(2,minmax(0,1fr))' }} gap="6" alignItems="center">
          <VStack align="start" gap="4">
            <Text fontWeight="medium" color="brand.fg">{quiz('intro.exampleSynthetic')}</Text>
            <Heading
              asChild
              fontFamily="Georgia, serif"
              textWrap="balance"
              fontSize={{ base: 'clamp(1.25rem, 9vw, 2.25rem)', md: 'clamp(1.625rem, 4vw, 3rem)' }}
              maxW="full"
              overflowWrap="anywhere"
              lineHeight="1.08"
              fontWeight="normal"
            >
              <h1>{t('title')}</h1>
            </Heading>
            <Text fontSize={{ md: 'lg' }} lineHeight="tall">{t('story')}</Text>
            <Button asChild whiteSpace="normal" maxW="full" minH="44px" h="auto" py="2" size="lg" colorPalette="brand">
              <Link href="/test" prefetch={false}>{t('test')}</Link>
            </Button>
          </VStack>
          <Box w="full" maxW={{ base: '18rem', md: 'full' }} mx="auto" borderRadius="2xl" overflow="hidden">
            <Image
              src="/anna.webp"
              width={960}
              height={640}
              sizes="(max-width: 767px) 288px, 480px"
              alt=""
              loading="eager"
            />
          </Box>
        </Grid>
        <Box borderWidth="1px" bg="bg.surface" borderRadius="2xl" p={{ base: 4, md: 8 }}>
          <Heading asChild size="xl">
            <h2>{t('traits')}</h2>
          </Heading>
          <Text color="fg.muted" mb="5" mt="2">{t('read')}</Text>
          <TraitReview {...traits} demo />
        </Box>
        <TraitPair first="OBC" second="PAR" />
        <VStack align="stretch" gap="3">
          <Heading asChild size="xl">
            <h2>{t('numbers')}</h2>
          </Heading>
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
                  </VStack>
                </details>
              </Box>
            )
          })}
        </VStack>
        <HStack flexWrap="wrap">
          <Button asChild whiteSpace="normal" maxW="full" minH="44px" h="auto" py="2" colorPalette="brand">
            <Link href="/test" prefetch={false}>{t('personal')}</Link>
          </Button>
          <Button asChild whiteSpace="normal" maxW="full" minH="44px" h="auto" py="2" variant="plain">
            <Link href="/">{t('home')}</Link>
          </Button>
          <Button asChild whiteSpace="normal" maxW="full" minH="44px" h="auto" py="2" variant="plain">
            <Link href="/for-professionals#report-example">{t('professional')}</Link>
          </Button>
        </HStack>
      </VStack>
    </Container>
  )
}
