'use client'

import { logoutAction } from '@/app/_actions/auth.actions'
import { signInWithLetarAuth, useSession } from '@/lib/auth-client'
import { TIME_SESSION_SCOPE } from '@/lib/session-return'
import { HStack } from '@chakra-ui/react'
import { ColorModeButton } from '@letar/chakra-provider'
import { notifyAuthSessionChanged } from '@letar/email-auth/next'
import { CookieSettingsButton, UserMenu } from '@letar/ui'

import { LocaleSwitcher } from './locale-switcher'

/** Панель с кнопками переключения языка, темы и пользователя */
export function Toolbar() {
  const { data: session } = useSession()

  async function handleSignOut() {
    const destination = await logoutAction()
    notifyAuthSessionChanged(TIME_SESSION_SCOPE)
    window.location.assign(destination)
  }

  return (
    <HStack pos="fixed" top={4} right={4} zIndex={10} gap={1} opacity={0.7} _hover={{ opacity: 1 }}>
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
  )
}
