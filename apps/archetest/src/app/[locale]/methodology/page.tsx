import { Link } from '@/i18n/navigation'
import { Button, Container, Heading, HStack, Text, VStack } from '@chakra-ui/react'
import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { EXAMPLE_PROFILE } from '../_data/example-profile'
import { formatProfilePercent } from '../_lib/profile-sections'
import { getPublicPageAlternates } from '../_lib/public-page-urls'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'methodology' })
  return {
    title: t('title'),
    description: t('description'),
    alternates: getPublicPageAlternates('/methodology', locale),
  }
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
    <Container maxW="3xl" pt={{ base: '6', lg: '12' }} pb="calc(var(--letar-cookie-banner-height, 0px) + 2rem)">
      <VStack align="stretch" gap="6">
        <Heading asChild size={{ base: '2xl', md: '3xl' }}>
          <h1>{t('title')}</h1>
        </Heading>
        <VStack asChild align="stretch" gap="2">
          <section>
            <Heading asChild size="lg">
              <h2>{t('one')}</h2>
            </Heading>
            <Text>{t('oneText')}</Text>
          </section>
        </VStack>
        <VStack asChild align="stretch" gap="2">
          <section>
            <Heading asChild size="lg">
              <h2>{t('score')}</h2>
            </Heading>
            <Text>{t('scoreText')}</Text>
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
              <h2>{t('limits')}</h2>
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
    </Container>
  )
}
