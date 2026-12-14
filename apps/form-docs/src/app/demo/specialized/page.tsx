'use client'

import { demoCopy } from '@/lib/demo-copy'
import { Heading, Stack } from '@chakra-ui/react'
import { Form } from '@letar/forms'
import { editIntentValueSchema, emptyEditIntentValue } from '@letar/forms-core/edit-intent'
import { useState } from 'react'
import { z } from 'zod/v4'
import { SubmittedDataPreview } from '../_components'
import { DemoLocaleProvider, useDemoLocale } from '../_components/demo-locale'

const labels = {
  en: {
    phone: 'Phone',
    pin: 'PIN Code',
    color: 'Color',
    apiKey: 'API key',
    newKey: 'New API key',
    emptyKey: 'Enter an API key.',
    edit: 'Replace',
    cancel: 'Keep existing key',
    heading: 'Specialized Fields',
  },
  ru: {
    phone: 'Телефон',
    pin: 'PIN-код',
    color: 'Цвет',
    apiKey: 'Ключ API',
    newKey: 'Новый ключ API',
    emptyKey: 'Введите ключ API.',
    edit: 'Заменить',
    cancel: 'Оставить текущий ключ',
    heading: 'Специализированные поля',
  },
}

function makeSchema(copy: typeof labels.en) {
  return z.object({
    phone: z.string().meta({ ui: { title: copy.phone } }),
    pin: z.string().meta({ ui: { title: copy.pin } }),
    color: z.string().meta({ ui: { title: copy.color } }),
    apiKey: editIntentValueSchema(z.string().min(1, copy.emptyKey)),
  })
}

const schemas = { en: makeSchema(labels.en), ru: makeSchema(labels.ru) }

function SpecializedDemo() {
  const locale = useDemoLocale()
  const copy = labels[locale]
  const [submitted, setSubmitted] = useState<unknown>(null)

  return (
    <Form
      schema={schemas[locale]}
      initialValue={{ phone: '', pin: '', color: '#059669', apiKey: emptyEditIntentValue<string>() }}
      onSubmit={(data) => setSubmitted(data)}
    >
      <Stack gap={4}>
        <Heading size="sm">{copy.heading}</Heading>
        <Form.Field.Phone name="phone" />
        <Form.Field.PinInput name="pin" />
        <Form.Field.ColorPicker name="color" />
        <Form.Field.EditIntent
          name="apiKey"
          label={copy.apiKey}
          editLabel={copy.edit}
          cancelLabel={copy.cancel}
          displayValue="************P9x4"
          emptyValue=""
        >
          <Form.Field.Password name="apiKey.value" label={copy.newKey} autoComplete="new-password" />
        </Form.Field.EditIntent>
        <Form.DebugValues title={demoCopy[locale].values} showInProduction />
        <Form.Button.Submit>{demoCopy[locale].submit}</Form.Button.Submit>
        <SubmittedDataPreview data={submitted} />
      </Stack>
    </Form>
  )
}

export default function SpecializedDemoPage() {
  return (
    <DemoLocaleProvider>
      <SpecializedDemo />
    </DemoLocaleProvider>
  )
}
