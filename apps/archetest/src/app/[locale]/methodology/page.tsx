import { Link } from '@/i18n/navigation'
import { Box, Button, Container, Heading, HStack, Text, VStack } from '@chakra-ui/react'
import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { EXAMPLE_PROFILE } from '../_data/example-profile'
import { formatProfilePercent } from '../_lib/profile-sections'
import { getPublicPageMetadata } from '../_lib/public-page-metadata'
import { CONFIDENCE_THRESHOLDS } from '../_lib/scoring-core'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'methodology' })
  return getPublicPageMetadata('/methodology', locale, t('metaTitle'), t('description'), 'article')
}

export default async function MethodologyPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  const [t, example, profile] = await Promise.all([
    getTranslations({ locale, namespace: 'methodology' }),
    getTranslations({ locale, namespace: 'example' }),
    getTranslations({ locale, namespace: 'profileSections' }),
  ])
  const [measured, zero] = EXAMPLE_PROFILE

  return (
    <Container asChild maxW="3xl" pt={{ base: '6', lg: '12' }} pb="calc(var(--letar-cookie-banner-height, 0px) + 2rem)">
      <main>
        <VStack align="stretch" gap="6">
          <h1 className="hz-chapter">{t('title')}</h1>
          <Text fontSize="lg" lineHeight="tall">{t('start')}</Text>
          <Box>
            <Heading asChild size="xl" mb="3">
              <h2>{t('quick')}</h2>
            </Heading>
            {(['trust', 'many', 'change', 'percent', 'repeat', 'limits'] as const).map((key, i) => (
              <Box asChild key={key} borderBottomWidth="1px" py="1">
                <details open={i === 0}>
                  <Box
                    asChild
                    display="list-item"
                    minH="44px"
                    py="3"
                    fontWeight="semibold"
                    color="brand.fg"
                    cursor="pointer"
                  >
                    <summary>{t(`${key}Q`)}</summary>
                  </Box>
                  <Text lineHeight="tall" pb="4">{t(`${key}A`)}</Text>
                </details>
              </Box>
            ))}
          </Box>
          <Box mt="3" bg="bg.subtle" borderRadius="xl" p="5">
            <Heading asChild size="xl">
              <h2>{t('deep')}</h2>
            </Heading>
            <HStack wrap="wrap" mt="3">
              {(['one', 'score', 'limits'] as const).map((key) => (
                <Button asChild key={key} variant="outline" minH="44px" whiteSpace="normal" h="auto" py="2">
                  <a href={'#' + key}>{t(key)}</a>
                </Button>
              ))}
            </HStack>
          </Box>
          <VStack asChild align="stretch" gap="2">
            <section>
              <Heading asChild size="lg">
                <h2 id="one" tabIndex={-1} style={{ scrollMarginTop: '6rem' }}>{t('one')}</h2>
              </Heading>
              <Text>{t('oneText')}</Text>
            </section>
          </VStack>
          <VStack asChild align="stretch" gap="2">
            <section>
              <Heading asChild size="lg">
                <h2 id="score" tabIndex={-1} style={{ scrollMarginTop: '6rem' }}>{t('score')}</h2>
              </Heading>
              <Text>{t('scoreText')}</Text>
              <Box asChild py="2">
                <details>
                  <Box
                    asChild
                    cursor="pointer"
                    color="brand.fg"
                    fontWeight="medium"
                    display="list-item"
                    minH="44px"
                    py="2"
                  >
                    <summary>{t('detail')}</summary>
                  </Box>
                  <Text lineHeight="tall">{t('formula')}</Text>
                  <Heading asChild mt="4" mb="2" size="md">
                    <h3>{t('confidence')}</h3>
                  </Heading>
                  <Text lineHeight="tall">{t('counts', CONFIDENCE_THRESHOLDS)}</Text>
                  <Text lineHeight="tall" mt="3">{t('selection')}</Text>
                </details>
              </Box>
              <VStack asChild align="stretch" gap="2" ps="5">
                <ul>
                  <li>{t('rank', { score: formatProfilePercent(measured.score, locale), count: measured.answers })}</li>
                  <li>{formatProfilePercent(zero.score, locale)}. {example('INA')}</li>
                  <li>{profile('noData')}. {example('HYI')}</li>
                </ul>
              </VStack>
            </section>
          </VStack>
          <VStack asChild align="stretch" gap="2">
            <section>
              <Heading asChild size="lg">
                <h2 id="limits" tabIndex={-1} style={{ scrollMarginTop: '6rem' }}>{t('limits')}</h2>
              </Heading>
              <Text>{t('limitsText')}</Text>
            </section>
          </VStack>
          <HStack flexWrap="wrap">
            <Button asChild colorPalette="brand">
              <Link href="/example">{t('example')}</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/archetypes">{t('guide')}</Link>
            </Button>
            <Button asChild variant="plain">
              <Link href="/for-professionals">{t('professional')}</Link>
            </Button>
            <Button asChild variant="plain">
              <Link href="/">{t('home')}</Link>
            </Button>
          </HStack>
        </VStack>
      </main>
    </Container>
  )
}
