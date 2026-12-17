import { Link } from '@/i18n/navigation'
import { Box, Button, Container, Heading, SimpleGrid, Text, VStack } from '@chakra-ui/react'
import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { getScaleName } from '../_data/personality-types'
import { getArchetypePath } from '../_lib/archetype-path'
import { isFocusScale, PROFILE_SECTIONS } from '../_lib/profile-sections'
import { getPublicPageAlternates } from '../_lib/public-page-urls'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'archetypeGuide' })
  return {
    title: t('title'),
    description: t('description'),
    alternates: getPublicPageAlternates('/archetypes', locale),
  }
}

export default async function ArchetypeIndexPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  const [guide, sections] = await Promise.all([
    getTranslations({ locale, namespace: 'archetypeGuide' }),
    getTranslations({ locale, namespace: 'profileSections' }),
  ])

  return (
    <Container maxW="5xl" pt={{ base: '6', md: '12' }} pb="calc(var(--letar-cookie-banner-height, 0px) + 2rem)">
      <VStack align="stretch" gap="6">
        <VStack align="stretch" gap="2">
          <Heading
            asChild
            fontFamily="Georgia, serif"
            fontSize={{ base: '4xl', md: '5xl' }}
            lineHeight="1.1"
            fontWeight="normal"
          >
            <h1>{guide('title')}</h1>
          </Heading>
          <Text color="fg.muted" lineHeight="tall" maxW="65ch">{guide('description')}</Text>
        </VStack>
        <SimpleGrid columns={{ base: 1, md: 2 }} gap="4" alignItems="start">
          {PROFILE_SECTIONS.map(({ title, codes }) => (
            <VStack
              asChild
              key={title}
              align="stretch"
              gap="2"
              p="4"
              borderTopWidth="1px"
              gridColumn={title === 'character' ? '1 / -1' : undefined}
            >
              <section>
                <Heading asChild size="md">
                  <h2>{sections(title)}</h2>
                </Heading>
                <SimpleGrid
                  asChild
                  columns={title === 'character' ? { base: 1, md: 2 } : 1}
                  listStyleType="none"
                  gap="0"
                >
                  <ul>
                    {codes.map((code) => (
                      <li key={code}>
                        <Box asChild display="inline-flex" alignItems="center" minH="44px" textDecoration="underline">
                          <Link href={getArchetypePath(code)} prefetch={false}>
                            {isFocusScale(code)
                              ? sections(`scales.${code}.label`)
                              : getScaleName(code, { audience: 'user' }, locale === 'ru')}
                          </Link>
                        </Box>
                      </li>
                    ))}
                  </ul>
                </SimpleGrid>
              </section>
            </VStack>
          ))}
        </SimpleGrid>
        <Button asChild variant="outline" alignSelf="start">
          <Link href="/methodology">{guide('methodology')}</Link>
        </Button>
      </VStack>
    </Container>
  )
}
