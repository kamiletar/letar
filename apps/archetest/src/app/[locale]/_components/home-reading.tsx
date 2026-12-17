import { Link } from '@/i18n/navigation'
import { Box, Heading, HStack, Text, VStack } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'

export function HomeReading() {
  const t = useTranslations('home')
  const methodology = useTranslations('methodology')
  const profile = useTranslations('profileSections')

  return (
    <VStack asChild align="start" gap="4">
      <section>
        <Heading asChild fontSize={{ base: '3xl', md: '4xl' }} lineHeight="1.15" letterSpacing="tight">
          <h2>{t('report')}</h2>
        </Heading>
        <Text fontSize={{ md: 'lg' }}>{t('result')}</Text>
        <Text fontSize={{ md: 'lg' }}>{t('use')}</Text>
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
  )
}
