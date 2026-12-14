'use client'

import { Heading, Image, Stack, Text } from '@chakra-ui/react'
import { Form } from '@letar/forms'
import { useState } from 'react'
import { z } from 'zod/v4'
import { DemoLocaleProvider, useDemoLocale } from '../_components/demo-locale'

const copyByLocale = {
  en: {
    title: 'Signature Field Demo',
    submit: 'Sign Document',
    captured: 'Captured Signature',
    description: 'Draw with a mouse or touch, or type a sample name.',
    nameError: 'Enter a name.',
    signatureError: 'Signature is required.',
    signature: 'Your Signature',
    placeholder: 'Sign here',
    clear: 'Clear',
    alt: 'Signature',
    name: 'Full Name',
  },
  ru: {
    title: 'Демо поля подписи',
    submit: 'Подписать документ',
    captured: 'Подпись сохранена',
    description: 'Нарисуйте подпись мышью или пальцем либо введите тестовое имя.',
    nameError: 'Введите имя.',
    signatureError: 'Добавьте подпись.',
    signature: 'Ваша подпись',
    placeholder: 'Подпишите здесь',
    clear: 'Очистить',
    alt: 'Подпись',
    name: 'Полное имя',
  },
}

function makeSchema(copy: typeof copyByLocale.en) {
  return z
    .object({
      name: z
        .string()
        .trim().min(1, copy.nameError)
        .meta({ ui: { title: copy.name } }),
      signature: z.string().min(1, copy.signatureError),
    })
    .strip()
}

const schemas = { en: makeSchema(copyByLocale.en), ru: makeSchema(copyByLocale.ru) }

function DemoContent() {
  const locale = useDemoLocale()
  const copy = copyByLocale[locale]
  const [result, setResult] = useState<string | null>(null)

  return (
    <Stack gap={8} p={8} maxW="3xl" mx="auto">
      <Heading size="2xl">{copy.title}</Heading>
      <Text color="fg.muted">{copy.description}</Text>

      <Form
        initialValue={{ name: '', signature: '' }}
        schema={schemas[locale]}
        onSubmit={(data) => setResult(data.signature)}
      >
        <Form.Field.String name="name" />
        <Form.Field.Signature
          name="signature"
          label={copy.signature}
          placeholder={copy.placeholder}
          clearLabel={copy.clear}
        />
        <Form.Button.Submit>{copy.submit}</Form.Button.Submit>
      </Form>

      {result && result.startsWith('data:') && (
        <Stack gap={2}>
          <Heading size="md">{copy.captured}</Heading>
          <Image
            src={result}
            alt={copy.alt}
            border="1px solid"
            borderColor="border"
            borderRadius="md"
            maxW="400px"
          />
        </Stack>
      )}
    </Stack>
  )
}

export default function SignatureDemoPage() {
  return (
    <DemoLocaleProvider>
      <DemoContent />
    </DemoLocaleProvider>
  )
}
