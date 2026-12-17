import { Container } from '@chakra-ui/react'
import { setRequestLocale } from 'next-intl/server'
import { Together } from './together'

type Props = { params: Promise<{ locale: string }> }
export async function generateMetadata({ params }: Props) {
  const { locale } = await params
  return { title: locale === 'ru' ? 'Как нам вместе' : 'Better together', robots: { index: false, follow: false } }
}
export default async function TogetherPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <Container asChild maxW="5xl" mb={{ base: '48', md: '24' }} py={{ base: 6, md: 12 }} overflowWrap="anywhere">
      <main>
        <Together />
      </main>
    </Container>
  )
}
