'use client'

import { Box, Button, Dialog, HStack, Portal, Text, VStack } from '@chakra-ui/react'
import Image from 'next/image'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { LuCircleCheck, LuFolder, LuHardDrive } from 'react-icons/lu'

import { toaster } from '@/components/ui/toaster'
import { formatBytes } from '@/lib/format-utils'

interface SetupState {
  needsSetup: boolean
  defaultLibraryPath: string
}

/**
 * Полноэкранный wizard выбора папки библиотеки при первом запуске.
 * Показывается только если libraryPath не задан в Settings.
 */
export function SetupWizardOverlay({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SetupState | null>(null)
  const [libraryPath, setLibraryPath] = useState('')
  const [step, setStep] = useState<1 | 2>(1)
  const [disk, setDisk] = useState<{ path: string; free: number } | null>(null)
  const freeSpace = disk?.path === libraryPath ? disk.free : null
  const [choosing, setChoosing] = useState(false)
  const [error, setError] = useState('')
  const titleRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    titleRef.current?.focus()
  }, [step])
  const [isCompleting, setIsCompleting] = useState(false)

  useEffect(() => {
    const statusRequest = window.electronAPI?.app.getSetupStatus()
      ?? Promise.resolve({ needsSetup: false, defaultLibraryPath: '' })
    statusRequest.then((status) => {
      setState(status)
      setLibraryPath(status.defaultLibraryPath)
    }).catch(() => toaster.error({ title: 'Не удалось проверить настройки библиотеки. Перезапустите приложение.' }))
  }, [])

  // Загружаем инфо о диске при изменении пути
  useEffect(() => {
    if (!libraryPath || !state?.needsSetup) {
      return
    }
    let current = true
    window.electronAPI?.app.getDiskInfo(libraryPath).then((info) => {
      if (current) { setDisk(info ? { path: libraryPath, free: info.free } : null) }
    }).catch(() => {
      if (current) { setDisk(null) }
    })
    return () => {
      current = false
    }
  }, [libraryPath, state?.needsSetup])

  if (!state?.needsSetup) {
    return state ? children : null
  }

  const handleSelectFolder = async () => {
    if (choosing) { return }
    setChoosing(true)
    setError('')
    try {
      const folder = await window.electronAPI?.dialog.selectFolder()
      if (folder) { setLibraryPath(folder) }
    } catch {
      setError('Не удалось открыть окно выбора папки. Попробуйте ещё раз.')
    } finally {
      setChoosing(false)
    }
  }

  const handleComplete = async () => {
    if (!libraryPath || isCompleting || !window.electronAPI) {
      return
    }
    setError('')
    setIsCompleting(true)
    try {
      await window.electronAPI?.app.completeSetup(libraryPath)
      setState((prev) => (prev ? { ...prev, needsSetup: false } : null))
    } catch {
      setError('Не удалось завершить настройку. Проверьте доступ к папке или выберите другую.')
      setIsCompleting(false)
    }
  }

  return (
    <Dialog.Root
      open
      size="full"
      placement="center"
      scrollBehavior="outside"
      closeOnEscape={false}
      closeOnInteractOutside={false}
      initialFocusEl={() => titleRef.current}
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner zIndex={9999}>
          <Dialog.Content bg="bg" alignItems="center" justifyContent="center" py={8} aria-busy={isCompleting}>
            <VStack gap={8} maxW="520px" w="full" px={6}>
              {/* Логотип / иконка */}
              <VStack gap={3}>
                <Image src="/paws.svg" width={72} height={72} alt="" unoptimized />
                <Text color="fg.muted" fontSize="sm">Animatrona Desktop · Шаг {step} из 2</Text>
                <Dialog.Title ref={titleRef} tabIndex={-1} fontSize="2xl" textAlign="center">
                  {step === 1 ? 'Где хранить библиотеку?' : 'Проверьте папку библиотеки'}
                </Dialog.Title>
                <Dialog.Description color="fg.muted" textAlign="center">
                  {step === 1
                    ? 'Выберите папку для коллекции. Серии можно будет добавить после настройки.'
                    : 'Внутри этой папки Desktop создаст хранилище IPFS.'}
                </Dialog.Description>
                {error && <Text role="alert" color="fg.error" textAlign="center">{error}</Text>}
              </VStack>

              {step === 1 && (
                <VStack gap={4} w="full">
                  {/* Выбор папки */}
                  <Box w="full">
                    <Text fontSize="sm" color="fg.muted" mb={2}>
                      Папка библиотеки
                    </Text>
                    <HStack gap={2} wrap="wrap">
                      <Box
                        minW="min(100%, 12rem)"
                        flex={1}
                        p={3}
                        bg="bg.subtle"
                        borderRadius="md"
                        borderWidth="1px"
                        borderColor="border.subtle"
                      >
                        <Text fontSize="sm" color="fg" wordBreak="break-all">
                          {libraryPath || 'Не выбрана'}
                        </Text>
                      </Box>
                      <Button
                        variant="outline"
                        loading={choosing}
                        loadingText="Выбор папки"
                        onClick={handleSelectFolder}
                      >
                        <LuFolder />
                        Выбрать папку
                      </Button>
                    </HStack>
                  </Box>

                  {/* Свободное место */}
                  {freeSpace !== null && (
                    <HStack w="full" p={3} bg="bg.subtle" borderRadius="md" gap={2}>
                      <LuHardDrive color="var(--chakra-colors-fg-muted)" />
                      <Text fontSize="sm" color="fg.muted">
                        Свободно на диске: <strong>{formatBytes(freeSpace)}</strong>
                      </Text>
                    </HStack>
                  )}

                  <Text fontSize="sm" color="fg.muted" textAlign="center">
                    Для данных IPFS понадобится дополнительное место на этом диске.
                  </Text>

                  <Button
                    colorPalette="purple"
                    size="lg"
                    w="full"
                    disabled={!libraryPath || choosing}
                    onClick={() => {
                      setError('')
                      setStep(2)
                    }}
                  >
                    Далее
                  </Button>
                </VStack>
              )}

              {step === 2 && (
                <VStack gap={4} w="full">
                  <VStack gap={3} w="full" p={4} bg="bg.subtle" borderRadius="lg" align="start" overflowWrap="anywhere">
                    <HStack gap={2}>
                      <LuCircleCheck color="var(--chakra-colors-green-400)" />
                      <Text fontSize="sm">
                        <strong>Библиотека:</strong> {libraryPath}
                      </Text>
                    </HStack>
                    <HStack gap={2}>
                      <LuCircleCheck color="var(--chakra-colors-green-400)" />
                      <Text fontSize="sm">
                        <strong>Хранилище IPFS:</strong> {libraryPath}/ipfs
                      </Text>
                    </HStack>
                  </VStack>

                  <Text fontSize="sm" color="fg.muted" textAlign="center">
                    Папку можно изменить в разделе «Настройки → Библиотека».
                  </Text>

                  <HStack gap={3} w="full">
                    <Button
                      variant="outline"
                      flex={1}
                      onClick={() => {
                        setError('')
                        setStep(1)
                      }}
                      disabled={isCompleting}
                    >
                      Назад
                    </Button>
                    <Button
                      colorPalette="purple"
                      flex={1}
                      onClick={handleComplete}
                      loading={isCompleting}
                      loadingText="Настраиваем…"
                    >
                      Готово
                    </Button>
                  </HStack>
                </VStack>
              )}
            </VStack>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
