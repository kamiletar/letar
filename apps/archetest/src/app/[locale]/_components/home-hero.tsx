import { Link } from '@/i18n/navigation'
import { Box, Container, Heading, Text, VStack } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import type { HomeProgress } from '../_lib/home-progress'
import { ExamplePreview } from './example-preview'
import { HomeEntry } from './home-entry'

export function HomeHero({ data }: { data: HomeProgress }) {
  const t = useTranslations('home')
  const intro = useTranslations('quiz.intro')

  return (
    <Container maxW="6xl" pt={{ base: '8', lg: '16' }} pb={{ base: '8', lg: '12' }}>
      <HomeEntry
        data={data}
        intro={
          <Heading asChild size={{ base: '3xl', md: '4xl' }} maxW="24ch" textWrap="balance" letterSpacing="tight">
            <h1>{intro('title')}</h1>
          </Heading>
        }
        firstVisit={
          <VStack gap="3" align="start" maxW="60ch">
            <Text fontSize={{ base: 'md', md: 'lg' }}>{t('lead')}</Text>
            <Text fontWeight="semibold">{t('time')}</Text>
            {!data.userId && <Text color="fg.muted">{t('guest')}</Text>}
          </VStack>
        }
        conditions={
          <Box maxW="60ch" fontSize="sm" color="fg.muted">
            {t('limits')}{' '}
            <Box asChild textDecoration="underline" display="inline-flex" alignItems="center" minH="44px">
              <Link href="/privacy">{t('privacy')}</Link>
            </Box>
          </Box>
        }
      >
        <ExamplePreview />
        <Box
          asChild
          textDecoration="underline"
          fontWeight="semibold"
          minH="44px"
          display="inline-flex"
          alignItems="center"
          mt="3"
        >
          <Link href="/example">{t('explore')}</Link>
        </Box>
      </HomeEntry>
    </Container>
  )
}
