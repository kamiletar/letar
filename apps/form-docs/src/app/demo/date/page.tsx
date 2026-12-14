'use client'

import { demoCopy } from '@/lib/demo-copy'
import { Heading, Stack } from '@chakra-ui/react'
import { Form } from '@letar/forms'
import { useState } from 'react'
import { z } from 'zod/v4'
import { SubmittedDataPreview } from '../_components'
import { DemoLocaleProvider, useDemoLocale } from '../_components/demo-locale'

const labels = {
  en: {
    date: 'Date',
    time: 'Time',
    eventDate: 'Event Date & Time',
    description: 'Use your local time.',
    heading: 'Date & Time Fields',
  },
  ru: {
    date: 'Дата',
    time: 'Время',
    eventDate: 'Дата и время события',
    description: 'Укажите местное время.',
    heading: 'Поля даты и времени',
  },
}

function makeSchema(copy: typeof labels.en) {
  return z.object({
    birthday: z.string().meta({ ui: { title: copy.date } }),
    time: z.string().meta({ ui: { title: copy.time } }),
    eventDate: z.string().meta({ ui: { title: copy.eventDate, description: copy.description } }),
  })
}

const schemas = { en: makeSchema(labels.en), ru: makeSchema(labels.ru) }

function DateDemo() {
  const locale = useDemoLocale()
  const copy = labels[locale]
  const [submitted, setSubmitted] = useState<unknown>(null)

  return (
    <Form
      schema={schemas[locale]}
      initialValue={{ birthday: '', time: '', eventDate: '' }}
      onSubmit={(data) => setSubmitted(data)}
    >
      <Stack gap={4} css={{ '& [data-field-name="eventDate-time"]': { width: { base: '7.5rem', sm: '150px' } } }}>
        <Heading size="sm">{copy.heading}</Heading>
        <Form.Field.Date name="birthday" />
        <Form.Field.Time name="time" />
        <Form.Field.DateTimePicker name="eventDate" />
        <Form.DebugValues title={demoCopy[locale].values} showInProduction />
        <Form.Button.Submit>{demoCopy[locale].submit}</Form.Button.Submit>
        <SubmittedDataPreview data={submitted} />
      </Stack>
    </Form>
  )
}

export default function DateDemoPage() {
  return (
    <DemoLocaleProvider>
      <DateDemo />
    </DemoLocaleProvider>
  )
}
