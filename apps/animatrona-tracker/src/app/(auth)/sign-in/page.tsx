'use client'

import { TrackerLogo } from '@/app/_components/tracker-logo'
import { signInWithLetarAuth } from '@/lib/auth-client'
import { Box, Button, Container, Heading, HStack, Text, VStack } from '@chakra-ui/react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'
import { LuKeyRound } from 'react-icons/lu'

function SignInContent() {
  const searchParams = useSearchParams()
  const returnTo = searchParams.get('returnTo') ?? '/'

  return (
    <Box minH="100dvh" py={8} bg="bg" display="flex" alignItems="center">
      <Container maxW="400px">
        <VStack gap={8}>
          <VStack gap={2}>
            <HStack gap={2}>
              <TrackerLogo size={44} />
              <Heading asChild size="xl">
                <h1>Вход в Tracker</h1>
              </Heading>
            </HStack>
            <Text color="fg.muted">Используйте единый аккаунт Letar.</Text>
          </VStack>

          <Button w="100%" colorPalette="brand" onClick={() => signInWithLetarAuth(returnTo)}>
            <LuKeyRound style={{ marginRight: '8px' }} />
            Войти через Ключницу
          </Button>
          <Link href="/anime" style={{ textDecoration: 'underline' }}>Открыть каталог без входа</Link>
        </VStack>
      </Container>
    </Box>
  )
}

/**
 * Next.js требует Suspense-boundary для useSearchParams в client-компоненте
 * при static rendering, иначе prerender падает.
 */
export default function SignInPage() {
  return (
    <Suspense>
      <SignInContent />
    </Suspense>
  )
}
