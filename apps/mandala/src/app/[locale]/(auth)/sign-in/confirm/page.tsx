import { MandalaEmailSignInConfirmation } from '@/app/[locale]/(auth)/sign-in/_components/email-sign-in'
import { Container, Heading, Stack } from '@chakra-ui/react'
import { getTranslations } from 'next-intl/server'

export default async function ConfirmSignInPage() {
  const t = await getTranslations('auth.emailSignIn')
  return (
    <Container maxW="md" py={12}>
      <Stack gap={5}>
        <Heading asChild>
          <h1>{t('confirmLink')}</h1>
        </Heading>
        <MandalaEmailSignInConfirmation />
      </Stack>
    </Container>
  )
}
