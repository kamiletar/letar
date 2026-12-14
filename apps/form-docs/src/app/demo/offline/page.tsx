'use client'

import { Badge, HStack, Stack, Text } from '@chakra-ui/react'
import { Form } from '@letar/forms'
import { useEffect, useMemo, useState } from 'react'
import { z } from 'zod/v4'
import { DemoLocaleProvider, useDemoLocale } from '../_components/demo-locale'

const buildSchema = (ru: boolean) =>
  z.object({
    title: z
      .string()
      .min(2, ru ? 'Минимум два символа' : 'At least two characters')
      .meta({
        ui: {
          title: (ru ? 'Название отчёта' : 'Report Title'),
          placeholder: (ru ? 'Ежедневный осмотр' : 'Daily inspection'),
        },
      }),
    location: z.string().meta({
      ui: { title: (ru ? 'Место' : 'Location'), placeholder: (ru ? 'Склад А' : 'Warehouse A') },
    }),
    notes: z.string().meta({ ui: { title: (ru ? 'Заметки' : 'Notes') } }),
  })

export default function OfflineDemoPage() {
  return (
    <DemoLocaleProvider>
      <Demo />
    </DemoLocaleProvider>
  )
}

function Demo() {
  const ru = useDemoLocale() === 'ru'

  const Schema = useMemo(() => buildSchema(ru), [ru])

  const [result, setResult] = useState('')
  const [isOnline, setIsOnline] = useState(true)

  useEffect(() => {
    // Синхронизация с navigator.onLine (внешняя система) после монтирования
    // oxlint-disable-next-line react/set-state-in-effect
    setIsOnline(navigator.onLine)
    const on = () => setIsOnline(true)
    const off = () => setIsOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])

  return (
    <>
      <Stack gap={4}>
        <HStack>
          <Badge colorPalette={isOnline ? 'green' : 'red'} size="lg">
            {isOnline ? (ru ? 'В сети' : 'Online') : (ru ? 'Нет сети' : 'Offline')}
          </Badge>
          <Text fontSize="sm" color="fg.muted">
            {ru
              ? 'Отключите сеть и проверьте статус. Демо не хранит данные и не отправляет их.'
              : 'Go offline to check the status. This demo neither stores nor sends data.'}
          </Text>
        </HStack>

        <Form
          schema={Schema}
          initialValue={{ title: '', location: '', notes: '' }}
          onSubmit={() =>
            setResult(
              isOnline ? (ru ? 'Проверено в сети' : 'Checked online') : (ru ? 'Проверено без сети' : 'Checked offline'),
            )}
        >
          <Stack gap={3}>
            <Form.Field.String name="title" />
            <Form.Field.String name="location" />
            <Form.Field.Textarea name="notes" />
            <Form.DebugValues showInProduction />
            <Form.Button.Submit>
              {isOnline ? (ru ? 'Проверить' : 'Check') : (ru ? 'Проверить без сети' : 'Check offline')}
            </Form.Button.Submit>
            <Text role="status">{result}</Text>
          </Stack>
        </Form>
      </Stack>
    </>
  )
}
