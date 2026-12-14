'use client'

import { Box, Code, Heading, Stack, Text, VStack } from '@chakra-ui/react'
import { Form } from '@letar/forms'
import type { FormAnalyticsEvent } from '@letar/forms/analytics'
import { useFormAnalytics } from '@letar/forms/analytics'
import { useMemo, useState } from 'react'
import { z } from 'zod/v4'
import { SubmittedDataPreview } from '../_components'
import { DemoLocaleProvider, useDemoLocale } from '../_components/demo-locale'

const buildSchema = (ru: boolean) =>
  z.object({
    name: z.string().meta({
      ui: { title: (ru ? 'Имя' : 'Name'), placeholder: (ru ? 'Введите имя' : 'Enter your name') },
    }),
    email: z
      .string()
      .email(ru ? 'Проверьте адрес почты' : 'Check your email address')
      .meta({ ui: { title: (ru ? 'Электронная почта' : 'Email'), placeholder: 'user@example.com' } }),
    message: z.string().meta({
      ui: { title: (ru ? 'Сообщение' : 'Message'), placeholder: (ru ? 'Ваше сообщение…' : 'Your message...') },
    }),
  })

/** Короткая строка события для лога — без timestamp, чтобы читалось в одну строку */
function formatEvent(event: FormAnalyticsEvent): string {
  return 'field' in event ? `${event.type} → ${event.field}` : event.type
}

export default function AnalyticsDemoPage() {
  return (
    <DemoLocaleProvider>
      <Demo />
    </DemoLocaleProvider>
  )
}

function Demo() {
  const ru = useDemoLocale() === 'ru'

  const Schema = useMemo(() => buildSchema(ru), [ru])

  const [events, setEvents] = useState<string[]>([])
  const [submitted, setSubmitted] = useState<unknown>(null)

  const analytics = useFormAnalytics({
    formId: 'demo-analytics',
    // Демо открывается в iframe документации, где консоль браузера читателю не видна,
    // поэтому адаптер пишет события прямо на страницу.
    adapters: [
      {
        name: 'inline',
        track: (event) => setEvents((prev) => [...prev.slice(-9), formatEvent(event)]),
      },
    ],
  })

  return (
    <>
      <VStack gap={8} align="stretch" maxW="600px" mx="auto" py={8}>
        <Box>
          <Heading size="lg">{ru ? 'Аналитика формы' : 'Form Analytics'}</Heading>
          <Text color="fg.muted" mt={2}>
            {ru
              ? 'Переключайтесь между полями. События остаются в локальном журнале ниже.'
              : 'Move between fields to see local events below.'}
          </Text>
        </Box>

        <Form
          schema={Schema}
          initialValue={{ name: '', email: '', message: '' }}
          onSubmit={(data) => {
            analytics.trackComplete()
            setSubmitted(data)
          }}
        >
          <Stack gap={4}>
            <Form.Field.String name="name" />
            <Form.Field.String name="email" />
            <Form.Field.Textarea name="message" />
            <Form.Button.Submit>{ru ? 'Отправить' : 'Submit'}</Form.Button.Submit>
          </Stack>
        </Form>

        <SubmittedDataPreview data={submitted} />

        {events.length > 0 && (
          <VStack gap={1} align="stretch">
            <Text fontSize="xs" fontWeight="bold" color="fg.muted">{ru ? 'Журнал событий' : 'Event log'}</Text>
            {events.map((event, i) => (
              <Code key={i} fontSize="xs">
                {event}
              </Code>
            ))}
          </VStack>
        )}

        <Text>{ru ? 'Заполнено' : 'Completion'} · {analytics.completionRate}%</Text>
      </VStack>
    </>
  )
}
