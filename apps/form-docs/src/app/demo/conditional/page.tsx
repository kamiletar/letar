'use client'

import { demoCopy } from '@/lib/demo-copy'
import { Stack } from '@chakra-ui/react'
import { Form } from '@letar/forms'
import { useState } from 'react'
import { z } from 'zod/v4'
import { SubmittedDataPreview } from '../_components'
import { DemoLocaleProvider, useDemoLocale } from '../_components/demo-locale'

const labels = {
  en: {
    customerType: 'Customer Type',
    firstName: 'First Name',
    lastName: 'Last Name',
    companyName: 'Company Name',
    taxId: 'Tax ID',
    premium: 'Premium Subscription',
    theme: 'Premium Theme',
    individual: 'Individual',
    company: 'Company',
    dark: 'Dark',
    light: 'Light',
    system: 'System',
  },
  ru: {
    customerType: 'Тип клиента',
    firstName: 'Имя',
    lastName: 'Фамилия',
    companyName: 'Название компании',
    taxId: 'ИНН',
    premium: 'Подписка Премиум',
    theme: 'Тема оформления',
    individual: 'Физическое лицо',
    company: 'Компания',
    dark: 'Тёмная',
    light: 'Светлая',
    system: 'Системная',
  },
}

function makeSchema(copy: typeof labels.en) {
  return z.object({
    customerType: z.enum(['individual', 'company']).meta({
      ui: { title: copy.customerType },
    }),
    firstName: z
      .string()
      .optional()
      .meta({
        ui: { title: copy.firstName },
      }),
    lastName: z
      .string()
      .optional()
      .meta({
        ui: { title: copy.lastName },
      }),
    companyName: z
      .string()
      .optional()
      .meta({
        ui: { title: copy.companyName },
      }),
    taxId: z
      .string()
      .optional()
      .meta({
        ui: { title: copy.taxId },
      }),
    hasPremium: z.boolean().meta({
      ui: { title: copy.premium },
    }),
    premiumTheme: z
      .enum(['dark', 'light', 'system'])
      .optional()
      .meta({
        ui: { title: copy.theme },
      }),
  })
}

const schemas = { en: makeSchema(labels.en), ru: makeSchema(labels.ru) }

const customerTypeOptions = (copy: typeof labels.en) => [
  { value: 'individual', label: copy.individual },
  { value: 'company', label: copy.company },
]

const themeOptions = (copy: typeof labels.en) => [
  { value: 'dark', label: copy.dark },
  { value: 'light', label: copy.light },
  { value: 'system', label: copy.system },
]

function ConditionalDemo() {
  const locale = useDemoLocale()
  const copy = labels[locale]
  const [submitted, setSubmitted] = useState<unknown>(null)

  return (
    <Form
      schema={schemas[locale]}
      initialValue={{ customerType: 'individual', hasPremium: false }}
      onSubmit={(data) => setSubmitted(data)}
    >
      <Stack gap={4}>
        <Form.Field.Select name="customerType" options={customerTypeOptions(copy)} />

        <Form.When field="customerType" is="individual">
          <Form.Field.String name="firstName" />
          <Form.Field.String name="lastName" />
        </Form.When>

        <Form.When field="customerType" is="company">
          <Form.Field.String name="companyName" />
          <Form.Field.String name="taxId" />
        </Form.When>

        <Form.Field.Switch name="hasPremium" />

        <Form.When field="hasPremium" is={true}>
          <Form.Field.Select name="premiumTheme" options={themeOptions(copy)} />
        </Form.When>

        <Form.DebugValues title={demoCopy[locale].values} showInProduction />
        <Form.Button.Submit>{demoCopy[locale].submit}</Form.Button.Submit>
        <SubmittedDataPreview data={submitted} />
      </Stack>
    </Form>
  )
}

export default function ConditionalDemoPage() {
  return (
    <DemoLocaleProvider>
      <ConditionalDemo />
    </DemoLocaleProvider>
  )
}
