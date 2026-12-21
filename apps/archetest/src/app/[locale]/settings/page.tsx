'use client'

import { useSession } from '@/lib/auth-client'
import { Alert, Box, Button, Card, Container, Dialog, Heading, HStack, Portal, Text, VStack } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import { useCallback, useEffect, useRef, useState } from 'react'
import { LuShieldOff, LuTrash2, LuTriangleAlert, LuUser } from 'react-icons/lu'
import { deleteMyQuizDataAction } from '../_actions/data-deletion.action'
import { getMyLinkedPsychologistsAction, revokePsychologistAction } from '../_actions/psychologist.action'
import { PsychologistAccessPreview, PsychologistAccessSettingsLink } from '../_components/psychologist-access-preview'
import { removePracticeBookmark } from '../_lib/practice-bookmark'
import { PsychologistMessages } from './_components/psychologist-messages'
import { ResultsTokens } from './_components/results-tokens'

/**
 * Страница настроек пользователя — привязка психолога
 */
export default function SettingsPage() {
  const { data: session } = useSession()
  const t = useTranslations('settings')

  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string; linkToAccess?: boolean } | null>(
    null,
  )
  const [links, setLinks] = useState<Awaited<ReturnType<typeof getMyLinkedPsychologistsAction>>['data']>([])
  const [revokeTarget, setRevokeTarget] = useState<{ id: string; name: string } | null>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const revokeInitiator = useRef<HTMLButtonElement>(null)
  const accessHeading = useRef<HTMLHeadingElement>(null)
  // Удаление своих данных (152-ФЗ, право на удаление)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const deleteCancelRef = useRef<HTMLButtonElement>(null)

  const loadLinks = useCallback(async () => {
    const result = await getMyLinkedPsychologistsAction()
    setLinks(result.data)
  }, [])

  useEffect(() => {
    if (session?.user) {
      // Загрузка данных с сервера при монтировании/смене сессии, не производное
      // от пропсов значение
      // oxlint-disable-next-line react/set-state-in-effect
      loadLinks()
    }
  }, [session?.user, loadLinks])

  const handleDeleteData = async () => {
    const userId = session?.user?.id
    setDeleting(true)
    const result = await deleteMyQuizDataAction()
    setDeleting(false)
    setDeleteOpen(false)
    if (result.error) {
      setMessage({ type: 'error', text: t('deleteDataError') })
    } else {
      const removed = !userId || removePracticeBookmark(userId)
      const message = t('deleteDataSuccess', { count: result.deleted ?? 0 })
      setMessage({ type: 'success', text: removed ? message : `${message} ${t('deleteBookmarkError')}` })
    }
  }

  const handleRevokeConfirm = async () => {
    if (!revokeTarget) {
      return
    }
    const { id } = revokeTarget
    try {
      const result = await revokePsychologistAction(id)
      if (result.error) {
        setMessage({ type: 'error', text: result.error })
      } else {
        setLinks((current) => current.filter((link) => link.id !== id))
        setMessage({ type: 'success', text: t('accessRevoked') })
      }
    } catch {
      setMessage({ type: 'error', text: t('accessRevokeError') })
    } finally {
      setRevokeTarget(null)
    }
  }

  if (!session?.user) {
    return (
      <Container maxW="2xl" py={12}>
        <Text color="fg.muted">{t('title')}</Text>
      </Container>
    )
  }

  const activeLinks = links.filter((l) => l.status === 'ACTIVE')

  return (
    <Container maxW="2xl" py={12}>
      <VStack gap={8} align="start" w="100%">
        <h1 className="hz-chapter">{t('title')}</h1>

        <ResultsTokens key={session.user.id} />

        {/* Сообщения от привязанных психологов (волна 7.5) — если есть */}
        <PsychologistMessages />

        {/* Секция привязки психолога */}
        <Card.Root id="psychologist-access" w="100%" variant="outline" scrollMarginTop="6rem">
          <Card.Body>
            <VStack align="start" gap={4}>
              <HStack gap={2}>
                <LuUser size={20} />
                <Heading ref={accessHeading} tabIndex={-1} size="md">{t('myPsychologist')}</Heading>
              </HStack>

              <Text fontSize="sm" color="fg.muted">
                {t('myPsychologistDesc')}
              </Text>

              <Box p={3} bg="bg.subtle" borderRadius="md" w="100%">
                <Text fontSize="xs" color="fg.subtle">
                  {t('whatSees')}
                </Text>
              </Box>

              {/* Активные связи */}
              {activeLinks.map((link) => (
                <Card.Root key={link.id} w="100%" variant="subtle">
                  <Card.Body>
                    {
                      /* wrap + minW=0: на 390px длинный email и кнопка не помещаются в строку —
                        кнопка уходит вниз, а не за край карточки */
                    }
                    <HStack justify="space-between" w="100%" wrap="wrap" gap={3}>
                      <VStack align="start" gap={0} minW={0}>
                        <Text fontWeight="bold" overflowWrap="anywhere">
                          {link.psychologist.name || link.psychologist.email}
                        </Text>
                        <Text fontSize="sm" color="fg.muted" overflowWrap="anywhere">
                          {link.psychologist.email}
                        </Text>
                      </VStack>
                      <Button
                        size="sm"
                        variant="outline"
                        colorPalette="red"
                        onClick={(event) => {
                          revokeInitiator.current = event.currentTarget
                          setRevokeTarget({
                            id: link.id,
                            name: link.psychologist.name || link.psychologist.email,
                          })
                        }}
                      >
                        <LuShieldOff size={14} />
                        {t('revoke')}
                      </Button>
                    </HStack>
                  </Card.Body>
                </Card.Root>
              ))}

              {/* Форма привязки */}
              <PsychologistAccessPreview
                key={session.user.id}
                onPreview={() => setMessage(null)}
                onLinked={(name) => {
                  setMessage({ type: 'success', text: t('accessLinked', { name }), linkToAccess: true })
                  void loadLinks()
                }}
              />

              {message && (
                <Alert.Root status={message.type === 'error' ? 'error' : 'success'} variant="outline" borderRadius="md">
                  {message.type === 'error' && (
                    <Alert.Indicator>
                      <LuTriangleAlert />
                    </Alert.Indicator>
                  )}
                  <Alert.Description>
                    <VStack align="start" gap="2">
                      <Text>{message.text}</Text>
                      {message.linkToAccess && <PsychologistAccessSettingsLink />}
                    </VStack>
                  </Alert.Description>
                </Alert.Root>
              )}
            </VStack>
          </Card.Body>
        </Card.Root>

        {/* Секция управления своими данными (152-ФЗ: право на удаление) */}
        <Card.Root w="100%" variant="outline">
          <Card.Body>
            <VStack align="start" gap={4}>
              <HStack gap={2}>
                <LuTrash2 size={20} />
                <Heading size="md">{t('myData')}</Heading>
              </HStack>

              <Text fontSize="sm" color="fg.muted">
                {t('myDataDesc')}
              </Text>

              <Button variant="outline" colorPalette="red" onClick={() => setDeleteOpen(true)}>
                <LuTrash2 size={14} />
                {t('deleteData')}
              </Button>
            </VStack>
          </Card.Body>
        </Card.Root>
      </VStack>

      {/* Диалог подтверждения удаления данных */}
      <Dialog.Root
        open={deleteOpen}
        onOpenChange={(e) => {
          if (!e.open) {
            setDeleteOpen(false)
          }
        }}
        initialFocusEl={() => deleteCancelRef.current}
        role="alertdialog"
      >
        <Portal>
          <Dialog.Backdrop />
          <Dialog.Positioner>
            <Dialog.Content>
              <Dialog.Header>
                <Dialog.Title>{t('deleteDataTitle')}</Dialog.Title>
              </Dialog.Header>
              <Dialog.Body>
                <Text>{t('deleteDataConfirm')}</Text>
              </Dialog.Body>
              <Dialog.Footer>
                <Button ref={deleteCancelRef} variant="outline" onClick={() => setDeleteOpen(false)}>
                  {t('cancel')}
                </Button>
                <Button colorPalette="red" onClick={handleDeleteData} loading={deleting} ml={3}>
                  {t('deleteDataAction')}
                </Button>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>

      {/* Диалог подтверждения отзыва */}
      <Dialog.Root
        open={!!revokeTarget}
        onOpenChange={(e) => {
          if (!e.open) {
            setRevokeTarget(null)
          }
        }}
        initialFocusEl={() => cancelRef.current}
        finalFocusEl={() => revokeInitiator.current?.isConnected ? revokeInitiator.current : accessHeading.current}
      >
        <Portal>
          <Dialog.Backdrop />
          <Dialog.Positioner>
            <Dialog.Content>
              <Dialog.Header>
                <Dialog.Title>{t('revokeTitle')}</Dialog.Title>
              </Dialog.Header>
              <Dialog.Body>
                <Text>{t('revokeConfirm', { name: revokeTarget?.name ?? '' })}</Text>
              </Dialog.Body>
              <Dialog.Footer>
                <Button ref={cancelRef} variant="outline" onClick={() => setRevokeTarget(null)}>
                  {t('cancel')}
                </Button>
                <Button colorPalette="red" onClick={handleRevokeConfirm} ml={3}>
                  {t('revokeAction')}
                </Button>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </Container>
  )
}
