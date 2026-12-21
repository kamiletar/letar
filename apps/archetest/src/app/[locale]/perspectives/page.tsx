import { Link } from '@/i18n/navigation'
import { Box, Container, Text, VStack } from '@chakra-ui/react'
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
        <p className="hz-kicker">{t('peer')}</p>
        <h1 className="hz-chapter">{t('perspectiveTitle')}</h1>
        <Text fontSize="lg" lineHeight="tall">{t('description')}</Text>
        <Perspectives />
        <Box color="brand.fg" textDecoration="underline">
          <Link href="/">{t('home')}</Link>
        </Box>
      </VStack>
    </Container>
  )
}
