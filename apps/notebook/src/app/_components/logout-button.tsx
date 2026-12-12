'use client'

import { logoutAction } from '@/app/_actions/logout.action'
import { NOTEBOOK_SESSION_SCOPE } from '@/lib/auth-client'
import { clearOfflinePages } from '@/lib/offline/page-cache'
import { Button, Text } from '@chakra-ui/react'
import { notifyAuthSessionChanged } from '@letar/email-auth/next'
import { useState, useTransition } from 'react'

export function LogoutButton() {
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState(false)

  function logout() {
    setError(false)
    startTransition(async () => {
      try {
        const destination = await logoutAction()
        notifyAuthSessionChanged(NOTEBOOK_SESSION_SCOPE)
        await clearOfflinePages()
        window.location.assign(destination)
      } catch {
        setError(true)
      }
    })
  }

  return (
    <>
      <Button variant="ghost" onClick={logout} disabled={pending} loading={pending}>Выйти</Button>
      {error && <Text role="alert">Не удалось выйти. Попробуйте ещё раз.</Text>}
    </>
  )
}
