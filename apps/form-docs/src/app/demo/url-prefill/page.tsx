'use client'

import { Box, Code, Heading, Stack, Text, VStack } from '@chakra-ui/react'
import { Form, useUrlPrefill } from '@letar/forms'
import { useState } from 'react'
import { z } from 'zod/v4'
import { SubmittedDataPreview } from '../_components'
import { DemoLocaleProvider, useDemoLocale } from '../_components/demo-locale'

const copyByLocale = {
  en: {
    title: 'URL Prefill',
    examples: 'Try these links',
    description: 'Populate form fields from URL parameters. Try adding',
    hint: 'to the URL.',
    namePlaceholder: 'Your name',
    nameError: 'Enter a name.',
    emailError: 'Enter a valid email address.',
    send: 'Send',
    name: 'Name',
    email: 'Email',
    phone: 'Phone',
  },
  ru: {
    title: 'Предзаполнение из URL',
    examples: 'Примеры ссылок',
    description: 'Заполните поля формы параметрами ссылки. Попробуйте добавить',
    hint: 'к адресу.',
    namePlaceholder: 'Ваше имя',
    nameError: 'Введите имя.',
    emailError: 'Введите действительный адрес электронной почты.',
    send: 'Отправить',
    name: 'Имя',
    email: 'Электронная почта',
    phone: 'Телефон',
  },
}

function makeSchema(copy: typeof copyByLocale.en) {
  return z.object({
    name: z
      .string()
      .trim().min(1, copy.nameError)
      .meta({ ui: { title: copy.name, placeholder: copy.namePlaceholder } }),
    email: z
      .string()
      .email(copy.emailError)
      .meta({ ui: { title: copy.email, placeholder: 'user@example.com' } }),
    phone: z
      .string()
      .optional()
      .meta({ ui: { title: copy.phone } }),
  })
}

const schemas = { en: makeSchema(copyByLocale.en), ru: makeSchema(copyByLocale.ru) }

function PrefillForm() {
  const locale = useDemoLocale()
  const copy = copyByLocale[locale]
  const [submitted, setSubmitted] = useState<unknown>(null)
  const prefilled = useUrlPrefill({
    fields: ['name', 'email', 'phone'],
    cleanUrl: true,
  })

  return (
    <Stack gap={4}>
      <Form
        schema={schemas[locale]}
        initialValue={{ name: '', email: '', phone: '', ...prefilled }}
        onSubmit={setSubmitted}
      >
        <Form.Field.String name="name" />
        <Form.Field.String name="email" />
        <Form.Field.Phone name="phone" />
        <Form.Button.Submit>{copy.send}</Form.Button.Submit>
      </Form>
      <SubmittedDataPreview data={submitted} />
    </Stack>
  )
}

function DemoContent() {
  const locale = useDemoLocale()
  const copy = copyByLocale[locale]
  return (
    <VStack gap={8} align="stretch" maxW="600px" mx="auto" py={8}>
      <Box>
        <Heading size="lg">{copy.title}</Heading>
        <Text color="fg.muted" mt={2}>
          {copy.description} <Code>?name=Ivan&email=ivan@test.com</Code> {copy.hint}
        </Text>
      </Box>

      <PrefillForm />

      <Box>
        <Heading size="sm" mb={3}>
          {copy.examples}
        </Heading>
        <Stack gap={2}>
          <Code p={2} display="block" fontSize="sm">
            ?name=Ivan&email=ivan@test.com
          </Code>
          <Code p={2} display="block" fontSize="sm">
            ?name=John&email=john@example.com&phone=+1234567890
          </Code>
        </Stack>
      </Box>
    </VStack>
  )
}

export default function UrlPrefillDemoPage() {
  return (
    <DemoLocaleProvider>
      <DemoContent />
    </DemoLocaleProvider>
  )
}
