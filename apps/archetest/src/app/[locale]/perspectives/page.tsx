import { Link } from '@/i18n/navigation'
import { Box, Container, Heading, Text, VStack } from '@chakra-ui/react'
import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { Perspectives } from './perspectives'

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'journey' })
  return { title: t('peer'), robots: { index: false, follow: false } }
}

export default async function PerspectivesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations({ locale, namespace: 'journey' })
  return (
    <Container maxW="3xl" py={{ base: 8, md: 16 }}>
      <VStack align="stretch" gap="5" overflowWrap="anywhere">
        <Text fontWeight="semibold" color="accent.fg">{t('peer')}</Text>
        <Heading
          asChild
          fontFamily="Georgia, serif"
          fontSize={{ base: '3xl', md: '5xl' }}
          lineHeight="1.1"
          fontWeight="normal"
          color="brand.fg"
        >
          <h1>{t('perspectiveTitle')}</h1>
        </Heading>
        <Text fontSize="lg" lineHeight="tall">{t('description')}</Text>
        <Perspectives />
        <Box color="brand.fg" textDecoration="underline">
          <Link href="/">{t('home')}</Link>
        </Box>
      </VStack>
    </Container>
  )
}
