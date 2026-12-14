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
    name: 'String',
    namePlaceholder: 'Single-line text',
    bio: 'Textarea',
    bioPlaceholder: 'Multi-line text...',
    password: 'Password',
    slug: 'Slug (mirrors "String" above)',
    heading: 'String Fields',
  },
  ru: {
    name: 'Однострочное поле (String)',
    namePlaceholder: 'Текст в одну строку',
    bio: 'Многострочное поле (Textarea)',
    bioPlaceholder: 'Текст в несколько строк',
    password: 'Пароль',
    slug: 'Slug (создаётся из однострочного поля)',
    heading: 'Текстовые поля',
  },
}

function makeSchema(copy: typeof labels.en) {
  return z.object({
    name: z.string().meta({ ui: { title: copy.name, placeholder: copy.namePlaceholder } }),
    bio: z.string().meta({ ui: { title: copy.bio, placeholder: copy.bioPlaceholder } }),
    password: z.string().meta({ ui: { title: copy.password } }),
    slug: z.string().meta({ ui: { title: copy.slug } }),
  })
}

const schemas = { en: makeSchema(labels.en), ru: makeSchema(labels.ru) }

function StringDemo() {
  const locale = useDemoLocale()
  const copy = labels[locale]
  const [submitted, setSubmitted] = useState<unknown>(null)

  return (
    <Form
      schema={schemas[locale]}
      initialValue={{ name: '', bio: '', password: '', slug: '' }}
      onSubmit={(data) => setSubmitted(data)}
    >
      <Stack gap={4}>
        <Heading size="sm">{copy.heading}</Heading>
        <Form.Field.String name="name" />
        <Form.Field.Textarea name="bio" />
        <Form.Field.Password name="password" />
        <Form.Field.Slug name="slug" source="name" />
        <Form.DebugValues title={demoCopy[locale].values} showInProduction />
        <Form.Button.Submit>{demoCopy[locale].submit}</Form.Button.Submit>
        <SubmittedDataPreview data={submitted} />
      </Stack>
    </Form>
  )
}

export default function StringDemoPage() {
  return (
    <DemoLocaleProvider>
      <StringDemo />
    </DemoLocaleProvider>
  )
}
