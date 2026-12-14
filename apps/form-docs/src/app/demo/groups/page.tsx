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
    city: 'City',
    cityPlaceholder: 'New York',
    street: 'Street',
    streetPlaceholder: '123 Main St',
    zip: 'ZIP',
    zipPlaceholder: '10001',
    phone: 'Phone Number',
    group: 'Nested Group',
    array: 'Dynamic Array',
    add: 'Add Phone',
  },
  ru: {
    city: 'Город',
    cityPlaceholder: 'Москва',
    street: 'Улица и дом',
    streetPlaceholder: 'ул. Садовая, 12',
    zip: 'Почтовый индекс',
    zipPlaceholder: '101000',
    phone: 'Номер телефона',
    group: 'Вложенная группа',
    array: 'Динамический список',
    add: 'Добавить телефон',
  },
}

function makeSchema(copy: typeof labels.en) {
  return z.object({
    address: z.object({
      city: z.string().meta({ ui: { title: copy.city, placeholder: copy.cityPlaceholder } }),
      street: z.string().meta({ ui: { title: copy.street, placeholder: copy.streetPlaceholder } }),
      zip: z.string().meta({ ui: { title: copy.zip, placeholder: copy.zipPlaceholder } }),
    }),
    phones: z.array(
      z.object({
        number: z.string().meta({ ui: { title: copy.phone } }),
      }),
    ),
  })
}

const schemas = { en: makeSchema(labels.en), ru: makeSchema(labels.ru) }

function GroupsDemo() {
  const locale = useDemoLocale()
  const copy = labels[locale]
  const [submitted, setSubmitted] = useState<unknown>(null)

  return (
    <Form
      schema={schemas[locale]}
      initialValue={{ address: { city: '', street: '', zip: '' }, phones: [{ number: '' }] }}
      onSubmit={(data) => setSubmitted(data)}
    >
      <Stack gap={4}>
        <Heading size="sm">{copy.group}</Heading>
        <Form.Group name="address">
          <Stack gap={3}>
            <Form.Field.String name="city" />
            <Form.Field.String name="street" />
            <Form.Field.String name="zip" />
          </Stack>
        </Form.Group>

        <Heading size="sm">{copy.array}</Heading>
        <Form.Group.List name="phones">
          <Form.Field.Phone name="number" />
          <Form.Group.List.Button.Add>{copy.add}</Form.Group.List.Button.Add>
        </Form.Group.List>

        <Form.DebugValues title={demoCopy[locale].values} showInProduction />
        <Form.Button.Submit>{demoCopy[locale].submit}</Form.Button.Submit>
        <SubmittedDataPreview data={submitted} />
      </Stack>
    </Form>
  )
}

export default function GroupsDemoPage() {
  return (
    <DemoLocaleProvider>
      <GroupsDemo />
    </DemoLocaleProvider>
  )
}
