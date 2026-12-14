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
    name: 'Full Name',
    namePlaceholder: 'John Doe',
    email: 'Email',
    emailError: 'Enter a valid email address.',
    newsletter: 'Subscribe to newsletter',
    age: 'Age',
    ageMin: 'Age must be at least 0.',
    ageMax: 'Age must be at most 120.',
    create: 'Create',
  },
  ru: {
    name: 'Имя и фамилия',
    namePlaceholder: 'Анна Иванова',
    email: 'Электронная почта',
    emailError: 'Введите корректный адрес электронной почты.',
    newsletter: 'Подписаться на рассылку',
    age: 'Возраст',
    ageMin: 'Возраст должен быть не меньше 0.',
    ageMax: 'Возраст должен быть не больше 120 лет.',
    create: 'Создать',
  },
}

function makeSchema(copy: typeof labels.en) {
  return z.object({
    name: z.string().meta({ ui: { title: copy.name, placeholder: copy.namePlaceholder } }),
    email: z
      .string()
      .email(copy.emailError)
      .meta({ ui: { title: copy.email, placeholder: 'john@example.com' } }),
    age: z
      .number()
      .min(0, copy.ageMin)
      .max(120, copy.ageMax)
      .meta({ ui: { title: copy.age } }),
    newsletter: z.boolean().meta({ ui: { title: copy.newsletter } }),
  })
}

const schemas = { en: makeSchema(labels.en), ru: makeSchema(labels.ru) }

function AutoFieldsDemo() {
  const locale = useDemoLocale()
  const copy = labels[locale]
  const [submitted, setSubmitted] = useState<unknown>(null)

  return (
    <Stack gap={4}>
      <Form.FromSchema
        schema={schemas[locale]}
        initialValue={{ name: '', email: '', age: 25, newsletter: false }}
        onSubmit={(data) => setSubmitted(data)}
        submitLabel={copy.create}
        beforeButtons={<Form.DebugValues title={demoCopy[locale].values} />}
      />

      <SubmittedDataPreview data={submitted} />
    </Stack>
  )
}

export default function AutoFieldsDemoPage() {
  return (
    <DemoLocaleProvider>
      <AutoFieldsDemo />
    </DemoLocaleProvider>
  )
}
