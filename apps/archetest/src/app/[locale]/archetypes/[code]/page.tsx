import { Link } from '@/i18n/navigation'
import { Button, Container, Heading, HStack, Text, VStack } from '@chakra-ui/react'
import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { ALL_SCALE_CODES, getScaleName, type PersonalityTypeCode } from '../../_data/personality-types'
import { SCALE_GUIDE } from '../../_data/scale-guide'
import { getArchetypeCode, getArchetypePath } from '../../_lib/archetype-path'
import { getProfileDefinitionKey, isFocusScale } from '../../_lib/profile-sections'
import { getPublicPageAlternates } from '../../_lib/public-page-urls'

type Props = { params: Promise<{ locale: string; code: string }> }

export function generateStaticParams() {
  return ALL_SCALE_CODES.map((code) => ({ code: code.toLowerCase() }))
}

async function getArticle(locale: string, code: PersonalityTypeCode) {
  const sections = await getTranslations({ locale, namespace: 'profileSections' })
  const title = isFocusScale(code)
    ? sections(`scales.${code}.label`)
    : getScaleName(code, { audience: 'user' }, locale === 'ru')
  return {
    title,
    definition: sections(getProfileDefinitionKey(code)),
    body: SCALE_GUIDE[code][locale === 'ru' ? 'ru' : 'en'],
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, code: slug } = await params
  const code = getArchetypeCode(slug)
  if (!code) { notFound() }
  const { title, definition } = await getArticle(locale, code)
  return { title, description: definition, alternates: getPublicPageAlternates(getArchetypePath(code), locale) }
}

export default async function ArchetypePage({ params }: Props) {
  const { locale, code: slug } = await params
  const code = getArchetypeCode(slug)
  if (!code) { notFound() }
  setRequestLocale(locale)
  const [{ title, definition, body }, t] = await Promise.all([
    getArticle(locale, code),
    getTranslations({ locale, namespace: 'archetypeGuide' }),
  ])

  return (
    <Container maxW="3xl" pt={{ base: '6', md: '12' }} pb="calc(var(--letar-cookie-banner-height, 0px) + 2rem)">
      <VStack asChild align="stretch" gap="6">
        <article>
          <VStack align="stretch" gap="2">
            <Heading asChild size={{ base: '2xl', md: '3xl' }}>
              <h1>{title}</h1>
            </Heading>
            <Text color="fg.muted">{definition}</Text>
          </VStack>
          {(['situation', 'resource', 'difficulty'] as const).map((key, index) => (
            <VStack asChild key={key} align="stretch" gap="2">
              <section>
                <Heading asChild size="md">
                  <h2>{t(key)}</h2>
                </Heading>
                <Text>{body[index]}</Text>
              </section>
            </VStack>
          ))}
          <HStack flexWrap="wrap">
            <Button asChild variant="plain">
              <Link href="/archetypes">{t('title')}</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/methodology">{t('methodology')}</Link>
            </Button>
            <Button asChild colorPalette="brand">
              <Link href="/test" prefetch={false}>{t('test')}</Link>
            </Button>
          </HStack>
        </article>
      </VStack>
    </Container>
  )
}
