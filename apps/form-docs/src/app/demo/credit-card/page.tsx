'use client'

import { demoCopy } from '@/lib/demo-copy'
import { Box, Code, Heading, Stack, Text } from '@chakra-ui/react'
import { Form } from '@letar/forms'
import { useState } from 'react'
import { z } from 'zod/v4'

import { DemoLocaleProvider, useDemoLocale } from '../_components/demo-locale'

const copyByLocale = {
  en: {
    title: 'Credit Card Demo',
    description: 'Card input with brand detection, expiry validation, and CVC. Use sample values for this demo.',
    holder: 'Cardholder Name',
    holderError: 'Enter the cardholder name.',
    details: 'Card Details',
    expiry: 'MM / YY',
    pay: 'Pay',
  },
  ru: {
    title: 'Демо банковской карты',
    description:
      'Поля карты с определением платёжной системы, проверкой срока действия и кодом CVC. Используйте тестовые значения.',
    holder: 'Имя владельца карты',
    holderError: 'Введите имя владельца карты.',
    details: 'Данные карты',
    expiry: 'ММ / ГГ',
    pay: 'Оплатить',
  },
}

function makeSchema(copy: typeof copyByLocale.en) {
  return z
    .object({
      cardholderName: z
        .string()
        .trim().min(1, copy.holderError)
        .meta({ ui: { title: copy.holder } }),
      card: z.object({
        number: z.string(),
        expiry: z.string(),
        cvc: z.string(),
        brand: z.string().optional(),
      }),
    })
    .strip()
}

const schemas = { en: makeSchema(copyByLocale.en), ru: makeSchema(copyByLocale.ru) }

function DemoContent() {
  const locale = useDemoLocale()
  const copy = copyByLocale[locale]
  const [result, setResult] = useState<Record<string, unknown> | null>(null)

  return (
    <Box maxW="500px" mx="auto" py={8} px={4}>
      <Stack gap={6}>
        <Heading size="xl">{copy.title}</Heading>
        <Text color="fg.muted">{copy.description}</Text>

        <Form
          schema={schemas[locale]}
          initialValue={{ cardholderName: '', card: { number: '', expiry: '', cvc: '', brand: '' } }}
          onSubmit={({ cardholderName, card }) =>
            setResult({ cardholderName, card: { brand: card.brand, last4: card.number.slice(-4) } })}
        >
          <Form.Field.String name="cardholderName" />
          <Form.Field.CreditCard name="card" label={copy.details} expiryPlaceholder={copy.expiry} />
          <Form.Button.Submit>{copy.pay}</Form.Button.Submit>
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

export default function CreditCardDemoPage() {
  return (
    <DemoLocaleProvider>
      <DemoContent />
    </DemoLocaleProvider>
  )
}
