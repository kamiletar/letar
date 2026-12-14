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
    name: 'Name',
    namePlaceholder: 'Enter your name',
    email: 'Email',
    emailError: 'Enter a valid email address.',
    role: 'Role',
    newsletter: 'Subscribe to newsletter',
    user: 'User',
    admin: 'Admin',
    moderator: 'Moderator',
  },
  ru: {
    name: 'Имя',
    namePlaceholder: 'Введите имя',
    email: 'Электронная почта',
    emailError: 'Введите корректный адрес электронной почты.',
    role: 'Роль',
    newsletter: 'Подписаться на рассылку',
    user: 'Пользователь',
    admin: 'Администратор',
    moderator: 'Модератор',
  },
}

function makeSchema(copy: typeof labels.en) {
  return z.object({
    name: z.string().meta({
      ui: { title: copy.name, placeholder: copy.namePlaceholder },
    }),
    email: z
      .string()
      .email(copy.emailError)
      .meta({
        ui: { title: copy.email, placeholder: 'user@example.com' },
      }),
    role: z.enum(['user', 'admin', 'moderator']).meta({
      ui: { title: copy.role },
    }),
    newsletter: z.boolean().meta({
      ui: { title: copy.newsletter },
    }),
  })
}

const schemas = { en: makeSchema(labels.en), ru: makeSchema(labels.ru) }

const roleOptions = (copy: typeof labels.en) => [
  { value: 'user', label: copy.user },
  { value: 'admin', label: copy.admin },
  { value: 'moderator', label: copy.moderator },
]

function BasicDemo() {
  const locale = useDemoLocale()
  const copy = labels[locale]
  const [submitted, setSubmitted] = useState<unknown>(null)

  return (
    <Form
      schema={schemas[locale]}
      initialValue={{ name: '', email: '', role: 'user', newsletter: false }}
      onSubmit={(data) => setSubmitted(data)}
    >
      <Stack gap={4}>
        <Form.Field.String name="name" />
        <Form.Field.String name="email" />
        <Form.Field.Select name="role" options={roleOptions(copy)} />
        <Form.Field.Checkbox name="newsletter" />
        <Form.DebugValues title={demoCopy[locale].values} showInProduction />
        <Form.Button.Submit>{demoCopy[locale].submit}</Form.Button.Submit>
        <SubmittedDataPreview data={submitted} />
      </Stack>
    </Form>
  )
}

export default function BasicDemoPage() {
  return (
    <DemoLocaleProvider>
      <BasicDemo />
    </DemoLocaleProvider>
  )
}
