'use client'

import { Link } from '@/i18n/navigation'
import { Alert, Button, Dialog, HStack, Input, Portal, Text, VStack } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import { type FormEvent, useId, useRef, useState } from 'react'
import { z } from 'zod/v4'
import { linkPsychologistAction } from '../_actions/psychologist.action'

const emailSchema = z.email()

export function PsychologistAccessPreview({ onLinked, onPreview }: {
  onLinked: (name: string) => void
  onPreview?: () => void
}) {
  const t = useTranslations('settings')
  const emailId = useId()
  const emailInput = useRef<HTMLInputElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const initiator = useRef<HTMLElement | null>(null)
  const cancel = useRef<HTMLButtonElement>(null)
  const focusEmail = useRef(false)
  const inFlight = useRef(false)
  const [email, setEmail] = useState('')
  const [pendingEmail, setPendingEmail] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function preview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pendingEmail || inFlight.current) { return }
    const address = email.trim()
    if (!emailSchema.safeParse(address).success) {
      setError(t('accessEmailInvalid'))
      emailInput.current?.focus()
      return
    }
    const active = document.activeElement
    initiator.current = active instanceof HTMLElement && event.currentTarget.contains(active) ? active : trigger.current
    focusEmail.current = false
    setError(null)
    onPreview?.()
    setPendingEmail(address)
  }

  async function confirm() {
    if (!pendingEmail || pendingEmail !== email.trim() || inFlight.current) { return }
    inFlight.current = true
    setSubmitting(true)
    setError(null)
    try {
      const result = await linkPsychologistAction({ email: pendingEmail })
      if (result.data) {
        setEmail('')
        onLinked(result.data.psychologistName || result.data.psychologistEmail || pendingEmail)
      } else {
        setError(result.error || t('accessError'))
      }
    } catch {
      setError(t('accessError'))
    } finally {
      inFlight.current = false
      setSubmitting(false)
      setPendingEmail(null)
    }
  }

  return (
    <VStack align="stretch" w="full" gap="2">
      <form onSubmit={preview} noValidate>
        <Text asChild fontSize="sm" fontWeight="semibold">
          <label htmlFor={emailId}>{t('psychologistEmail')}</label>
        </Text>
        <HStack mt="1" gap="2" flexWrap="wrap">
          <Input
            ref={emailInput}
            id={emailId}
            type="email"
            autoComplete="email"
            value={email}
            disabled={submitting}
            onChange={(event) => {
              setEmail(event.target.value)
              setPendingEmail(null)
              setError(null)
            }}
            minW="10rem"
            minH="44px"
            flex="1"
          />
          <Button ref={trigger} type="submit" colorPalette="brand" minH="44px">{t('link')}</Button>
        </HStack>
      </form>
      {error && (
        <Alert.Root role="alert" status="error" variant="outline">
          <Alert.Indicator />
          <Alert.Description>{error}</Alert.Description>
        </Alert.Root>
      )}
      <Dialog.Root
        open={pendingEmail !== null}
        onOpenChange={({ open }) => {
          if (!open && !inFlight.current) { setPendingEmail(null) }
        }}
        closeOnEscape={!submitting}
        closeOnInteractOutside={!submitting}
        initialFocusEl={() => cancel.current}
        finalFocusEl={() => focusEmail.current ? emailInput.current : initiator.current ?? trigger.current}
        onExitComplete={() => {
          // При быстром закрытии диалог может не успеть перехватить фокус.
          if (focusEmail.current) { emailInput.current?.focus({ preventScroll: true }) }
        }}
      >
        <Portal>
          <Dialog.Backdrop />
          <Dialog.Positioner pb="calc(var(--letar-cookie-banner-height, 0px) + 1rem)">
            <Dialog.Content>
              <Dialog.Header>
                <Dialog.Title>{t('accessTitle')}</Dialog.Title>
              </Dialog.Header>
              <Dialog.Body>
                <VStack align="stretch" gap="3">
                  <Text fontWeight="semibold" overflowWrap="anywhere">{pendingEmail}</Text>
                  <Dialog.Description>{t('whatSees')}</Dialog.Description>
                  <Text fontSize="sm" color="fg.muted">{t('accessRevokeHint')}</Text>
                </VStack>
              </Dialog.Body>
              <Dialog.Footer flexWrap="wrap">
                <Button
                  variant="ghost"
                  disabled={submitting}
                  onClick={() => {
                    focusEmail.current = true
                    setPendingEmail(null)
                  }}
                  minH="44px"
                >
                  {t('accessEdit')}
                </Button>
                <Button
                  ref={cancel}
                  variant="outline"
                  disabled={submitting}
                  onClick={() => setPendingEmail(null)}
                  minH="44px"
                >
                  {t('cancel')}
                </Button>
                <Button colorPalette="brand" onClick={confirm} loading={submitting} minH="44px">
                  {t('accessConfirm')}
                </Button>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </VStack>
  )
}

export function PsychologistAccessSettingsLink() {
  const t = useTranslations('settings')
  return (
    <Button asChild size="sm" minH="44px" variant="outline">
      <Link href="/settings#psychologist-access">{t('accessManage')}</Link>
    </Button>
  )
}
