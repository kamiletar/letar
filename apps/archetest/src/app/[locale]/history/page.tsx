import { Link } from '@/i18n/navigation'
import { Button, Container, Heading, Text, VStack } from '@chakra-ui/react'
import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { redirect } from 'next/navigation'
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
    <Container maxW="4xl" py={{ base: 5, md: 10 }}>
      <VStack align="stretch" gap={4}>
        <Button asChild variant="plain" alignSelf="start" px={0} minH="44px">
          <Link href="/#my-profile">{t('profile')}</Link>
        </Button>
        <Heading asChild size="2xl">
          <h1>{t('title')}</h1>
        </Heading>
        <Text color="fg.muted">{t('description')}</Text>
        <ResultHistory data={data} />
      </VStack>
    </Container>
  )
}
