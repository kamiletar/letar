'use client'

import { useSession } from '@/lib/auth-client'
import { emailSignInCallback } from '@/lib/email-sign-in-paths'
import { Box, Button, Collapsible, Heading, Link, Stack, Tabs, Text } from '@chakra-ui/react'
import NextLink from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { LuArrowLeft, LuChevronDown, LuMail } from 'react-icons/lu'
import { usePostSignInCallback } from '../../_hooks/use-post-sign-in-callback'
import { EmailSignInForm } from './email-sign-in-form'
import { LoginForm } from './login-form'
import { AuthOAuthButtons } from './oauth-buttons'
import { PasskeySignInButton } from './passkey-button'
import { TelegramSignInButton } from './telegram-button'

interface SignInFlowProps {
  otherProviders: ('google' | 'github' | 'facebook')[]
  hasTelegram: boolean
}

/** По одному решению на экране; адрес сохраняется при смене почтового способа. */
export function SignInFlow({ otherProviders, hasTelegram }: SignInFlowProps) {
  const [step, setStep] = useState<'methods' | 'email'>('methods')
  const searchParams = useSearchParams()
  const [emailMethod, setEmailMethod] = useState('letter')
  const [email, setEmail] = useState(searchParams.get('email') ?? '')
  const titleRef = useRef<HTMLHeadingElement>(null)
  const emailButtonRef = useRef<HTMLButtonElement>(null)
  const mounted = useRef(false)
  const callbackURL = usePostSignInCallback()
  const { data: session } = useSession()
  const errorCode = searchParams.get('error')
  const linkError = errorCode !== null
    && ['INVALID_TOKEN', 'invalid_token', 'EXPIRED_TOKEN', 'INVALID_MAGIC_LINK'].includes(errorCode)

  useEffect(() => {
    if (mounted.current) {
      if (step === 'email') { titleRef.current?.focus() }
      else { emailButtonRef.current?.focus() }
    }
    mounted.current = true
  }, [step])

  return (
    <Stack gap={6}>
      <Stack gap={2}>
        <Text color="fg.muted" fontSize="sm" fontWeight="medium">LETAR · ЕДИНЫЙ АККАУНТ</Text>
        <Heading asChild size="2xl" outline="none">
          <h1 ref={titleRef} tabIndex={-1}>{step === 'methods' ? 'Вход в Letar' : 'Вход по почте'}</h1>
        </Heading>
        <Text color="fg.muted" fontSize="sm">
          {step === 'methods'
            ? 'Выберите удобный способ. Он подойдёт и для первого входа.'
            : 'В письме придут ссылка и код. Можно также войти с паролем.'}
        </Text>
      </Stack>

      {errorCode && (
        <Text role="alert" color="fg.error" fontSize="sm">
          {linkError
            ? 'Ссылка могла устареть или уже была использована. Запросите новое письмо.'
            : errorCode === 'OIDC_RESTART'
            ? 'Срок запроса приложения истёк. Начните вход заново из приложения.'
            : 'Не удалось завершить вход. Попробуйте ещё раз или выберите другой способ.'}
        </Text>
      )}

      {session && step === 'methods' && (
        <Stack role="status" gap={2}>
          <Text fontSize="sm">Вы вошли как {session.user.email}</Text>
          {!searchParams.has('client_id') && (
            <Button
              variant="outline"
              onClick={() => window.location.assign(emailSignInCallback(callbackURL, window.location.origin))}
            >
              Продолжить
            </Button>
          )}
        </Stack>
      )}

      {step === 'methods'
        ? (
          <Stack
            gap={3}
            css={{
              '& button': { justifyContent: 'flex-start', textAlign: 'start', paddingInline: '20px', gap: '12px' },
              '& button > svg': { width: '20px', height: '20px', flexShrink: 0 },
            }}
          >
            <Button ref={emailButtonRef} variant="outline" minH="48px" onClick={() => setStep('email')}>
              <LuMail aria-hidden="true" /> Продолжить с почтой
            </Button>
            <AuthOAuthButtons providers={['vk', 'yandex']} />
            <Collapsible.Root>
              <Collapsible.Trigger asChild>
                <Button variant="plain" color="fg.muted" fontSize="sm" minH="44px" w="full">
                  Другие способы <LuChevronDown aria-hidden="true" />
                </Button>
              </Collapsible.Trigger>
              <Collapsible.Content>
                <Stack gap={3} pt={2}>
                  <AuthOAuthButtons providers={otherProviders} />
                  <PasskeySignInButton alwaysVisible />
                  {hasTelegram && <TelegramSignInButton />}
                </Stack>
              </Collapsible.Content>
            </Collapsible.Root>
          </Stack>
        )
        : (
          <Stack gap={4}>
            <Tabs.Root
              value={emailMethod}
              onValueChange={({ value }) => setEmailMethod(value)}
              variant="enclosed"
              fitted
            >
              <Tabs.List aria-label="Способ входа по почте" mb={5}>
                <Tabs.Trigger value="letter" minH="44px">По письму</Tabs.Trigger>
                <Tabs.Trigger value="password" minH="44px">С паролем</Tabs.Trigger>
              </Tabs.List>
              <Tabs.Content value="letter" p={0}>
                {emailMethod === 'letter' && <EmailSignInForm initialEmail={email} onEmailChange={setEmail} />}
              </Tabs.Content>
              <Tabs.Content value="password" p={0}>
                {emailMethod === 'password' && <LoginForm initialEmail={email} onEmailChange={setEmail} />}
              </Tabs.Content>
            </Tabs.Root>
            <Button variant="plain" color="fg.muted" minH="44px" alignSelf="center" onClick={() => setStep('methods')}>
              <LuArrowLeft aria-hidden="true" /> Все способы входа
            </Button>
          </Stack>
        )}

      <Box borderTopWidth="1px" pt={5}>
        <Text color="fg.muted" fontSize="sm" lineHeight="tall">
          Впервые здесь? Создадим аккаунт автоматически при входе через сервис или по письму.
        </Text>
        <Text color="fg.muted" fontSize="xs" mt={3}>
          Один аккаунт для всех сервисов Letar.{' '}
          <Link asChild textDecoration="underline">
            <NextLink href="/privacy">Конфиденциальность</NextLink>
          </Link>
        </Text>
      </Box>
    </Stack>
  )
}
