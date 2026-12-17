import { Link } from '@/i18n/navigation'
import { Box, Button, Container, Heading, HStack, SimpleGrid, Text, VStack } from '@chakra-ui/react'
import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { getEverydayGuide } from '../../_data/everyday-guide'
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

  const contexts = getEverydayGuide(code, locale)
  return (
    <Container maxW="4xl" pt={{ base: '6', md: '12' }} pb="calc(var(--letar-cookie-banner-height, 0px) + 2rem)">
      <VStack asChild align="stretch" gap="7" overflowWrap="anywhere">
        <article>
          <VStack align="stretch" gap="2">
            <Heading
              asChild
              fontFamily="Georgia, serif"
              fontSize={{ base: '4xl', md: '5xl' }}
              fontWeight="normal"
              lineHeight="1.1"
            >
              <h1>{title}</h1>
            </Heading>
            <Text fontSize="lg" maxW="62ch" color="fg.muted">{definition}</Text>
          </VStack>
          <Box bg="bg.subtle" p={{ base: 4, md: 7 }} borderRadius="2xl">
            <Heading asChild color="brand.fg" size="lg" mb="2">
              <h2>{t(contexts ? 'life' : 'situation')}</h2>
            </Heading>
            <Text fontSize="lg" lineHeight="tall">{body[0]}</Text>
          </Box>
          <SimpleGrid columns={{ base: 1, md: 2 }} gap={{ base: 5, md: 8 }}>
            {(['resource', 'difficulty'] as const).map((key, index) => (
              <VStack asChild key={key} align="stretch" gap="2">
                <section>
                  <Heading asChild size="md">
                    <h2>{t(key)}</h2>
                  </Heading>
                  <Text>{body[index + 1]}</Text>
                </section>
              </VStack>
            ))}
            {contexts
              && ([['stress', 0], ['relationships', 1], ['work', 2], ['conversation', 4]] as const).map((
                [key, index],
              ) => (
                <Box as="section" key={key} borderTopWidth="1px" pt="4">
                  <Heading asChild size="md" mb="2">
                    <h2>{t(key)}</h2>
                  </Heading>
                  <Text lineHeight="tall">{contexts[index]}</Text>
                </Box>
              ))}
          </SimpleGrid>
          {contexts && (
            <Box as="section" borderInlineStartWidth="3px" borderColor="brand.fg" ps="5">
              <Heading asChild size="xl" color="brand.fg" mb="2">
                <h2>{t('balance')}</h2>
              </Heading>
              <Text lineHeight="tall">{contexts[3]}</Text>
              <Text color="fg.muted" mt="3">{t('intro')}</Text>
            </Box>
          )}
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
