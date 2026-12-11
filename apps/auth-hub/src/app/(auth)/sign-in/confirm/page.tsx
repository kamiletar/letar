import { Card, Heading, Link, Stack, Text } from '@chakra-ui/react'
import type { Metadata } from 'next'
import NextLink from 'next/link'
import { ConfirmEmailSignIn } from './confirm-email-sign-in'

export const metadata: Metadata = { title: 'Подтверждение входа', robots: { index: false, follow: false } }

export default function EmailSignInConfirmPage() {
  return (
    <Card.Root maxW="440px" w="full" mx={4} my={6} borderRadius="2xl">
      <Card.Body asChild p={{ base: 6, sm: 8 }}>
        <Stack gap={4}>
          <Heading size="2xl">Вход в Letar</Heading>
          <Text>Подтвердите вход в Ключницу в этом браузере.</Text>
          <ConfirmEmailSignIn />
          <Link asChild>
            <NextLink href="/sign-in">Запросить новое письмо</NextLink>
          </Link>
        </Stack>
      </Card.Body>
    </Card.Root>
  )
}
