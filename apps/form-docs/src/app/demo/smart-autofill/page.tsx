'use client'

import { demoCopy } from '@/lib/demo-copy'
import { Box, Code, Heading, Stack, Text } from '@chakra-ui/react'
import { Form } from '@letar/forms'
import { useState } from 'react'
import { z } from 'zod/v4'
import { DemoLocaleProvider, useDemoLocale } from '../_components/demo-locale'

const copyByLocale = {
  en: {
    title: 'Smart Autofill Demo',
    description: 'The form sets the',
    hint: 'attribute from field names. Check the browser autofill suggestions with sample values.',
    required: 'Fill in this field.',
    emailError: 'Enter a valid email address.',
    firstName: 'First Name',
    lastName: 'Last Name',
    email: 'Email',
    phone: 'Phone',
    street: 'Street Address',
    city: 'City',
    postal: 'Postal Code',
    country: 'Country',
  },
  ru: {
    title: 'Демо автозаполнения',
    description: 'Форма задаёт атрибут',
    hint: 'по именам полей. Проверьте подсказки браузера на тестовых значениях.',
    required: 'Заполните это поле.',
    emailError: 'Введите действительный адрес электронной почты.',
    firstName: 'Имя',
    lastName: 'Фамилия',
    email: 'Электронная почта',
    phone: 'Телефон',
    street: 'Улица и дом',
    city: 'Город',
    postal: 'Почтовый индекс',
    country: 'Страна',
  },
}

function makeSchema(copy: typeof copyByLocale.en) {
  return z
    .object({
      firstName: z
        .string()
        .trim().min(1, copy.required)
        .meta({ ui: { title: copy.firstName } }),
      lastName: z
        .string()
        .trim().min(1, copy.required)
        .meta({ ui: { title: copy.lastName } }),
      email: z
        .string()
        .email(copy.emailError)
        .meta({ ui: { title: copy.email } }),
      phone: z
        .string()
        .trim().min(1, copy.required)
        .meta({ ui: { title: copy.phone } }),
      streetAddress: z
        .string()
        .trim().min(1, copy.required)
        .meta({ ui: { title: copy.street } }),
      city: z
        .string()
        .trim().min(1, copy.required)
        .meta({ ui: { title: copy.city } }),
      postalCode: z
        .string()
        .trim().min(1, copy.required)
        .meta({ ui: { title: copy.postal } }),
      country: z
        .string()
        .trim().min(1, copy.required)
        .meta({ ui: { title: copy.country } }),
    })
    .strip()
}

const schemas = { en: makeSchema(copyByLocale.en), ru: makeSchema(copyByLocale.ru) }

function DemoContent() {
  const locale = useDemoLocale()
  const copy = copyByLocale[locale]
  const [result, setResult] = useState<Record<string, unknown> | null>(null)

  return (
    <Box maxW="600px" mx="auto" py={8} px={4}>
      <Stack gap={6}>
        <Heading size="xl">{copy.title}</Heading>
        <Text color="fg.muted">
          {copy.description} <Code>autocomplete</Code> {copy.hint}
        </Text>

        <Form
          schema={schemas[locale]}
          initialValue={{
            firstName: '',
            lastName: '',
            email: '',
            phone: '',
            streetAddress: '',
            city: '',
            postalCode: '',
            country: '',
          }}
          onSubmit={(data) => setResult(data as Record<string, unknown>)}
        >
          <Form.Field.String name="firstName" />
          <Form.Field.String name="lastName" />
          <Form.Field.String name="email" />
          <Form.Field.Phone name="phone" />
          <Form.Field.String name="streetAddress" />
          <Form.Field.String name="city" />
          <Form.Field.String name="postalCode" />
          <Form.Field.String name="country" />
          <Form.Button.Submit>{demoCopy[locale].submit}</Form.Button.Submit>
        </Form>

        {result && (
          <Box p={4} bg="green.subtle" borderRadius="md">
            <Text fontWeight="bold" mb={2}>
              {demoCopy[locale].submitted}
            </Text>
            <Code whiteSpace="pre-wrap">{JSON.stringify(result, null, 2)}</Code>
          </Box>
        )}
      </Stack>
    </Box>
  )
}

export default function SmartAutofillDemoPage() {
  return (
    <DemoLocaleProvider>
      <DemoContent />
    </DemoLocaleProvider>
  )
}
