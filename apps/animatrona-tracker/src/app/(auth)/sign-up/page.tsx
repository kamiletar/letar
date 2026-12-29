'use client'

import { TrackerLogo } from '@/app/_components/tracker-logo'
import { toaster } from '@/app/_components/ui/toaster'
import { signIn, signUp } from '@/lib/auth-client'
import { Box, Button, Container, Heading, HStack, Input, Separator, Text, VStack } from '@chakra-ui/react'
import { useNow } from '@letar/hooks/utility'
import NextLink from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { FaGoogle, FaVk, FaYandex } from 'react-icons/fa'
import { LuBookOpen, LuUserPlus } from 'react-icons/lu'

export default function SignUpPage() {
  const router = useRouter()
  const now = useNow()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [birthDate, setBirthDate] = useState('')
  const [loading, setLoading] = useState(false)

  const handleEmailSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const { error } = await signUp.email({
        email,
        password,
        name,
      })

      if (error) {
        toaster.error({
          title: 'Не удалось создать аккаунт',
          description: 'Проверьте данные или войдите, если уже регистрировались.',
        })
        return
      }
      // Сохраняем birthDate отдельным запросом (Better Auth не поддерживает кастомные поля в signUp)
      if (birthDate) {
        const saved = await fetch('/api/user/birth-date', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ birthDate }),
        }).then((response) => response.ok).catch(() => false)
        if (!saved) { toaster.error({ title: 'Аккаунт создан, но дату рождения сохранить не удалось' }) }
      }

      router.push('/anime')
      router.refresh()
    } catch {
      toaster.error({
        title: 'Ошибка регистрации',
        description: 'Проверьте подключение и повторите попытку.',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleOAuthSignIn = async (provider: 'google' | 'yandex' | 'vk' | 'shikimori') => {
    try {
      if (provider === 'google') {
        const { error } = await signIn.social({ provider: 'google' })
        if (error) { throw error }
      } else {
        // Yandex, VK, Shikimori через genericOAuth плагин (oauth2, не oauth!)
        const { error } = await signIn.oauth2({ providerId: provider })
        if (error) { throw error }
      }
    } catch {
      toaster.error({ title: 'Не удалось войти', description: 'Выберите другой способ входа или повторите попытку.' })
    }
  }

  return (
    <Box minH="100dvh" py={8} bg="bg" display="flex" alignItems="center">
      <Container maxW="400px">
        <VStack gap={8}>
          {/* Logo */}
          <VStack gap={2}>
            <HStack gap={2}>
              <TrackerLogo size={44} />
              <Heading asChild size="xl">
                <h1>Регистрация в Tracker</h1>
              </Heading>
            </HStack>
            <Text color="fg.muted">Выберите сервис или заполните форму.</Text>
          </VStack>

          {/* OAuth Buttons */}
          <VStack gap={3} w="100%">
            <Button w="100%" variant="outline" onClick={() => handleOAuthSignIn('google')}>
              <FaGoogle style={{ marginRight: '8px' }} />
              Продолжить с Google
            </Button>
            <Button w="100%" variant="outline" onClick={() => handleOAuthSignIn('yandex')}>
              <FaYandex style={{ marginRight: '8px' }} />
              Продолжить с Яндексом
            </Button>
            <Button w="100%" variant="outline" onClick={() => handleOAuthSignIn('vk')}>
              <FaVk style={{ marginRight: '8px' }} />
              Продолжить с VK
            </Button>
            <Button w="100%" variant="outline" onClick={() => handleOAuthSignIn('shikimori')}>
              <LuBookOpen style={{ marginRight: '8px' }} />
              Продолжить с Shikimori
            </Button>
          </VStack>

          <HStack w="100%">
            <Separator flex={1} />
            <Text color="fg.muted" fontSize="sm">
              или
            </Text>
            <Separator flex={1} />
          </HStack>

          {/* Email Form */}
          <Box asChild w="100%">
            <form onSubmit={handleEmailSignUp}>
              <VStack gap={4}>
                <VStack gap={1} align="stretch" w="full">
                  <label htmlFor="name">Имя</label>
                  <Input
                    id="name"
                    autoComplete="name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </VStack>
                <VStack gap={1} align="stretch" w="full">
                  <label htmlFor="email">Электронная почта</label>
                  <Input
                    type="email"
                    id="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </VStack>
                <VStack gap={1} align="stretch" w="full">
                  <label htmlFor="password">Пароль (от 8 символов)</label>
                  <Input
                    type="password"
                    id="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={8}
                    required
                  />
                </VStack>
                <VStack gap={1} align="stretch" w="full">
                  <label htmlFor="birth-date">Дата рождения (необязательно)</label>
                  <Input
                    type="date"
                    id="birth-date"
                    autoComplete="bday"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    max={now.toISOString().split('T')[0]}
                    min="1920-01-01"
                  />
                </VStack>
                <Button type="submit" w="100%" colorPalette="brand" loading={loading}>
                  <LuUserPlus style={{ marginRight: '8px' }} />
                  Зарегистрироваться
                </Button>
              </VStack>
            </form>
          </Box>

          {/* Links */}
          <VStack gap={2}>
            <Text fontSize="sm" color="fg.muted">
              Уже есть аккаунт?{' '}
              <NextLink href="/sign-in">
                <Text as="span" color="fg" textDecoration="underline" fontWeight="medium">
                  Войти
                </Text>
              </NextLink>
            </Text>
            <NextLink href="/anime">
              <Text fontSize="sm" color="fg.muted">
                Продолжить без регистрации →
              </Text>
            </NextLink>
          </VStack>
        </VStack>
      </Container>
    </Box>
  )
}
