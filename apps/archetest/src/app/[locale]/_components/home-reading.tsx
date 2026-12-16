import { Link } from '@/i18n/navigation'
import { Box, Container, Heading, HStack, Text, VStack } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'

export function HomeReading() {
  const t = useTranslations('home')
  const methodology = useTranslations('methodology')
  const profile = useTranslations('profileSections')

  return (
    <Container maxW="6xl" pb={{ base: '8', lg: '12' }}>
      <VStack asChild align="start" gap="3" borderTopWidth="1px" pt="6" maxW="65ch">
        <section>
          <Heading asChild size="lg">
            <h2>{t('readingTitle')}</h2>
          </Heading>
          <Text color="fg.muted">{t('reading', { noData: profile('noData') })}</Text>
          <HStack flexWrap="wrap" columnGap="5" rowGap="0">
            <Box asChild minH="44px" display="inline-flex" alignItems="center" textDecoration="underline">
              <Link href="/methodology">{methodology('title')}</Link>
            </Box>
            <Box asChild minH="44px" display="inline-flex" alignItems="center" textDecoration="underline">
              <Link href="/for-professionals">{methodology('professional')}</Link>
            </Box>
          </HStack>
        </section>
      </VStack>
    </Container>
  )
}
