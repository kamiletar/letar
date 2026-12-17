import { Link } from '@/i18n/navigation'
import { Box, Container, Grid, Heading, Text, VStack } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import { LuClock } from 'react-icons/lu'
import type { HomeProgress } from '../_lib/home-progress'
import { ExamplePreview } from './example-preview'
import { HomeEntry } from './home-entry'
import { HomeReading } from './home-reading'

export function HomeHero({ data }: { data: HomeProgress }) {
  const t = useTranslations('home')
  const intro = useTranslations('quiz.intro')

  return (
    <HomeEntry
      data={data}
      intro={
        <Heading
          asChild
          fontSize={{ base: 'clamp(2.25rem, 10vw, 3.5rem)', lg: 'clamp(3.5rem, 5.2vw, 4.5rem)' }}
          lineHeight="1.05"
          letterSpacing="-0.045em"
          textWrap="balance"
          maxW="18ch"
        >
          <h1>{intro('title')}</h1>
        </Heading>
      }
      firstVisit={
        <VStack gap="5" align="start" maxW="49ch">
          <Text fontSize={{ base: 'lg', md: 'xl' }} lineHeight="1.5">{t('lead')}</Text>
          <Text display="flex" alignItems="center" gap="2" fontWeight="medium">
            <LuClock aria-hidden style={{ flexShrink: 0 }} />
            {t('time')}
          </Text>
        </VStack>
      }
      conditions={
        <Box fontSize="sm" color="fg.muted" maxW="54ch">
          <Text>{t('limits')}</Text>
          <Box asChild textDecoration="underline" display="inline-flex" alignItems="center" minH="44px">
            <Link href="/privacy">{t('privacy')}</Link>
          </Box>
        </Box>
      }
    >
      <Container maxW="6xl" py={{ base: '10', lg: '16' }}>
        <Grid gap={{ base: '6', lg: '16' }} templateColumns={{ lg: 'minmax(0, 1fr) minmax(0, 1fr)' }}>
          <HomeReading />
          <Box borderWidth="1px" borderRadius="2xl" bg="bg.surface" p={{ base: '4', md: '7' }}>
            <ExamplePreview />
            <Box
              asChild
              textDecoration="underline"
              color="brand.fg"
              fontWeight="semibold"
              minH="44px"
              display="inline-flex"
              alignItems="center"
              mt="3"
            >
              <Link href="/example">{t('explore')}</Link>
            </Box>
          </Box>
        </Grid>
      </Container>
    </HomeEntry>
  )
}
