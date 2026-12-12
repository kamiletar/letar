'use client'

import { useSession } from '@/lib/auth-client'
import { Card, HStack, Text, VStack } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState } from 'react'
import { LuShieldCheck, LuUser } from 'react-icons/lu'
import { getMyLinkedPsychologistsAction } from '../_actions/psychologist.action'
import { PsychologistAccessPreview, PsychologistAccessSettingsLink } from './psychologist-access-preview'

export function PsychologistLinkBlock() {
  const { data: session } = useSession()
  return session?.user ? <PsychologistLink key={session.user.id} /> : null
}

function PsychologistLink() {
  const t = useTranslations('psychologistLink')
  const [name, setName] = useState<string | null>(null)
  const focusStatus = useRef(false)
  const status = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    let active = true
    void getMyLinkedPsychologistsAction().then((result) => {
      const link = result.data.find(({ status }) => status === 'ACTIVE')
      if (active && link) { setName((current) => current ?? (link.psychologist.name || link.psychologist.email)) }
    }).catch(() => undefined)
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (name && focusStatus.current) {
      focusStatus.current = false
      status.current?.focus()
    }
  }, [name])

  return (
    <Card.Root w="full" variant={name ? 'subtle' : 'outline'}>
      <Card.Body py="3">
        <VStack align="start" gap="2">
          {name
            ? (
              <>
                <HStack gap="2">
                  <LuShieldCheck aria-hidden="true" />
                  <Text ref={status} role="status" tabIndex={-1} fontSize="sm">
                    {t('canSee', { psychologistName: name })}
                  </Text>
                </HStack>
                <PsychologistAccessSettingsLink />
              </>
            )
            : (
              <>
                <HStack gap="2">
                  <LuUser aria-hidden="true" />
                  <Text fontSize="sm" fontWeight="bold">{t('title')}</Text>
                </HStack>
                <PsychologistAccessPreview
                  onLinked={(value) => {
                    focusStatus.current = true
                    setName(value)
                  }}
                />
              </>
            )}
        </VStack>
      </Card.Body>
    </Card.Root>
  )
}
