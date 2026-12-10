import { Link } from '@/i18n/navigation'
import { Button, Container, Heading, Text, VStack } from '@chakra-ui/react'
import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { redirect } from 'next/navigation'
import { LuArrowLeft } from 'react-icons/lu'
import { getResultHistoryAction } from '../_actions/result-history.action'
import { ResultHistory } from './_components/result-history'

export const metadata: Metadata = { robots: { index: false, follow: false } }

export default async function HistoryPage() {
  const [data, t, locale] = await Promise.all([
    getResultHistoryAction(),
    getTranslations('history'),
    getLocale(),
  ])
  if (!data) {
    redirect('/sign-in?callbackURL=' + encodeURIComponent(locale === 'en' ? '/en/history' : '/history'))
  }

  return (
    <Container maxW="5xl" py={{ base: 4, md: 8 }}>
      <VStack align="stretch" gap={{ base: 4, md: 6 }}>
        <Button asChild variant="plain" alignSelf="start" px={0} minH="44px" color="fg.muted">
          <Link href="/#my-profile">
            <LuArrowLeft aria-hidden />
            {t('profile')}
          </Link>
        </Button>
        <VStack align="stretch" gap={2}>
          <Heading asChild size={{ base: '2xl', md: '3xl' }} letterSpacing="tight">
            <h1>{t('title')}</h1>
          </Heading>
          <Text color="fg.muted">{t('description')}</Text>
        </VStack>
        <ResultHistory data={data} />
      </VStack>
    </Container>
  )
}
