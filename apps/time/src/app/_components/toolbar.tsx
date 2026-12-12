'use client'

import { getLogoutTarget, logoutAction } from '@/app/_actions/auth.actions'
import { signInWithLetarAuth, useSession } from '@/lib/auth-client'
import { TIME_SESSION_SCOPE } from '@/lib/session-return'
import { Alert, HStack, Stack } from '@chakra-ui/react'
import { ColorModeButton } from '@letar/chakra-provider'
import { notifyAuthSessionChanged } from '@letar/email-auth/next'
import { CookieSettingsButton, UserMenu } from '@letar/ui'
import { useLocale } from 'next-intl'
import { useState } from 'react'

import { LocaleSwitcher } from './locale-switcher'

/** Панель с кнопками переключения языка, темы и пользователя */
export function Toolbar() {
  const { data: session } = useSession()
  const locale = useLocale()
  const [logoutFailed, setLogoutFailed] = useState(false)

  async function handleSignOut() {
    setLogoutFailed(false)
    try {
      const { hubSignOut, returnTo } = await getLogoutTarget()
      if (hubSignOut) {
        const response = await fetch(hubSignOut, {
          method: 'POST',
          credentials: 'include',
          headers: { 'X-Time-Sign-Out': '1' },
          redirect: 'error',
        })
        if (!response.ok) {
          throw new Error('Выход из Ключницы не выполнен')
        }
      }
      await logoutAction()
      notifyAuthSessionChanged(TIME_SESSION_SCOPE)
      window.location.assign(returnTo)
    } catch {
      setLogoutFailed(true)
    }
  }

  return (
    <Stack pos="fixed" top={4} right={4} zIndex={10} align="end" maxW="calc(100vw - 2rem)">
      <HStack gap={1} opacity={0.7} _hover={{ opacity: 1 }}>
        <LocaleSwitcher />
        <ColorModeButton />
        <CookieSettingsButton appKey="time" />
        <UserMenu
          session={session?.user ?? null}
          onSignIn={() => signInWithLetarAuth()}
          onSignOut={handleSignOut}
          profileHref="/profile"
        />
      </HStack>
      {logoutFailed && (
        <Alert.Root status="error" size="sm">
          <Alert.Indicator />
          <Alert.Description>
            {locale === 'ru' ? 'Не удалось выйти. Попробуйте ещё раз.' : 'Could not sign out. Please try again.'}
          </Alert.Description>
        </Alert.Root>
      )}
    </Stack>
  )
}
